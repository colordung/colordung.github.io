// 게임 규칙 엔진: 화면(DOM)과 무관하게 동작합니다.
'use strict';

const idx = (x, y) => y * COLS + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const DIRS = [[1,0,10],[-1,0,10],[0,1,10],[0,-1,10],[1,1,14],[1,-1,14],[-1,1,14],[-1,-1,14]];

function seeded(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function towerStats(type, level) {
  const T = TOWERS[type], n = level - 1;
  return {
    dmg: (T.dmg || 0) * UPGRADE_DMG ** n,
    rate: T.rate || 0,
    range: (T.range || 0) * (1 + UPGRADE_RANGE * n),
    slow: T.slow ? T.slow + UPGRADE_SLOW * n : 0,
    splash: T.splash || 0,
  };
}
const upgradeCost = t => t.type === 'wall' || t.level >= RULES.maxLevel
  ? null : Math.round(TOWERS[t.type].cost * UPGRADE_COST[t.level - 1]);

// 구성원 목록을 출발 시각, 체력, 보상이 정해진 명단으로 바꿉니다.
function buildWave(groups, hpScale, gold) {
  const weight = groups.reduce((s, g) => s + g.count * MONSTERS[g.kind].hp, 0), spawns = [];
  groups.forEach((g, gi) => {
    const K = MONSTERS[g.kind];
    for (let i = 0; i < g.count; i++) spawns.push({
      t: gi * 3.5 + i * K.gap, kind: g.kind, hp: K.hp * hpScale, lane: i + gi, gold: Math.max(1, Math.round(gold * K.hp / weight)),
    });
  });
  spawns.sort((a, b) => a.t - b.t);
  return { groups, spawns };
}

// 지도·난이도가 같으면 언제나 같은 웨이브가 나옵니다.
function makeWaves(mapIndex, diff) {
  const rnd = seeded(mapIndex * 1000 + diff * 17 + 5), total = RULES.waves(diff), out = [];
  const pick = a => a[Math.floor(rnd() * a.length)];
  for (let w = 1; w <= total; w++) {
    const ground = ['junior'], air = ['frontend'];
    if (w >= 2) ground.push('runner');
    if (w >= 3) ground.push('intern');
    if (w >= 4) ground.push('senior');
    if (w >= 5 || diff >= 3) air.push('backend');
    if (w >= 6) air.push('devops');
    const last = w === total, midBoss = diff >= 5 && w === Math.floor(total / 2);
    const points = 5 + 0.9 * w;
    const plan = [];                       // [종류, 체력 비중]
    if (last || midBoss) {
      plan.push([last && mapIndex % 2 ? 'cto' : 'lead', 0], [pick(ground), 0.5]);
      if (last) plan.push([pick(air), 0.3]);
    } else if (w % 3 === 0) {
      plan.push([pick(air), w % 6 === 0 ? 0.65 : 0.4], [pick(ground), 0.4]);
    } else {
      const a = pick(ground), b = pick(ground);
      plan.push([a, a === b ? 1 : 0.55]);
      if (a !== b) plan.push([b, 0.45]);
      if (w > 6 && rnd() < 0.35) plan.push([pick(air), 0.2]);
    }
    const groups = plan.map(([kind, share]) => ({
      kind, count: share ? Math.min(10 + 3 * w, Math.max(1, Math.round(points * share / MONSTERS[kind].hp))) : 1,
    }));
    const hpScale = RULES.baseHp * MAPS[mapIndex].hp * (1 + RULES.hpPerDiff * (diff - 1)) * RULES.hpPerWave ** (w - 1);
    out.push(buildWave(groups, hpScale, RULES.waveGold(w)));
  }
  return out;
}

class Game {
  constructor(mapIndex, diff) {
    this.mapIndex = mapIndex; this.diff = diff;
    this.practice = mapIndex < 0;                  // 튜토리얼: 실패하지 않고, 다음 퇴근도 직접 시작
    this.map = this.practice ? TUTORIAL.map : MAPS[mapIndex];
    this.solid = new Uint8Array(COLS * ROWS);     // 0 빈 땅, 1 장애물, 2 물, 3 출발/골인
    const fill = (list, v) => { for (const [x, y, w = 1, h = 1] of list) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.solid[idx(x + i, y + j)] = v; };
    fill(this.map.rocks, 1); fill(this.map.water, 2); fill(this.map.starts, 3); fill(this.map.goals, 3);
    this.towers = new Array(COLS * ROWS).fill(null);
    this.monsters = []; this.shells = []; this.fx = [];
    this.waves = this.practice ? TUTORIAL.waves.map(w => buildWave(w.map(([kind, count]) => ({ kind, count })), RULES.baseHp, 80)) : makeWaves(mapIndex, diff);
    this.gold = RULES.startGold + RULES.startGoldPerDiff * (diff - 1) + (this.map.gold || 0);
    if (this.practice) this.gold = TUTORIAL.gold;
    this.lives = RULES.lives; this.wave = 0; this.kills = 0;
    this.state = 'ready';                          // ready | fight | won | lost
    this.countdown = null;                         // 첫 웨이브는 플레이어가 시작
    this.queue = []; this.waveTime = 0; this.time = 0; this.version = 0;
    this.field = this.computeField();
  }

  blocked(i, extra) { const s = this.solid[i]; return s === 1 || s === 2 || i === extra || this.towers[i] !== null; }

  // 모든 골인 지점에서 동시에 퍼져 나가는 Dijkstra.
  // 각 칸에 "가장 가까운 골인 지점까지의 거리"와 "다음 칸"이 남습니다.
  computeField(extra = -1) {
    const n = COLS * ROWS, dist = new Float64Array(n).fill(Infinity), next = new Int16Array(n).fill(-1);
    const free = new Uint8Array(n);
    for (let i = 0; i < n; i++) free[i] = this.blocked(i, extra) ? 0 : 1;
    const buckets = [[]];
    for (const [x, y] of this.map.goals) { dist[idx(x, y)] = 0; buckets[0].push(idx(x, y)); }
    for (let d = 0; d < buckets.length; d++) {
      const list = buckets[d]; if (!list) continue;
      for (let k = 0; k < list.length; k++) {
        const i = list[k]; if (dist[i] !== d) continue;
        const x = i % COLS, y = (i - x) / COLS;
        for (const [dx, dy, c] of DIRS) {
          const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue;
          const j = idx(nx, ny); if (!free[j]) continue;
          if (dx && dy && (!free[idx(nx, y)] || !free[idx(x, ny)])) continue;  // 모서리 통과 금지
          if (d + c < dist[j]) { dist[j] = d + c; next[j] = i; (buckets[d + c] || (buckets[d + c] = [])).push(j); }
        }
      }
    }
    return { dist, next };
  }

  cellOf(m) { return idx(Math.round(m.x), Math.round(m.y)); }

  // 지을 수 있으면 null, 없으면 이유를 돌려줍니다.
  whyNot(i, type) {
    const old = this.towers[i];
    if (this.solid[i] === 3) return '회사와 집에는 지을 수 없습니다';
    if (this.solid[i]) return '장애물 위에는 지을 수 없습니다';
    if (old && (old.type !== 'wall' || type === 'wall')) return '이미 건물이 있습니다';
    if (this.gold < TOWERS[type].cost) return '예산이 부족합니다';
    if (old) return null;                          // 벽 → 터렛 교체는 길에 영향이 없음
    for (const m of this.monsters) if (!m.air && this.cellOf(m) === i) return '개발자가 서 있는 칸입니다';
    const f = this.computeField(i);
    for (const [x, y] of this.map.starts) if (f.dist[idx(x, y)] === Infinity) return '퇴근길을 완전히 막을 수는 없습니다';
    for (const m of this.monsters) if (!m.air && f.dist[this.cellOf(m)] === Infinity && f.dist[idx(m.tx, m.ty)] === Infinity) return '개발자를 가둘 수 없습니다';
    return null;
  }

  build(i, type) {
    if (this.state === 'won' || this.state === 'lost') return '이미 끝난 스테이지입니다';
    const why = this.whyNot(i, type); if (why) return why;
    const cost = TOWERS[type].cost, old = this.towers[i];
    this.gold -= cost;
    this.towers[i] = {
      type, level: 1, x: i % COLS, y: Math.floor(i / COLS), spent: cost + (old ? old.spent : 0),
      locked: old ? old.locked : 0, cool: 0, angle: -Math.PI / 2, flash: 0, aim: 'first',
    };
    this.fx.push({ type: 'build', x: i % COLS, y: Math.floor(i / COLS), t: 0, life: 0.35 });
    if (!old) this.reroute();
    this.version++;
    return null;
  }

  upgrade(i) {
    const t = this.towers[i], cost = t && upgradeCost(t);
    if (!cost || this.gold < cost) return false;
    this.gold -= cost; t.spent += cost; t.level++;
    this.fx.push({ type: 'build', x: t.x, y: t.y, t: 0, life: 0.35 });
    this.version++;
    return true;
  }

  // locked: 이전 웨이브까지 쓴 금액(70% 환급), 나머지는 전액 환급
  refund(t) { return Math.floor(t.spent - t.locked + t.locked * RULES.refund); }
  sell(i) {
    const t = this.towers[i]; if (!t) return 0;
    const g = this.refund(t);
    this.gold += g; this.towers[i] = null; this.reroute(); this.version++;
    return g;
  }

  // 건물이 바뀔 때마다 모든 지상 개발자의 최단 경로를 다시 계산
  reroute() {
    this.field = this.computeField();
    for (const m of this.monsters) {
      if (m.air) continue;
      const cell = this.cellOf(m), cx = cell % COLS, cy = Math.floor(cell / COLS);
      const bad = this.blocked(idx(m.tx, m.ty), -1) || this.blocked(idx(cx, m.ty), -1) || this.blocked(idx(m.tx, cy), -1);
      if (bad && !this.blocked(cell, -1)) { m.tx = cx; m.ty = cy; }
    }
  }

  // 출발 지점별 현재 최단 경로(화면 표시용)
  paths() {
    return this.map.starts.map(([x, y]) => {
      const out = [[x, y]]; let i = idx(x, y);
      while (this.field.next[i] >= 0 && out.length < 400) { i = this.field.next[i]; out.push([i % COLS, Math.floor(i / COLS)]); }
      return out;
    });
  }

  startWave() {
    if (this.state !== 'ready') return 0;
    const bonus = this.countdown ? Math.ceil(this.countdown) : 0;   // 일찍 시작하면 남은 초만큼 예산
    this.gold += bonus;
    for (const t of this.towers) if (t) t.locked = t.spent;
    this.wave++; this.queue = this.waves[this.wave - 1].spawns.slice();
    this.waveTime = 0; this.countdown = null; this.state = 'fight';
    return bonus;
  }

  spawn(s) {
    const K = MONSTERS[s.kind], [x, y] = this.map.starts[s.lane % this.map.starts.length];
    const m = { kind: s.kind, air: K.air, hp: s.hp, max: s.hp, gold: s.gold, x, y, tx: x, ty: y, dir: 1, dirY: 1, slow: 0, slowT: 0, hurt: 0, seed: s.lane * 1.7, left: 0, dead: false };
    if (K.air) {                                   // 공중: 가장 가까운 골인 지점으로 직선 비행
      const g = this.map.goals.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a);
      m.tx = g[0]; m.ty = g[1];
    }
    this.monsters.push(m);
  }

  hit(m, dmg) {
    if (m.dead) return;
    m.hp -= dmg; m.hurt = 0.12;
    if (m.hp <= 0) {
      m.dead = true; this.kills++; this.gold += m.gold;
      this.fx.push({ type: 'pop', x: m.x, y: m.y, air: m.air, gold: m.gold, t: 0, life: 0.7 });
    }
  }

  move(m, dt) {
    const K = MONSTERS[m.kind];
    if (m.slowT > 0) m.slowT -= dt; else m.slow = 0;
    if (m.hurt > 0) m.hurt -= dt;
    let step = RULES.baseSpeed * K.speed * (1 - m.slow) * dt;
    while (step > 0) {
      const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy);
      if (d > step) { m.x += dx / d * step; m.y += dy / d * step; if (Math.abs(dx) > 0.05) m.dir = Math.sign(dx); if (Math.abs(dy) > 0.05) m.dirY = Math.sign(dy); break; }
      m.x = m.tx; m.y = m.ty; step -= d;
      const i = idx(m.tx, m.ty), n = this.field.next[i];
      if (m.air || this.field.dist[i] === 0) {     // 골인
        m.dead = true; this.lives = Math.max(this.practice ? 1 : 0, this.lives - K.leak);
        this.fx.push({ type: 'leak', x: m.x, y: m.y, n: K.leak, t: 0, life: 1 });
        return;
      }
      if (n < 0) return;
      m.tx = n % COLS; m.ty = Math.floor(n / COLS);
    }
    m.left = Math.hypot(m.tx - m.x, m.ty - m.y) + (m.air ? 0 : this.field.dist[idx(m.tx, m.ty)] / 10);
  }

  fire(t, dt) {
    const T = TOWERS[t.type]; if (!T.rate) return;
    if (t.flash > 0) t.flash -= dt;
    t.cool -= dt; if (t.cool > 0) return;
    const s = towerStats(t.type, t.level), seen = [];
    for (const m of this.monsters)
      if (!m.dead && T.hits.includes(m.air ? 'a' : 'g') && Math.hypot(m.x - t.x, m.y - t.y) <= s.range + 0.2) seen.push(m);
    if (!seen.length) { t.cool = 0; return; }
    t.cool += 1 / s.rate; if (t.cool < 0) t.cool = 0;
    t.flash = 0.1;
    if (!T.aim) {                                  // 자기 주변 범위 공격
      for (const m of seen) {
        if (s.slow) { m.slow = Math.max(m.slow, s.slow); m.slowT = 1.3; }
        this.hit(m, s.dmg);
      }
      this.fx.push({ type: 'ring', frost: !!s.slow, x: t.x, y: t.y, r: s.range, t: 0, life: 0.4 });
      return;
    }
    const score = { first: m => m.left, strong: m => -m.hp, near: m => Math.hypot(m.x - t.x, m.y - t.y) }[t.aim];
    const m = seen.reduce((a, b) => score(b) < score(a) ? b : a);
    t.angle = Math.atan2(m.y - t.y, m.x - t.x);
    if (s.splash) this.shells.push({ x: t.x, y: t.y, target: m, tx: m.x, ty: m.y, dmg: s.dmg, splash: s.splash });
    else {
      this.fx.push({ type: t.type === 'gun' ? 'tracer' : 'beam', x: t.x, y: t.y, x2: m.x, y2: m.y, air: m.air, t: 0, life: t.type === 'gun' ? 0.07 : 0.22 });
      this.hit(m, s.dmg);
    }
  }

  step(dt) {
    if (this.state === 'won' || this.state === 'lost') { this.age(dt); return; }
    this.time += dt;
    if (this.state === 'ready' && this.countdown !== null && (this.countdown -= dt) <= 0) { this.countdown = 0; this.startWave(); }
    if (this.state === 'fight') {
      this.waveTime += dt;
      while (this.queue.length && this.queue[0].t <= this.waveTime) this.spawn(this.queue.shift());
    }
    for (const m of this.monsters) this.move(m, dt);
    for (const t of this.towers) if (t) this.fire(t, dt);
    for (const s of this.shells) {
      if (!s.target.dead) { s.tx = s.target.x; s.ty = s.target.y; }
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), v = 11 * dt;
      if (d > v) { s.x += dx / d * v; s.y += dy / d * v; continue; }
      s.done = true;
      this.fx.push({ type: 'burst', x: s.tx, y: s.ty, r: s.splash, t: 0, life: 0.35 });
      for (const m of this.monsters) if (m.air && Math.hypot(m.x - s.tx, m.y - s.ty) <= s.splash) this.hit(m, s.dmg);
    }
    this.shells = this.shells.filter(s => !s.done);
    this.monsters = this.monsters.filter(m => !m.dead);
    this.age(dt);
    if (this.lives <= 0) { this.state = 'lost'; return; }
    if (this.state === 'fight' && !this.queue.length && !this.monsters.length) {
      this.gold += RULES.clearGold(this.wave);
      if (this.wave >= this.waves.length) this.state = 'won';
      else { this.state = 'ready'; this.countdown = this.practice ? null : RULES.prepTime; }
    }
  }
  age(dt) { for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < f.life); }

  stars() { return this.state !== 'won' ? 0 : this.lives >= RULES.lives * 0.9 ? 3 : this.lives >= RULES.lives / 2 ? 2 : 1; }
}
