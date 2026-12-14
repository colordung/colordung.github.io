// 화면 전환, 입력, 저장을 담당합니다.
'use strict';
{
  const $ = id => document.getElementById(id);
  const KEY = 'return-line-v1', TYPES = Object.keys(TOWERS);
  let save = { stars: {}, speed: 1, muted: false, sfx: 0.8, music: 0.5 };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stars) save = { ...save, ...s }; } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const starOf = (m, d) => save.stars[m + '-' + d] || 0;
  const level = d => `${d}단계 ${LEVELS[d - 1][0]}`;
  const isOpen = (m, d) => d === 1 || starOf(m, d - 1) > 0;   // 맵별 순차 해금

  let g = null, paused = false, acc = 0, last = 0, terrain = null, scale = 1, shown = false, infoKey = '', toastTimer = 0, painting = false, lastCell = -1;
  const ui = { tool: null, selected: -1, hover: null, hoverWhy: null, hoverKey: '', paths: [], version: -1, clock: 0, showAir: false, flip: false, marks: [] };
  const tall = matchMedia('(max-aspect-ratio: 3/4)');      // 세로로 긴 화면(style.css의 조건과 같음)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 효과음 ───────────────────────────────────────────
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, Sound.unlock, true);
  function applySound() {
    Sound.set({ muted: save.muted, sfx: save.sfx, music: save.music });
    $('mute').textContent = save.muted ? '음소거 중' : '소리'; $('menuSound').textContent = save.muted ? '소리 설정 (꺼짐)' : '소리 설정';
  }
  const toggleMute = () => { save.muted = !save.muted; applySound(); store(); Sound.play('click'); };
  function soundDialog() {                                 // 게임 중에 열면 닫을 때까지 멈춤
    const row = (id, name, v) => `<label class="slide" for="${id}">${name}<input type="range" id="${id}" min="0" max="100" step="5" value="${Math.round(v * 100)}"><output>${Math.round(v * 100)}</output></label>`;
    ask(`<h2>소리 설정</h2>${row('v-music', '배경음악', save.music)}${row('v-sfx', '효과음', save.sfx)}<label class="check"><input type="checkbox" id="v-mute" ${save.muted ? 'checked' : ''}>모든 소리 끄기</label>`, [['닫기', null]], null);
    for (const k of ['music', 'sfx']) {
      $('v-' + k).oninput = e => { save[k] = e.target.value / 100; e.target.nextElementSibling.textContent = e.target.value; applySound(); store(); };
      $('v-' + k).onchange = () => { if (k === 'sfx') Sound.play('upgrade'); };
    }
    $('v-mute').onchange = e => { save.muted = e.target.checked; applySound(); store(); };
  }
  applySound(); $('mute').onclick = $('menuSound').onclick = soundDialog;
  function pickMusic() {                                   // 화면과 상황에 맞는 곡
    const duck = g && (paused || D.open) ? 0.4 : 1; if (duck !== lastDuck) Sound.set({ duck: lastDuck = duck });
    if (!g || over()) return Music.scene('calm', true);
    const fight = g.state === 'fight', boss = fight && g.waves[g.wave - 1].groups.some(q => MONSTERS[q.kind].boss);
    Music.scene(boss ? 'boss' : 'work', fight);
  }
  let lastDuck = 1;
  const FX_SOUND = { tracer: 'gun', beam: 'sniper', burst: 'burst', pop: 'pop', leak: 'leak' };
  let heardWave = 0;
  function listen() {                                     // 새로 생긴 효과마다 한 번씩 소리
    for (const f of g.fx) if (!f.heard) { f.heard = true; const n = f.type === 'ring' ? (f.frost ? 'frost' : 'pulse') : FX_SOUND[f.type]; if (n) Sound.play(n); }
    if (g.wave > heardWave) { heardWave = g.wave; Sound.play(g.waves[g.wave - 1].groups.some(q => MONSTERS[q.kind].boss) ? 'boss' : 'wave'); }
  }

  // ── 스테이지 선택 ────────────────────────────────────
  const nextStage = () => {
    for (let d = 1; d <= 10; d++) for (let m = 0; m < MAPS.length; m++) if (!starOf(m, d) && isOpen(m, d)) return [m, d];
    return [0, 10];
  };
  function buildMenu() {
    $('maps').innerHTML = `<article class="map"><canvas width="${COLS * 24}" height="${ROWS * 24}" aria-hidden="true"></canvas>
      <h3>${TUTORIAL.map.name}</h3><p>튜토리얼, 별 기록에 영향 없음</p><p class="about">개발자의 특징과 업무 배치, 독촉, 취소 방법을 직접 해 보며 배웁니다. 이미 게임을 진행했어도 언제든 다시 할 수 있습니다.</p><button id="tutorCard" class="main"></button></article>`  + MAPS.map((M, m) => `<article class="map"><canvas width="${COLS * 24}" height="${ROWS * 24}" aria-hidden="true"></canvas>
      <h3>${M.name}</h3><p>회사 ${M.starts.length}곳, 집 ${M.goals.length}곳</p>
      <div class="levels">${Array.from({ length: 10 }, (_, i) => `<button id="s${m}-${i + 1}" data-m="${m}" data-d="${i + 1}"></button>`).join('')}</div></article>`).join('');
    document.querySelectorAll('.map canvas').forEach((cv, m) => { const c = cv.getContext('2d'); c.scale(0.5, 0.5); drawTerrain(c, m ? MAPS[m - 1] : TUTORIAL.map); });
    $('tutorCard').onclick = startTutorial;
  }
  function refreshMenu() {
    const [nm, nd] = nextStage(); let sum = 0, clear = 0;
    document.querySelectorAll('.levels button').forEach(b => {
      const m = +b.dataset.m, d = +b.dataset.d, s = starOf(m, d), open = isOpen(m, d); sum += s; if (s) clear++;
      b.disabled = !open; b.className = open && !s ? 'now' : '';
      b.title = level(d); b.innerHTML = `${d}<span class="lv">${LEVELS[d - 1][1]}</span><span class="stars">${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : open ? '도전' : '잠김'}</span>`;
      b.setAttribute('aria-label', `${MAPS[m].name} ${level(d)}, ${s ? `별 ${s}개` : open ? '도전 가능' : '잠김'}`);
    });
    $('resume').textContent = `${MAPS[nm].name} ${level(nd)} 시작`; $('resume').onclick = () => start(nm, nd);
    $('tutorCard').textContent = save.tutorial === 'done' ? '튜토리얼 다시 하기' : '튜토리얼 시작';
    $('progress').textContent = `${clear}/100 완료, 별 ${sum}/300`;
  }
  $('maps').addEventListener('click', e => { const b = e.target.closest('.levels button'); if (b && !b.disabled) start(+b.dataset.m, +b.dataset.d); });
  function showMenu() { endTutorial(); g = null; $('play').hidden = true; $('menu').hidden = false; refreshMenu(); sceneDrawn = false; }

  // ── 대화 창 ──────────────────────────────────────────
  const D = $('dialog');
  // buttons: [문구, 실행할 함수] (첫 번째가 기본 버튼) / 그냥 닫으면 escape 실행
  function ask(html, buttons, escape) {
    let run = escape;
    D.innerHTML = html + `<div class="acts">${buttons.map(([s], i) => `<button id="d-${i}" ${i ? '' : 'class="main"'}>${s}</button>`).join('')}</div>`;
    buttons.forEach(([, f], i) => { $('d-' + i).onclick = () => { run = f; Sound.play('click'); D.close(); }; });
    D.onclose = () => { D.onclose = null; if (run) run(); };
    D.showModal(); D.scrollTop = 0; $('d-0').focus({ preventScroll: true });
  }

  // ── 튜토리얼 ─────────────────────────────────────────
  let tut = null;                                          // { i, step, cells, text }
  const setTutorial = v => { save.tutorial = v; store(); };
  function startTutorial() {
    if (save.tutorial !== 'done') setTutorial('started');
    start(-1, 1); tut = { i: -1 }; $('coach').hidden = false; $('play').classList.add('tut'); enterStep(0);
  }
  function endTutorial() { tut = null; ui.marks = []; $('coach').hidden = true; $('play').classList.remove('tut'); $('play').dataset.hint = ''; }
  const roster = kinds => `<ul class="roster">${kinds.map(k => {
    const K = MONSTERS[k], bar = (s, v) => `<span class="bar">${s}<i><b style="width:${Math.round(v * 100)}%"></b></i></span>`;
    return `<li><canvas width="112" height="112" data-f="${k}" aria-hidden="true"></canvas><div><strong>${K.name}</strong>${bar('체력', Math.max(0.08, Math.sqrt(K.hp / 13)))}${bar('속도', K.speed / 1.8)}<small>${TUTORIAL.notes[k]}</small></div></li>`;
  }).join('')}</ul>`;
  function enterStep(i) {
    const step = TUTORIAL.steps[i], next = () => { if (tut) enterStep(i + 1); };
    if (tut.i >= 0 && !step.dialog) Sound.play('upgrade');
    tut = { i, step, cells: step.cells ? step.cells(g) : [], text: '' };
    g.gold = Math.max(g.gold, step.gold || 0); ui.selected = -1; ui.tool = null; $('play').dataset.hint = step.hint || '';
    if (step.dialog) {
      const d = step.dialog; $('coach').innerHTML = `<p>${d.title}</p>`;
      ask(`<h2>${d.title}</h2>${d.body.map(p => `<p>${p}</p>`).join('')}${d.roster ? roster(d.roster) : ''}`, [['다음', next]], next);
      D.querySelectorAll('[data-f]').forEach(cv => { const c = cv.getContext('2d'), s = MONSTERS[cv.dataset.f].size; c.scale(2 / s, 2 / s); drawMonster(c, cv.dataset.f, 28 * s, 30 * s, 0); });
    }
  }
  function runTutorial() {                                 // 매 프레임: 안내 문구와 단계 완료 확인
    const { i, step, cells } = tut; if (step.dialog) return;
    ui.marks = step.type ? cells.filter(c => !g.towers[c] || g.towers[c].type !== step.type) : cells;
    const done = step.type ? !ui.marks.length : step.done ? step.done(g, cells) : step.wave ? g.state === 'ready' && g.wave >= step.wave : false;
    if (done) { ui.marks = []; enterStep(i + 1); return; }
    const text = step.fight && g.state === 'fight' ? step.fight : step.say;
    if (text === tut.text) return; tut.text = text;
    if (step.wave && g.state === 'fight') $('play').dataset.hint = '';
    $('coach').innerHTML = `<p>${text} <small>${i + 1}/${TUTORIAL.steps.length}</small></p><div>${step.next ? '<button id="c-next" class="main">다음</button>' : ''}<button id="c-skip">건너뛰기</button></div>`;
    if (step.next) { $('c-next').onclick = () => enterStep(i + 1); $('c-next').focus({ preventScroll: true }); }
    $('c-skip').onclick = () => { if (save.tutorial !== 'done') setTutorial('skipped'); showMenu(); };
  }
  // 교육 중에는 지금 배우는 조작만 허용(자유 연습 제외)
  const locked = ok => { if (!tut || tut.step.free || ok(tut.step)) return false; toast('지금은 안내에 나온 것부터 해 보세요'); Sound.play('error'); return true; };
  $('tutor').onclick = startTutorial;
  function welcome() {                                     // 처음 접속했을 때만 물어봄
    if (save.tutorial || Object.keys(save.stars).length) return;
    const skip = () => setTutorial('declined');
    ask(`<canvas id="d-art" width="640" height="220" aria-hidden="true"></canvas><h2>처음 오셨나요?</h2><p>3분 정도의 신입 교육(튜토리얼)에서 개발자와 업무 사용법을 직접 해 보며 배울 수 있습니다. 나중에 첫 화면에서 다시 시작할 수도 있습니다.</p>`,
      [['교육 받기', startTutorial], ['바로 시작하기', skip]], skip);
    const c = $('d-art').getContext('2d'); c.scale(2, 2); c.fillStyle = '#ff9a5c'; c.fillRect(0, 0, 320, 110); el(c, 236, 66, 46, 46, '#ffe2a8'); c.fillStyle = '#6a2240'; c.fillRect(0, 84, 320, 26);
    drawOffice(c, 42, 86, 52, 70); ['senior', 'junior', 'runner'].forEach((k, i) => drawMonster(c, k, 108 + i * 46, 72, 1, 1, 1.15)); c.save(); c.translate(282, 64); drawHome(c, 0, 0); c.restore();
  }

  // ── 게임 시작 ────────────────────────────────────────
  function start(m, d) {
    endTutorial(); g = new Game(m, d); paused = false; shown = false; acc = 0; heardWave = 0; Sound.play('click'); infoKey = '';
    Object.assign(ui, { tool: 'gun', selected: -1, hover: null, version: -1 });
    $('menu').hidden = true; $('play').hidden = false; $('result').hidden = true; $('pause').textContent = '일시정지';
    $('stageName').innerHTML = `${g.map.name}<small>${g.practice ? '튜토리얼' : level(d)}</small>`;
    scrollTo(0, 0); fit(); if (ui.flip) ui.tool = null;        // 세로 화면은 먼저 퇴근 예정자를 보여줌
  }
  function fit() {
    if (!g) return;
    ui.flip = tall.matches;
    const [nx, ny] = ui.flip ? [ROWS, COLS] : [COLS, ROWS];
    const f = $('field'), st = getComputedStyle(f), w = f.clientWidth - parseFloat(st.paddingLeft) * 2 - 10, h = f.clientHeight - parseFloat(st.paddingTop) * 2 - 10;
    const css = Math.max(150, Math.min(w, h * nx / ny)), dpr = Math.min(2, devicePixelRatio || 1);
    const cv = $('board'); cv.style.width = css + 'px'; cv.style.height = css * ny / nx + 'px';
    cv.width = Math.round(css * dpr); cv.height = Math.round(css * ny / nx * dpr); scale = cv.width / (nx * U);
    terrain = document.createElement('canvas'); terrain.width = cv.width; terrain.height = cv.height;
    const c = terrain.getContext('2d'); c.scale(scale, scale); drawTerrain(c, g.map, ui.flip);
  }
  const ro = new ResizeObserver(fit); ro.observe($('field')); tall.addEventListener('change', fit);

  function toast(s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 1700); }

  // ── 조작 ─────────────────────────────────────────────
  const tools = $('tools');
  tools.innerHTML = TYPES.map((k, i) => `<button id="t-${k}" data-k="${k}" title="${TOWERS[k].name}, 단축키 ${i + 1}" aria-label="${TOWERS[k].name} ${TOWERS[k].cost}만 원"><canvas width="108" height="108" aria-hidden="true"></canvas><i class="full">${TOWERS[k].name}</i><i class="short">${SHORT[k]}</i><span>${TOWERS[k].cost}만 원</span></button>`).join('');
  tools.querySelectorAll('button').forEach(b => { const c = b.querySelector('canvas').getContext('2d'); c.scale(2, 2); drawTower(c, b.dataset.k, 27, 28, 1, -0.8); });
  const pick = k => { ui.tool = ui.tool === k ? null : k; ui.selected = -1; ui.hoverKey = ''; Sound.play('click'); };
  tools.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.k); });

  const over = () => !g || g.state === 'won' || g.state === 'lost';
  const cellAt = e => {
    const r = $('board').getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.height;
    const x = Math.floor((ui.flip ? b : a) * COLS), y = Math.floor((ui.flip ? a : b) * ROWS);
    return inside(x, y) ? { x, y, i: idx(x, y) } : null;
  };
  function act(c, first) {
    if (over() || !c) return;
    const t = g.towers[c.i];
    if (t && !(t.type === 'wall' && ui.tool && ui.tool !== 'wall')) { if (first) { ui.selected = c.i; ui.tool = null; Sound.play('click'); } return; }
    if (!ui.tool) { if (first && ui.selected < 0) toast('배치할 업무를 먼저 고르세요'); ui.selected = -1; return; }
    if (tut && !tut.step.free && !(tut.step.type === ui.tool && tut.cells.includes(c.i))) { if (first) locked(() => false); return; }
    const why = g.build(c.i, ui.tool);
    if (why) { if (first) { toast(why); Sound.play('error'); } } else { ui.selected = -1; Sound.play('build'); }
  }
  const board = $('board');
  board.addEventListener('pointerdown', e => {
    if (e.button === 2) return;
    const c = cellAt(e); ui.hover = c; lastCell = c ? c.i : -1; painting = ui.tool === 'wall'; act(c, true);
    try { board.setPointerCapture(e.pointerId); } catch {}
  });
  board.addEventListener('pointermove', e => {
    const c = cellAt(e); ui.hover = c;
    if (painting && c && c.i !== lastCell && ui.tool === 'wall') { lastCell = c.i; act(c, false); }   // 벽은 끌어서 연속 배치
  });
  const lift = e => { painting = false; if (e.pointerType !== 'mouse') ui.hover = null; };
  board.addEventListener('pointerup', lift); board.addEventListener('pointercancel', lift);
  board.addEventListener('pointerleave', () => { ui.hover = null; });
  board.addEventListener('contextmenu', e => { e.preventDefault(); ui.tool = null; ui.selected = -1; });

  const nextWave = () => { if (over() || g.state !== 'ready' || locked(s => s.wave)) return; const b = g.startWave(); if (b) toast(`조기 착수 보너스 +${b}만 원`); if (paused) togglePause(); };
  const togglePause = () => { if (over()) return; paused = !paused; $('pause').textContent = paused ? '계속하기' : '일시정지'; };
  const cycleSpeed = () => { save.speed = save.speed % 3 + 1; store(); };
  const upgrade = () => {
    if (ui.selected < 0 || over() || locked(s => s.up && tut.cells.includes(ui.selected))) return;
    if (g.upgrade(ui.selected)) { Sound.play('upgrade'); return; }
    Sound.play('error'); toast(upgradeCost(g.towers[ui.selected]) ? '예산이 부족합니다' : '이미 최고로 독촉했습니다');
  };
  const sell = () => { if (ui.selected >= 0 && !over() && !locked(s => s.sell && tut.cells.includes(ui.selected))) { toast(`예산 ${g.sell(ui.selected)}만 원을 회수했습니다`); ui.selected = -1; Sound.play('sell'); } };
  $('next').onclick = nextWave; $('pause').onclick = togglePause; $('speed').onclick = cycleSpeed;
  let leaveAt = 0;
  $('back').onclick = () => {                              // 진행 중이면 한 번 더 눌러야 나감
    if (!over() && g.wave > 0 && Date.now() - leaveAt > 2500) { leaveAt = Date.now(); toast('한 번 더 누르면 진행 상황을 버리고 나갑니다'); return; }
    showMenu();
  };
  $('info').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'up') upgrade(); else if (b.id === 'sell') sell(); else if (b.id === 'close') ui.selected = -1;
    else if (b.id === 'aim') { const t = g.towers[ui.selected], k = Object.keys(AIM); t.aim = k[(k.indexOf(t.aim) + 1) % k.length]; }
  });
  addEventListener('keydown', e => {
    if (!g || D.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const n = +e.key;
    if (n >= 1 && n <= TYPES.length) pick(TYPES[n - 1]);
    else if (e.code === 'Space') { if (over()) return; e.preventDefault(); nextWave(); }
    else if (e.code === 'KeyM') toggleMute(); else if (e.code === 'KeyP') togglePause(); else if (e.code === 'KeyF') cycleSpeed();
    else if (e.code === 'KeyU') upgrade(); else if (e.code === 'KeyX') sell();
    else if (e.key === 'Escape') { ui.tool = null; ui.selected = -1; }
  });

  // ── 안내 영역 ────────────────────────────────────────
  const f1 = n => n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
  const target = k => ({ ga: '지상과 공중', g: '지상만', a: '공중만' }[TOWERS[k].hits]);
  function statRow(k, lv, up) {
    const a = towerStats(k, lv), b = up ? towerStats(k, lv + 1) : null, v = (x, y, s = '') => `<b>${x}${s}${b && y !== x ? ` → ${y}${s}` : ''}</b>`;
    return `<div class="row"><span>피해 ${v(f1(a.dmg), b && f1(b.dmg))}</span><span>초당 <b>${a.rate}회</b></span><span>사거리 ${v(f1(a.range), b && f1(b.range))}</span>${a.slow ? `<span>감속 ${v(Math.round(a.slow * 100), b && Math.round(b.slow * 100), '%')}</span>` : ''}<span>대상 <b>${target(k)}</b></span></div>`;
  }
  function drawInfo() {
    const t = ui.selected >= 0 ? g.towers[ui.selected] : null; if (!t) ui.selected = -1;
    const key = t ? ['t', ui.selected, t.level, t.aim, g.refund(t), g.gold >= (upgradeCost(t) || 0)].join() : ui.tool ? 'b' + ui.tool + g.wave + g.state : 'w' + g.wave + g.state;
    if (key === infoKey) return; infoKey = key;
    const box = $('info'), focus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : '';
    if (t) {
      const c = upgradeCost(t);
      box.innerHTML = `<h3>${TOWERS[t.type].name}${t.type === 'wall' ? '' : ` <small>${URGENCY[t.level - 1]}</small>`}<button id="close">닫기</button></h3>${t.type === 'wall' ? `<p>${TOWERS.wall.desc}</p>` : statRow(t.type, t.level, !!c)}
        <div class="acts">${c ? `<button id="up" class="main" ${g.gold < c ? 'disabled' : ''} title="${URGENCY[t.level]}">독촉 ${c}만 원</button>` : ''}<button id="sell">업무 취소 +${g.refund(t)}만 원</button>${TOWERS[t.type].aim ? `<button id="aim">${AIM[t.aim]}</button>` : ''}</div>`;
      if (focus && $(focus)) $(focus).focus();
      return;
    }
    const W = g.state === 'ready' ? g.waves[g.wave] : g.waves[g.wave - 1];
    const foes = `<div class="row">${W.groups.map(q => `<span class="foe"><canvas width="76" height="76" data-f="${q.kind}" aria-hidden="true"></canvas><span class="${MONSTERS[q.kind].air ? 'air' : ''}">${MONSTERS[q.kind].name} ${q.count}${MONSTERS[q.kind].air ? ' (공중)' : ''}${MONSTERS[q.kind].leak > 1 ? `, 퇴근 시 인력 -${MONSTERS[q.kind].leak}` : ''}</span></span>`).join('')}</div>`;
    const T = ui.tool && TOWERS[ui.tool];
    box.innerHTML = (T ? `<h3>${T.name}</h3><p>${T.desc}</p>${T.rate ? statRow(ui.tool, 1) : ''}` : '') + `<h3>${g.state === 'ready' ? g.wave + 1 : g.wave}차 퇴근 ${g.state === 'ready' ? '예정자' : '중인 개발자'}</h3>${foes}`;
    box.querySelectorAll('[data-f]').forEach(cv => { const c = cv.getContext('2d'), s = MONSTERS[cv.dataset.f].size; c.scale(1.45 / s, 1.45 / s); drawMonster(c, cv.dataset.f, 26 * s, 28 * s, 0); });
  }
  const set = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
  function drawHud() {
    set('lives', g.lives + '명'); $('lives').classList.toggle('low', g.lives <= 6); set('gold', g.gold + '만 원'); set('wave', `${g.wave}/${g.waves.length}차`);
    set('speed', save.speed + '배'); const r = g.state === 'ready'; $('next').disabled = !r;
    set('next', r ? (g.countdown === null ? `${g.wave + 1}차 퇴근 시작` : `${g.wave + 1}차 퇴근 시작 (${Math.ceil(g.countdown)}초)`) : over() ? '스테이지 종료' : `개발자 ${g.monsters.length + g.queue.length}명 남음`);
    tools.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.k === ui.tool); b.classList.toggle('poor', g.gold < TOWERS[b.dataset.k].cost); });
    drawInfo(); document.querySelector('.dock').classList.toggle('sel', ui.selected >= 0);
  }
  function finish() {
    shown = true; ui.tool = null; ui.selected = -1;
    if (g.practice) {
      setTutorial('done'); endTutorial(); Sound.play('win'); const R = $('result');
      R.innerHTML = `<h2>교육 수료</h2><p class="big" aria-hidden="true">★★★</p><p>${g.kills}명의 퇴근을 막았습니다. 이제 실전에 투입될 준비가 끝났습니다.</p>
        <div><button id="r-go" class="main">${MAPS[0].name} ${level(1)} 시작</button><button id="r-again">다시 교육받기</button><button id="r-menu">스테이지 선택</button></div>`;
      R.hidden = false; $('r-go').onclick = () => start(0, 1); $('r-again').onclick = startTutorial; $('r-menu').onclick = showMenu; $('r-go').focus();
      return;
    }
    const win = g.state === 'won'; Sound.play(win ? 'win' : 'lose'); const s = g.stars(), m = g.mapIndex, d = g.diff, k = m + '-' + d;
    if (win && s > (save.stars[k] || 0)) { save.stars[k] = s; store(); }
    const R = $('result'), more = win && d < 10;
    R.innerHTML = `<h2>${win ? '퇴근 저지 성공' : '퇴근 저지 실패'}</h2><p class="big" aria-label="별 ${s}개">${'★'.repeat(s) + '☆'.repeat(3 - s)}</p>
      <p>${win ? `${g.kills}명의 퇴근을 막고 인력 ${g.lives}명을 지켰습니다.` : `${g.wave}차 퇴근을 막지 못해 모두 집에 갔습니다. 서류 더미로 길을 늘리고 공중 대비도 확인해 보세요.`}</p>
      <div>${more ? `<button id="r-next" class="main">${level(d + 1)} 도전</button>` : ''}<button id="r-again" ${more ? '' : 'class="main"'}>다시 하기</button><button id="r-menu">스테이지 선택</button></div>`;
    R.hidden = false;
    if (more) $('r-next').onclick = () => start(m, d + 1);
    $('r-again').onclick = () => start(m, d); $('r-menu').onclick = showMenu;
    (more ? $('r-next') : $('r-again')).focus();
  }

  // ── 매 프레임 ────────────────────────────────────────
  let sceneDrawn = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; ui.clock += still ? 0 : dt;
    if (!g) {
      const cv = $('scene');
      if (scrollY < innerHeight && !(still && sceneDrawn)) {
        const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); drawScene(c, w, h, ui.clock + 5); sceneDrawn = true;
      }
    } else {
      if (!paused && !D.open) { acc += dt * save.speed; while (acc >= 1 / 60) { g.step(1 / 60); acc -= 1 / 60; } listen(); }
      if (tut && !over()) runTutorial();
      if (ui.version !== g.version) { ui.version = g.version; ui.paths = g.paths(); }
      ui.showAir = g.state === 'ready' && g.waves[g.wave].groups.some(q => MONSTERS[q.kind].air);
      const h = ui.hover, k = h && ui.tool ? [h.i, ui.tool, g.version, g.gold >= TOWERS[ui.tool].cost, Math.floor(g.time * 5)].join() : '';
      if (k !== ui.hoverKey) { ui.hoverKey = k; ui.hoverWhy = k ? g.whyNot(h.i, ui.tool) : null; }
      const c = board.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(terrain, 0, 0); c.setTransform(scale, 0, 0, scale, 0, 0);
      drawGame(c, g, ui); drawHud();
      if (over() && !shown) finish();
    }
    pickMusic(); requestAnimationFrame(frame);
  }
  buildMenu(); refreshMenu(); requestAnimationFrame(frame); welcome();
}
