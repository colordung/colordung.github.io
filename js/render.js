// 그리기: 모든 그림은 코드로 그립니다. 스프라이트 좌표는 한 칸 = 48 단위입니다.
'use strict';

const U = 48, TAU = Math.PI * 2;
const pathCache = {};
const fillPath = (c, d, f) => { c.fillStyle = f; c.fill(pathCache[d] || (pathCache[d] = new Path2D(d))); };
const el = (c, x, y, rx, ry, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fill(); };
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const line = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const eyes = (c, x, y, gap, r = 2.6) => { for (const s of [0, gap]) { el(c, x + s, y, r, r * 1.15, '#2b1420'); el(c, x + s + r * 0.3, y - r * 0.4, r * 0.35, r * 0.35, '#fff'); } };
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

// ── 개발자 캐릭터 (오른쪽을 보는 그림) ─────────────────────
// 공통 몸: 다리, 몸통, 머리, 머리카락, 눈. 소품은 각 캐릭터가 덧그립니다.
const HAIR = {
  messy: 'M-10-7C-14-15-9-22-5-20L-4-24L1-21L6-24L7-20C12-18 13-13 12-10Q7-12 4-15Q-2-12-5-13Q-6-8-8-4Z',
  neat: 'M-10-6C-13-19-4-23 3-22C10-21 13-16 12-11Q4-12 0-17Q-3-13-6-12Q-6-7-8-4Z',
  long: 'M-9 4C-16-4-13-23 2-22C11-22 13-15 12-11Q4-12 1-17Q-3-12-5-11Q-4-2-5 4Z',
  thin: 'M-10-5C-12-10-11-15-8-17Q-7-11-6-8L-7-3Z',
};
function dev(c, t, o) {
  const r = Math.sin(t * o.pace) * o.stride;
  line(c, [[-3, 9], [-3 - r, 15]], 5, o.pants); line(c, [[3, 9], [3 + r, 15]], 5, o.pants);
  line(c, [[-4 - r, 16], [-1 - r, 16]], 3.5, '#2b1420'); line(c, [[2 + r, 16], [5 + r, 16]], 3.5, '#2b1420');
  box(c, -8, -2, 16, 13, 5, o.shirt); box(c, -8, -2, 5, 13, 3, o.shade);
  el(c, 1, -10, 10.5, 10, o.skin || '#ffd3ae'); el(c, -5, -8, 2, 2.6, '#eeb288');
  if (o.hair) fillPath(c, HAIR[o.hair], o.hairColor);
  eyes(c, 3, -9, 6, 1.9);
  if (o.glasses) { c.strokeStyle = '#2b1420'; c.lineWidth = 1.4; for (const x of [2.6, 9.2]) { c.beginPath(); c.arc(x, -9, 3.2, 0, TAU); c.stroke(); } line(c, [[-0.6, -9], [-6, -10]], 1.4, '#2b1420'); }
  line(c, [[5, -3.6], [8, -3.8]], 1.3, '#8f3f3a');
}
const hand = (c, pts, sleeve, skin = '#ffd3ae') => { line(c, pts, 4.5, sleeve); const [x, y] = pts[pts.length - 1]; el(c, x, y, 2.6, 2.6, skin); };

const SPRITES = {
  junior(c, t) {                                       // 후드티에 노트북을 펼친 채 퇴근
    dev(c, t, { pace: 9, stride: 3.5, pants: '#34507c', shirt: '#22a39a', shade: '#16786f', hair: 'messy', hairColor: '#3b2622' });
    fillPath(c, 'M6 6L17 6L20-4L10-4Z', '#5d6675'); fillPath(c, 'M8 5L16 5L18.4-3L11-3Z', '#a5f0e4'); box(c, 2, 6, 15, 2.6, 1, '#c9d1db');
    hand(c, [[-2, 2], [1, 7], [6, 7]], '#16786f');
  },
  runner(c, t) {                                       // 넥타이를 휘날리며 칼퇴
    const f = Math.sin(t * 14) * 2.5;
    c.save(); c.rotate(0.2);
    for (const y of [-12, -2, 7]) line(c, [[-24, y], [-17, y]], 2, 'rgba(255,255,255,.8)');
    line(c, [[-4, 1], [-12, 4]], 4.5, '#dfe6ee'); box(c, -20, 3, 12, 9, 2, '#8a5430'); box(c, -20, 6, 12, 2, 0, '#63391f');
    dev(c, t, { pace: 20, stride: 7, pants: '#3a3f55', shirt: '#ffffff', shade: '#cfd8e3', hair: 'neat', hairColor: '#8a4a26' });
    line(c, [[4, 1], [-4, 2 + f * 0.4], [-14, -1 + f]], 3.6, '#e2333f'); hand(c, [[3, 3], [10, 5], [14, 0]], '#dfe6ee');
    c.restore();
  },
  intern(c, t) {                                       // 사원증을 건 인턴 무리
    dev(c, t, { pace: 16, stride: 5, pants: '#5a4a86', shirt: '#ffc933', shade: '#d99a1c' });
    c.save(); c.translate(0, -4); fillPath(c, 'M-10-9C-11-21 11-23 12-12L18-11Q18-8 12-9Z', '#f0622e'); fillPath(c, 'M-10-9C-10-14-8-17-4-18L-3-9Z', '#bf4419'); c.restore();
    line(c, [[-3, -1], [1, 5], [5, -1]], 1.5, '#2f6fd0'); box(c, -2, 4, 7, 6, 1, '#fff'); box(c, -1, 5, 2.5, 3, 0.5, '#2f6fd0');
  },
  senior(c, t) {                                       // 체크 셔츠, 수염, 거대한 백팩, 커피
    box(c, -21, -8, 17, 21, 6, '#3f5b46'); box(c, -19, 1, 11, 9, 3, '#567a5e'); line(c, [[-17, -8], [-10, -8]], 3, '#2b3f31');
    dev(c, t, { pace: 6, stride: 2.5, pants: '#4d4038', shirt: '#c8463f', shade: '#96302f', hair: 'neat', hairColor: '#a9a4a6' });
    for (const x of [-3, 2, 6]) line(c, [[x, -1], [x, 10]], 1.1, '#5f1f2b'); for (const y of [2, 6]) line(c, [[-7, y], [7, y]], 1.1, '#5f1f2b');
    fillPath(c, 'M-6-7Q-5 4 4 3Q12 2 11-6Q8-4 6-5Q0-2-6-7Z', '#c9c4c6');
    c.strokeStyle = '#2b1420'; c.lineWidth = 1.4; for (const x of [2.6, 9.2]) { c.beginPath(); c.arc(x, -9, 3.2, 0, TAU); c.stroke(); }
    hand(c, [[2, 4], [8, 7], [13, 4]], '#96302f'); box(c, 12, -2, 8, 9, 2, '#fff'); box(c, 12, 1, 8, 3, 0, '#8a5430');
    line(c, [[15, -5], [17, -8 + Math.sin(t * 4)], [15, -11]], 1.5, 'rgba(255,255,255,.8)');
  },
  lead(c, t) {                                         // 보스: 서버 랙을 짊어진 개발팀장
    box(c, -24, -21, 17, 33, 3, '#2d3447');
    for (let i = 0; i < 4; i++) { box(c, -22, -18 + i * 7.4, 13, 5, 1, '#4b5672'); el(c, -19, -15.5 + i * 7.4, 1.3, 1.3, (Math.floor(t * 4) + i) % 3 ? '#7cf28a' : '#ff6a4d'); line(c, [[-16, -15.5 + i * 7.4], [-11, -15.5 + i * 7.4]], 1.2, '#8f9bb8'); }
    dev(c, t, { pace: 4, stride: 2.5, pants: '#262b45', shirt: '#39406a', shade: '#262b45', hair: 'thin', hairColor: '#5b4a46', skin: '#f7c49b' });
    fillPath(c, 'M-1-2L7-2L3 6Z', '#fff'); fillPath(c, 'M2-1L4-1L5 6L3 9L1.5 6Z', '#e2333f');
    line(c, [[1, -14], [5, -12.5]], 1.8, '#5b4a46'); line(c, [[8, -12.5], [11, -14]], 1.8, '#5b4a46'); line(c, [[-5, -17], [2, -19.5], [7, -18]], 1.2, '#5b4a46');
    hand(c, [[4, 4], [11, 4], [14, -1]], '#262b45', '#f7c49b'); box(c, 11, -7, 10, 8, 1, '#fff6e2'); for (const y of [-5, -3, -1]) line(c, [[13, y], [19, y]], 0.9, '#a3274b');
  },
  frontend(c, t) {                                     // 종이비행기를 탄 프런트엔드
    c.save(); c.rotate(Math.sin(t * 6) * 0.07); c.save(); c.translate(-2, -3); c.scale(0.88, 0.88);
    dev(c, t, { pace: 0, stride: 0, pants: '#5a4a86', shirt: '#ff8fb0', shade: '#d9638a', hair: 'long', hairColor: '#a52f6b' }); hand(c, [[2, 3], [11, 5]], '#d9638a'); c.restore();
    fillPath(c, 'M-24 1L26 7L-15 13Z', '#ffffff'); fillPath(c, 'M-15 13L26 7L-9 18Z', '#b9cbe0'); line(c, [[-24, 1], [26, 7]], 1.2, '#b9cbe0');
    c.restore();
  },
  backend(c, t) {                                      // 프로펠러 모자를 쓴 백엔드
    dev(c, t, { pace: 4, stride: 2, pants: '#3a3f55', shirt: '#7a55c7', shade: '#57389a', hair: 'messy', hairColor: '#26324a', glasses: true });
    fillPath(c, 'M-10-13C-9-25 11-25 12-13Q1-17-10-13Z', '#2f8fd8'); fillPath(c, 'M-2-15C-2-20 0-22 1-22C3-22 5-20 5-15Q1-16-2-15Z', '#ffd75e');
    const w = Math.cos(t * 30) * 15; line(c, [[1, -22], [1, -26]], 2, '#2b1420'); el(c, 1 + w / 2, -26, Math.abs(w / 2) + 1, 2.2, '#f0622e'); el(c, 1 - w / 2, -26, Math.abs(w / 2) + 1, 2.2, '#ffb45e');
    hand(c, [[2, 3], [9, 6]], '#57389a'); box(c, 5, 5, 13, 4, 1, '#e8edf2'); for (const x of [7, 10, 13]) box(c, x, 6, 2, 1.5, 0, '#7c889a');
  },
  devops(c, t) {                                       // 구름(클라우드)을 타고 다니는 데브옵스
    c.save(); c.translate(0, -5);
    dev(c, t, { pace: 0, stride: 0, pants: '#34507c', shirt: '#f0722e', shade: '#b94d17' });
    fillPath(c, 'M-10-9C-11-24 11-26 12-12Q1-16-10-9Z', '#2c6b74'); fillPath(c, 'M-11-8Q1-17 13-11L13-14Q1-20-11-12Z', '#4c9aa2'); el(c, 1, -22, 3, 3, '#fff'); c.restore();
    for (const [x, y, r] of [[-15, 9, 8], [14, 9, 8], [-5, 8, 10], [6, 9, 10]]) el(c, x, y + 2, r, r * 0.85, '#b3d0e6');
    for (const [x, y, r] of [[-15, 8, 7.5], [14, 8, 7.5], [-5, 6, 9.5], [6, 7, 9.5]]) el(c, x, y, r, r * 0.8, '#ffffff');
    line(c, [[-4, 5], [-8, 8], [-4, 11]], 1.8, '#3f87b5'); line(c, [[6, 5], [10, 8], [6, 11]], 1.8, '#3f87b5'); line(c, [[2.5, 4], [-0.5, 12]], 1.8, '#3f87b5');
  },
  cto(c, t) {                                          // 보스: 로켓을 탄 CTO
    const f = 8 + Math.sin(t * 25) * 4;
    c.save(); c.translate(-1, -6); c.scale(0.85, 0.85);
    dev(c, t, { pace: 0, stride: 0, pants: '#2b2b3a', shirt: '#33333f', shade: '#1f1f29', hair: 'neat', hairColor: '#d8d4d0', glasses: true }); box(c, -3, -3, 9, 4, 2, '#4a4a58'); hand(c, [[3, 4], [12, 1], [15, -5]], '#1f1f29'); c.restore();
    fillPath(c, 'M-18 4L-26-4L-12 1Z', '#b32a35'); el(c, -20 - f / 2, 9, f, 4.5, '#ff8a3d'); el(c, -19 - f / 4, 9, f / 2, 2.6, '#fff2a8');
    fillPath(c, 'M-19 3Q8-1 25 9Q8 19-19 15Z', '#f5f0ea'); fillPath(c, 'M-19 10Q8 12 25 9Q8 19-19 15Z', '#cfc5c0'); fillPath(c, 'M14 4.4Q21 6 25 9Q20 12.5 14 14Z', '#e2333f'); fillPath(c, 'M-16 12L-25 20L-7 15Z', '#e2333f');
    el(c, 4, 9, 3.4, 3.4, '#2c6b74'); el(c, 3.4, 8.2, 1.8, 1.8, '#a5f0e4');
  },
};
function drawMonster(c, kind, x, y, t, dir = 1, scale = 1) {
  c.save(); c.translate(x, y); c.scale(dir * scale * MONSTERS[kind].size, scale * MONSTERS[kind].size); SPRITES[kind](c, t); c.restore();
}

// ── 건물: 퇴근을 막는 회사 업무들 ─────────────────────────
function drawTower(c, type, x, y, level = 1, angle = -Math.PI / 2, flash = 0, t = 0) {
  const on = flash > 0, side = Math.cos(angle) < -0.01 ? -1 : 1;
  c.save(); c.translate(x, y);
  if (type === 'wall') {                               // 서류 더미
    box(c, -21, 12, 43, 10, 4, 'rgba(50,25,40,.4)');
    const sheet = ['#e2533f', '#fffaf0', '#f3e7cf', '#3f87b5', '#fffaf0', '#ffc933', '#f3e7cf', '#fffaf0'], edge = ['#a3302a', '#c9bda6', '#bfae8e', '#28597c', '#c9bda6', '#b98518', '#bfae8e', '#c9bda6'], dx = [0, -2, 1.5, -1, 2, -1.5, 1, -0.5];
    for (let i = 0; i < 8; i++) { box(c, -20 + dx[i], 12 - i * 4.2, 40, 7, 1.5, edge[i]); box(c, -20 + dx[i], 11 - i * 4.2, 40, 5, 1.5, sheet[i]); }
    box(c, -20, -22, 40, 12, 2, '#fffdf7'); for (const [y, w] of [[-19, 18], [-16, 24], [-13, 14]]) line(c, [[-15, y], [-15 + w, y]], 1.5, '#9aa3b5');
    box(c, 11, -24, 6, 7, 1, '#2b2b3a');
    c.restore(); return;
  }
  box(c, -21, -16, 42, 38, 6, '#5a3528'); box(c, -21, -20, 42, 34, 6, '#a86c45'); box(c, -19, -18, 38, 29, 5, '#eac99a');   // 책상
  el(c, 1, 8, 15, 4, 'rgba(90,50,30,.3)');
  if (on) c.translate(Math.cos(angle) * 2.5, Math.sin(angle) * 2.5);                                                    // 발사 반동
  if (type === 'gun') {                                // 메신저 알림
    fillPath(c, 'M-10 2L-13 12L0 5Z', '#12757a'); box(c, -17, -19, 32, 25, 9, '#12757a'); box(c, -17, -21, 32, 24, 9, '#27a3a0');
    for (let i = 0; i < 3; i++) el(c, -9 + i * 8, -9 + Math.sin(t * 7 - i) * 1.5, 2.8, 2.8, '#fff');
    const r = on ? 9 : 7.5; el(c, 14, -19, r, r, '#fff'); el(c, 14, -19, r - 1.5, r - 1.5, '#e2333f'); line(c, [[14, -22], [14, -18.5]], 2.2, '#fff'); el(c, 14, -15.6, 1.2, 1.2, '#fff');
  } else if (type === 'sniper') {                      // 긴급 장애 호출: 빨간 전화기
    fillPath(c, 'M-12-7H12L17 9Q17 11 15 11H-15Q-17 11-17 9Z', '#8f1c33'); fillPath(c, 'M-12-8H12L16 6H-16Z', '#d93a50');
    el(c, 0, -1, 7, 6, '#ffe9e2'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; el(c, Math.cos(a) * 4.4, -1 + Math.sin(a) * 3.6, 1.2, 1.2, '#8f1c33'); }
    c.save(); c.translate(0, on ? -18 : -13); c.rotate(on ? -0.2 * side : 0); box(c, -17, -5, 34, 7, 3.5, '#8f1c33'); box(c, -18, -5, 10, 11, 4, '#b32a41'); box(c, 8, -5, 10, 11, 4, '#b32a41'); c.restore();
    if (on) for (const s of [-1, 1]) line(c, [[s * 20, -20], [s * 24, -25]], 2.5, '#fff2a8');
  } else if (type === 'pulse') {                       // 전체 회의: 회의 탁자에 둘러앉은 사람들
    const b = on ? -3 : 0, hair = ['#3b2622', '#8a4a26', '#26324a', '#a9a4a6', '#a52f6b', '#5b4a46'];
    const seat = i => { const a = i / 6 * TAU + 0.52, p = Math.cos(a) * 15, q = -4 + Math.sin(a) * 11; el(c, p, q + 3 + b, 5, 4, '#39406a'); el(c, p, q - 2 + b, 4.4, 4.4, '#ffd3ae'); el(c, p, q - 4 + b, 4.4, 3, hair[i]); };
    [3, 4, 5].forEach(seat); el(c, 0, -2, 14, 9, '#7a4b34'); el(c, 0, -4, 14, 9, '#f5f0ea'); box(c, -5, -8, 7, 6, 1, '#f7b733'); box(c, 3, -5, 5, 4, 1, '#9bd3ee'); [0, 1, 2].forEach(seat);
  } else if (type === 'flak') {                        // 화상회의 소집: 웹캠 달린 모니터
    c.scale(side, 1); box(c, -3, 2, 6, 7, 1, '#5d6675'); box(c, -9, 7, 18, 4, 2, '#39455e'); c.rotate(-0.1);
    box(c, -19, -20, 38, 25, 4, '#22365e'); box(c, -16, -17, 32, 19, 2, '#5f8fe0');
    for (const [a, b, h] of [[-15, -16, '#3b2622'], [1, -16, '#a52f6b'], [-15, -7, '#a9a4a6'], [1, -7, '#8a4a26']]) { box(c, a, b, 14, 8, 1, on ? '#eaf4ff' : '#a9c8ff'); el(c, a + 7, b + 5, 3, 3, '#ffd3ae'); el(c, a + 7, b + 3, 3.1, 2, h); }
    el(c, 0, -23, 4.5, 4.5, '#22365e'); el(c, 0, -23, 2, 2, on ? '#7cf28a' : '#ff6a4d');
  } else {                                             // 기획안 수정: 빨간 펜으로 그어진 클립보드
    c.save(); c.translate(-3, on ? -5 : -3); c.rotate(-0.08); box(c, -14, -17, 28, 32, 3, '#5f3a7a'); box(c, -14, -18, 28, 31, 3, '#8a5bb0'); box(c, -11, -14, 22, 25, 1, '#fff'); box(c, -6, -21, 12, 6, 2, '#c9d1db');
    for (const [y, w] of [[-9, 16], [-4, 18], [1, 13], [6, 17]]) line(c, [[-8, y], [-8 + w, y]], 1.6, '#9aa3b5');
    line(c, [[-9, -9], [8, -8]], 2.2, '#e2333f'); line(c, [[-8, -1], [-4, -6], [0, 0], [4, -6], [8, -1]], 2.2, '#e2333f'); c.restore();
    c.save(); c.translate(12, -2); c.rotate(0.5 + Math.sin(t * 5) * 0.15); box(c, -3, -18, 6, 21, 2, '#e2333f'); box(c, -3, -18, 6, 5, 2, '#8f1c33'); fillPath(c, 'M-3 3H3L0 9Z', '#ffd3ae'); c.restore();
  }
  c.restore();
  for (let i = 0; i < level - 1; i++) { el(c, x - 12 + i * 8, y + 17, 3.3, 3.3, '#3d2430'); el(c, x - 12 + i * 8, y + 16.5, 2.3, 2.3, '#ffd75e'); }
}

// ── 지형: 퇴근길 장소 ──────────────────────────────────
// 한 칸짜리 장애물
const PROPS = {
  tree(c) { box(c, -3, 4, 7, 13, 2, '#7a4b34'); el(c, 0, -5, 17, 15, '#2d6b3f'); el(c, -3, -8, 13, 11, '#3f8a4b'); },
  desk(c) {                                            // 사무실 책상
    box(c, -18, 4, 5, 13, 1, '#6b4632'); box(c, 13, 4, 5, 13, 1, '#6b4632'); box(c, -21, -4, 42, 10, 3, '#c98d58'); box(c, -21, 2, 42, 5, 2, '#96623c');
    box(c, -3, -8, 5, 6, 0, '#4b5568'); box(c, -14, -22, 27, 17, 2, '#2d3447'); box(c, -12, -20, 23, 13, 1, '#7cc4e8'); line(c, [[-9, -16], [-1, -16]], 1.6, '#fff'); line(c, [[-9, -12], [4, -12]], 1.6, '#fff'); box(c, 15, -8, 5, 6, 1, '#e2533f');
  },
  store(c) {                                           // 편의점
    box(c, -21, -14, 42, 31, 2, '#f7f2ea'); box(c, 12, -14, 9, 31, 2, '#d9cfc4'); box(c, -22, -22, 44, 10, 2, '#1f9a6c'); box(c, -22, -15, 44, 3, 0, '#ff8a3d'); box(c, -9, -20, 18, 4, 1, '#fff');
    box(c, -18, -8, 20, 16, 1, '#a5dcf0'); for (const [x, f] of [[-16, '#e2533f'], [-10, '#ffc933'], [-4, '#5f8fe0']]) box(c, x, 0, 4, 7, 1, f); box(c, 5, -8, 11, 25, 1, '#5aa9c9'); line(c, [[8, 3], [8, 7]], 1.6, '#fff');
  },
  vending(c) {                                         // 자판기
    box(c, -15, -23, 30, 40, 3, '#b32a41'); box(c, -15, -23, 24, 40, 3, '#e2465a'); box(c, -12, -19, 18, 21, 1, '#eaf6fb');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) box(c, -11 + i * 4.3, -18 + j * 6.8, 3, 5, 1, ['#3f87b5', '#ffc933', '#1f9a6c', '#f0722e'][(i + j) % 4]); box(c, -11, 7, 16, 6, 1, '#5f1428');
  },
  cone(c) { box(c, -17, 9, 34, 7, 2, '#b94d17'); fillPath(c, 'M-12 10L-3-20H3L12 10Z', '#ff7a2e'); fillPath(c, 'M3-20L12 10H3Z', '#d9571a'); fillPath(c, 'M-8.6-1L-6-10H6L8.6-1Z', '#fff'); },
  tent(c) {                                            // 포장마차
    box(c, -18, -4, 36, 20, 1, '#ffe2a8'); box(c, -18, 4, 36, 12, 1, '#8a4a2c'); el(c, -8, 2, 4, 3, '#fff'); el(c, 6, 2, 5, 3, '#e2533f'); line(c, [[6, -2], [7, -7]], 1.5, 'rgba(255,255,255,.9)');
    fillPath(c, 'M-22-4L-15-21H15L22-4Z', '#f0542e'); for (const x of [-12, 4]) fillPath(c, x < 0 ? 'M-13-4L-9-21H-2L-3-4Z' : 'M7-4L5-21H11L17-4Z', '#fff3dd');
    for (const x of [-19, 19]) { el(c, x, 2, 3.6, 4.6, '#ff4a3a'); el(c, x, 1, 1.6, 2, '#ffe07a'); }
  },
  gate(c) {                                            // 개찰구
    box(c, -17, -14, 34, 33, 4, '#59677c'); box(c, -17, -20, 34, 32, 4, '#dfe6ee'); box(c, -13, -16, 26, 10, 2, '#2d3447'); line(c, [[-5, -13.5], [5, -8.5]], 2.4, '#ff5a4d'); line(c, [[5, -13.5], [-5, -8.5]], 2.4, '#ff5a4d');
    box(c, -10, -2, 20, 9, 2, '#3f87b5'); box(c, -5, 0, 10, 5, 1, '#ffd75e');
  },
  lamp(c) { box(c, -7, 11, 14, 6, 2, '#39455e'); line(c, [[0, 13], [0, -16], [11, -20]], 4, '#52617d'); el(c, 13, -15, 11, 11, 'rgba(255,230,140,.4)'); el(c, 13, -17, 6, 4, '#fff0b0'); },
  stop(c) {                                            // 버스 정류장
    box(c, -20, -19, 40, 6, 2, '#2f6fd0'); box(c, -17, -13, 3, 29, 0, '#52617d'); box(c, 14, -13, 3, 29, 0, '#52617d'); box(c, -14, -13, 28, 15, 0, 'rgba(190,230,245,.75)'); box(c, -12, 4, 24, 5, 1, '#c98d58'); box(c, -10, 9, 3, 7, 0, '#6b4632'); box(c, 7, 9, 3, 7, 0, '#6b4632');
    box(c, -7, -11, 14, 9, 2, '#1f9a6c'); box(c, -5, -9, 10, 4, 1, '#eafff2');
  },
  apt(c) {                                             // 아파트
    box(c, -17, -23, 34, 40, 2, '#f0e6dc'); box(c, 9, -23, 8, 40, 2, '#c9b8ad'); box(c, -17, -23, 34, 5, 1, '#e2763f');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) box(c, -13 + i * 8, -15 + j * 7, 5, 4.5, 0.5, (i * 2 + j) % 3 ? '#ffd75e' : '#4b5672'); box(c, -4, 12, 7, 5, 0, '#4b5672');
  },
};
function drawProp(c, kind, x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); el(c, 3, 16, 18, 5, 'rgba(30,10,30,.2)'); PROPS[kind](c); c.restore(); }

// 여러 칸짜리 장애물: 왼쪽 위가 (0, 0), 크기 w × h
const car = (c, x, y, w, h, f, dark) => { box(c, x, y, w, h, 7, dark); box(c, x, y, w, h - 3, 7, f); box(c, x + 4, y + h * 0.2, w - 8, h * 0.17, 2, '#26324a'); box(c, x + 4, y + h * 0.68, w - 8, h * 0.13, 2, '#26324a'); for (const s of [x + 3, x + w - 8]) box(c, s, y + 1, 5, 3, 1, '#fff2a8'); };
const AREAS = {
  pond(c, w, h, map) {                                 // 연못, 강
    box(c, 1, 1, w - 2, h - 2, map.area === 'river' ? 4 : 16, map.color.edge); box(c, 4, 7, w - 8, h - 11, map.area === 'river' ? 2 : 13, map.color.water);
    for (let i = 0; i < w * h / 2600; i++) { const a = 14 + hash(i, w) * (w - 42), b = 18 + hash(i, h + 9) * (h - 32); line(c, [[a, b], [a + 5, b - 2], [a + 11, b]], 2, 'rgba(255,255,255,.45)'); }
  },
  river(c, w, h, map) { AREAS.pond(c, w, h, map); 
    if (w > h) { for (let x = 6; x < w; x += 18) for (const y of [2, h - 6]) box(c, x, y, 4, 6, 1, '#f5f0ea'); }
    else for (let y = 6; y < h; y += 18) for (const x of [2, w - 6]) box(c, x, y, 4, 8, 1, '#f5f0ea');
  },
  rail(c, w, h) {                                      // 승강장 선로와 전동차
    box(c, 0, 0, w, h, 3, '#ffcf3f'); box(c, 5, 5, w - 10, h - 10, 1, '#3d4250'); for (let y = 12; y < h - 10; y += 13) box(c, 8, y, w - 16, 5, 0, '#6b5a4c');
    line(c, [[14, 7], [14, h - 7]], 2.5, '#c9d1db'); line(c, [[w - 14, 7], [w - 14, h - 7]], 2.5, '#c9d1db');
    const top = 24, len = h - 48; box(c, 8, top, w - 16, len, 8, '#1c5f58'); box(c, 8, top, w - 16, len - 4, 8, '#2aa592'); box(c, 14, top + 5, w - 28, len - 16, 3, '#e6eef2');
    for (let y = top + 16; y < top + len - 24; y += 38) box(c, 17, y, w - 34, 18, 2, '#a9b7c4');
  },
  road(c, w, h) {                                      // 꽉 막힌 차도
    box(c, 0, 0, w, h, 4, '#e8e4dc'); box(c, 4, 0, w - 8, h, 2, '#4a4b59'); const n = Math.round(h / U), f = [['#e2533f', '#a3302a'], ['#f7f2ea', '#b9b0a6'], ['#ffc933', '#b98518'], ['#5f8fe0', '#3560ad'], ['#2b2b3a', '#14141c']];
    for (let i = 0; i < n; i++) car(c, 10, i * U + 4, w - 20, U - 8, ...f[i % 5]);
  },
  bus(c, w, h) {                                       // 줄지어 선 버스
    box(c, 0, 0, w, h, 6, '#e8e4dc'); box(c, 3, 3, w - 6, h - 6, 4, '#5b5c6a');
    if (w <= U) {                                      // 세로로 선 버스는 위에서 본 모습
      box(c, 8, 8, w - 16, h - 16, 7, '#a3302a'); box(c, 8, 8, w - 16, h - 20, 7, '#e2533f'); box(c, 12, h - 30, w - 24, 11, 2, '#d6effa'); box(c, 12, 13, w - 24, 6, 2, '#d6effa');
      for (let y = 34; y < h - 60; y += 44) { box(c, 15, y, w - 30, 24, 2, '#f08a78'); line(c, [[19, y + 12], [w - 19, y + 12]], 2, '#e2533f'); } return;
    }
    for (let j = 0; j < Math.round(h / U); j++) {
      const y = j * U + 8, [f, d] = [['#3f7fe0', '#26529c'], ['#3fae62', '#25753f'], ['#e2533f', '#a3302a']][(j + (w > 150 ? 2 : 0)) % 3];
      box(c, 9, y, w - 18, 32, 5, d); box(c, 9, y, w - 18, 27, 5, f); for (let x = 16; x < w - 44; x += 20) box(c, x, y + 5, 15, 10, 2, '#d6effa'); box(c, w - 26, y + 5, 14, 13, 2, '#d6effa'); line(c, [[14, y + 21], [w - 32, y + 21]], 2, '#fff');
      for (const x of [28, w - 34]) { el(c, x, y + 31, 6, 6, '#22222c'); el(c, x, y + 31, 2.5, 2.5, '#c9d1db'); }
    }
  },
  play(c, w, h) {                                      // 놀이터
    box(c, 1, 1, w - 2, h - 2, 14, '#b98552'); box(c, 5, 5, w - 10, h - 10, 11, '#edc98b'); for (let i = 0; i < 16; i++) el(c, 16 + hash(i, 4) * (w - 32), 16 + hash(i, 8) * (h - 32), 2, 1.5, '#d3a763');
    el(c, 50, 78, 34, 8, 'rgba(120,70,30,.25)'); line(c, [[26, 76], [26, 34]], 4, '#3560ad'); line(c, [[42, 76], [42, 34]], 4, '#3560ad'); for (const y of [46, 56, 66]) line(c, [[26, y], [42, y]], 3, '#5f8fe0'); line(c, [[42, 36], [56, 54], [74, 74]], 11, '#b32a35'); line(c, [[42, 34], [57, 52], [75, 72]], 7, '#ff6a4d'); fillPath(c, 'M20 34L34 16L48 34Z', '#ffc933');
    if (h > w) c.translate(-66, 46);
    el(c, 138, 122, 36, 6, 'rgba(120,70,30,.25)'); line(c, [[104, 122], [114, 78], [124, 122]], 4, '#1f7a56'); line(c, [[154, 122], [164, 78], [174, 122]], 4, '#1f7a56'); line(c, [[114, 78], [164, 78]], 4, '#2aa592'); for (const x of [126, 146]) { line(c, [[x, 79], [x, 108]], 1.6, '#5d6675'); line(c, [[x + 9, 79], [x + 9, 108]], 1.6, '#5d6675'); box(c, x - 2, 106, 13, 4, 1, '#e2533f'); }
  },
};

// 세로 화면: 규칙은 그대로 두고 x와 y를 맞바꾼 사본을 그려, 퇴근길이 위에서 아래로 흐르게 합니다.
const swap = ([x, y]) => [y, x];
const swapRect = ([x, y, w = 1, h = 1]) => [y, x, h, w];
const flipMap = m => ({ ...m, starts: m.starts.map(swap), goals: m.goals.map(swap), rocks: m.rocks.map(swapRect), water: m.water.map(swapRect) });
const flipAt = o => o && { ...o, x: o.y, y: o.x };
const flipGame = g => ({
  time: g.time, map: flipMap(g.map), shells: g.shells.map(flipAt),
  towers: g.towers.filter(Boolean).map(w => ({ ...flipAt(w), angle: Math.PI / 2 - w.angle })).sort((a, b) => a.y - b.y),
  monsters: g.monsters.map(m => ({ ...flipAt(m), dir: m.dirY })),
  fx: g.fx.map(f => ({ ...flipAt(f), x2: f.y2, y2: f.x2 })),
});

function drawTerrain(c, map, flip = false) {
  if (flip) map = flipMap(map);
  const [nx, ny] = flip ? [ROWS, COLS] : [COLS, ROWS];
  const col = map.color, W = nx * U, H = ny * U;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { c.fillStyle = (x + y) % 2 ? col.a : col.b; c.fillRect(x * U, y * U, U + 1, U + 1); }
  const thin = col.edge + '30';
  if (map.floor === 'tile') { for (let x = 0; x <= nx; x++) line(c, [[x * U, 0], [x * U, H]], 1.5, thin); for (let y = 0; y <= ny; y++) line(c, [[0, y * U], [W, y * U]], 1.5, thin); }
  else if (map.floor === 'brick') for (let j = 0; j < ny * 2; j++) { line(c, [[0, j * 24], [W, j * 24]], 1.3, thin); for (let x = j % 2 ? 24 : 0; x < W; x += 48) line(c, [[x, j * 24], [x, j * 24 + 24]], 1.3, thin); }
  else for (let i = 0; i < 60; i++) {                  // 잔디와 얼룩
    const x = hash(i, 1) * W, y = hash(i, 2) * H;
    if (map.floor === 'grass' && i % 3) line(c, [[x - 3, y], [x, y - 4], [x + 2, y]], 1.6, col.edge + '66'); else el(c, x, y, 3, 2, col.edge + '33');
  }
  for (const [x, y, w, h] of map.water) { c.save(); c.translate(x * U, y * U); 
    if (w > h && (map.area === 'rail' || map.area === 'road')) { c.transform(0, 1, 1, 0, 0, 0); AREAS[map.area](c, h * U, w * U, map); }   // 선로와 차도는 눕혀 그림
    else AREAS[map.area](c, w * U, h * U, map);
    c.restore();
  }
  for (const [x, y, w = 1, h = 1] of map.rocks) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) drawProp(c, map.prop, (x + i + 0.5) * U, (y + j + 0.5) * U, 1.05);
  for (const [x, y] of map.starts) drawGate(c, (x + 0.5) * U, (y + 0.5) * U);
  for (const [x, y] of map.goals) drawHome(c, (x + 0.5) * U, (y + 0.5) * U);
}
function drawOffice(c, x, y, w, h, t = 0) {            // 불 켜진 회사 건물 (x, y는 바닥 중앙)
  box(c, x - w / 2, y - h, w, h, w * 0.06, '#3f5a86'); box(c, x + w * 0.22, y - h, w * 0.28, h, w * 0.06, '#2c4168'); box(c, x - w * 0.56, y - h - w * 0.06, w * 1.12, w * 0.12, w * 0.03, '#6c8abb');
  const rows = Math.max(2, Math.floor(h / w * 3.4) - 1), gap = (h * 0.74) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) box(c, x - w * 0.38 + i * w * 0.28, y - h + w * 0.14 + j * gap, w * 0.19, gap * 0.6, 1, hash(i + 5, j + Math.floor(t / 3)) > 0.3 ? '#ffe28a' : '#1f2f4f');
  box(c, x - w * 0.14, y - h * 0.2, w * 0.28, h * 0.2, w * 0.02, '#1f2f4f');
}
function drawGate(c, x, y) {                           // 출발: 회사
  c.save(); c.translate(x, y); box(c, -23, -23, 46, 46, 10, '#b9cbe0'); el(c, 0, 18, 19, 4, 'rgba(30,30,60,.3)'); drawOffice(c, 0, 19, 30, 36); c.restore();
}
function drawHome(c, x, y) {                           // 골인: 개발자의 집
  c.save(); c.translate(x, y); box(c, -23, -23, 46, 46, 10, '#ffe2a8'); el(c, 0, 17, 19, 5, 'rgba(80,30,20,.25)');
  box(c, -14, -5, 28, 23, 3, '#fff6e2'); box(c, 4, -5, 10, 23, 3, '#eed5b0'); box(c, 7, -19, 6, 10, 1, '#8a3b3b'); fillPath(c, 'M-20-3L0-20L20-3Q0-8-20-3Z', '#e2533f');
  fillPath(c, 'M-5 18V8Q0 1 5 8V18Z', '#7a3a2c'); c.restore();
}

// ── 게임 화면 ──────────────────────────────────────────
const px = v => (v + 0.5) * U;
function drawGame(c, g, ui) {
  const t = g.time, flip = ui.flip;
  let sel = ui.selected >= 0 && g.towers[ui.selected], h = ui.hover, paths = ui.paths;
  if (flip) { g = flipGame(g); sel = flipAt(sel); h = flipAt(h); paths = paths.map(p => p.map(swap)); }
  for (const p of paths) {                          // 현재 최단 경로
    const pts = p.map(([x, y]) => [px(x), px(y)]);
    line(c, pts, 11, 'rgba(60,25,60,.3)');
    c.setLineDash([2, 16]); c.lineDashOffset = -ui.clock * 26; line(c, pts, 6, 'rgba(255,255,255,.85)'); c.setLineDash([]);
  }
  if (ui.showAir) for (const [x, y] of g.map.starts) { // 다음 웨이브에 공중 개발자가 있으면 비행 경로 표시
    const q = g.map.goals.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a);
    c.setLineDash([14, 12]); c.lineDashOffset = -ui.clock * 26; line(c, [[px(x), px(y)], [px(q[0]), px(q[1])]], 3, 'rgba(70,90,200,.6)'); c.setLineDash([]);
  }
  const range = (x, y, r, f) => { if (!r) return; c.beginPath(); c.arc(px(x), px(y), r * U, 0, TAU); c.fillStyle = f; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); };
  if (sel) range(sel.x, sel.y, towerStats(sel.type, sel.level).range, 'rgba(255,255,255,.16)');

  for (const f of g.fx) if (f.type === 'ring') {
    const k = f.t / f.life; c.globalAlpha = 1 - k; c.beginPath(); c.arc(px(f.x), px(f.y), f.r * U * (0.3 + 0.7 * k), 0, TAU);
    c.fillStyle = f.frost ? 'rgba(255,250,235,.4)' : 'rgba(255,200,70,.3)'; c.fill(); c.lineWidth = 5; c.strokeStyle = f.frost ? '#ff8a75' : '#ffe07a'; c.stroke(); c.globalAlpha = 1;
  }
  for (const w of g.towers) if (w) drawTower(c, w.type, px(w.x), px(w.y), w.level, w.angle, w.flash, t);
  if (sel) { c.lineWidth = 3; c.strokeStyle = '#fff'; c.beginPath(); c.roundRect(sel.x * U + 1, sel.y * U + 1, U - 2, U - 2, 9); c.stroke(); }

  const order = g.monsters.slice().sort((a, b) => a.air - b.air || a.y - b.y);
  for (const m of order) {
    const K = MONSTERS[m.kind], x = px(m.x), lift = m.air ? 16 + Math.sin(t * 3 + m.seed) * 3 : 0, y = px(m.y) - lift;
    el(c, x, px(m.y) + 13 * K.size, 13 * K.size, 4.5 * K.size, 'rgba(30,10,30,.25)');
    drawMonster(c, m.kind, x, y, t + m.seed, m.dir);
    if (m.slowT > 0) { c.save(); c.translate(x - 9 * K.size, y - 2); c.rotate(-0.15); box(c, -7, -7, 14, 14, 1, '#ffe07a'); line(c, [[-4, -3], [4, -3]], 1.6, '#e2333f'); line(c, [[-4, 1], [2, 1]], 1.6, '#e2333f'); c.restore(); }   // 수정 요청 쪽지
    if (m.hurt > 0) { c.globalAlpha = 0.5; el(c, x, y, 14 * K.size, 12 * K.size, '#fff'); c.globalAlpha = 1; }
    if (m.hp < m.max) { const w = 30 * K.size, top = y - 25 * K.size; box(c, x - w / 2 - 1.5, top - 1.5, w + 3, 7, 3, '#2b1420'); box(c, x - w / 2, top, Math.max(2, w * m.hp / m.max), 4, 2, m.hp / m.max > 0.4 ? '#8be36b' : '#ff6a4d'); }
  }
  for (const s of g.shells) { const x = px(s.x), y = px(s.y) - 10; box(c, x - 7, y - 7, 14, 14, 2, '#22365e'); box(c, x - 6, y - 6, 12, 12, 1, '#fff'); box(c, x - 6, y - 6, 12, 4, 1, '#e2333f'); }   // 회의 초대장
  for (const f of g.fx) {
    const k = f.t / f.life, x = px(f.x), y = px(f.y); c.globalAlpha = 1 - k;
    if (f.type === 'tracer' || f.type === 'beam') {
      const x2 = px(f.x2), y2 = px(f.y2) - (f.air ? 16 : 0), a = Math.atan2(y2 - y, x2 - x), o = f.type === 'beam' ? 30 : 22;
      line(c, [[x + Math.cos(a) * o, y + Math.sin(a) * o], [x2, y2]], f.type === 'beam' ? 5 : 2, f.type === 'beam' ? '#ff9db4' : '#fff2a8');
      if (f.type === 'tracer') { box(c, x2 - 8, y2 - 15, 16, 11, 4, '#27a3a0'); for (const i of [-4, 0, 4]) el(c, x2 + i, y2 - 9.5, 1.3, 1.3, '#fff'); }
      if (f.type === 'beam') line(c, [[x + Math.cos(a) * o, y + Math.sin(a) * o], [x2, y2]], 2, '#fff');
    } else if (f.type === 'burst') { el(c, x, y - 16, f.r * U * (0.4 + 0.6 * k), f.r * U * (0.4 + 0.6 * k), '#ffcf70'); el(c, x, y - 16, f.r * U * 0.5 * (1 - k), f.r * U * 0.5 * (1 - k), '#fff'); }
    else if (f.type === 'build') { c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.roundRect(x - 24 - k * 8, y - 24 - k * 8, 48 + k * 16, 48 + k * 16, 10); c.stroke(); }
    else if (f.type === 'pop' || f.type === 'leak') {
      if (f.type === 'pop') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; el(c, x + Math.cos(a) * 26 * k, y + Math.sin(a) * 26 * k - (f.air ? 16 : 0), 5 * (1 - k), 5 * (1 - k), '#fff3dd'); }
      c.font = '20px Jua, "Malgun Gothic", sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#3a1020';
      const s = f.type === 'pop' ? '+' + f.gold + '만' : '퇴근! -' + f.n + '명', tx = Math.min((flip ? ROWS : COLS) * U - 58, Math.max(58, x)), ty = Math.max(22, y - 18 - 22 * k);
      c.strokeText(s, tx, ty); c.fillStyle = f.type === 'pop' ? '#ffd75e' : '#ff8a75'; c.fillText(s, tx, ty);
    }
    c.globalAlpha = 1;
  }
  for (const i of ui.marks) {                          // 튜토리얼: 배치할 칸
    const [a, b] = [i % COLS, Math.floor(i / COLS)], x = px(flip ? b : a), y = px(flip ? a : b), p = Math.sin(ui.clock * 5) * 3;
    c.lineWidth = 5; c.strokeStyle = '#3a1020'; c.beginPath(); c.roundRect(x - 23 - p / 2, y - 23 - p / 2, 46 + p, 46 + p, 9); c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#ffe07a'; c.stroke(); c.globalAlpha = 0.3; box(c, x - 22, y - 22, 44, 44, 8, '#ffe07a'); c.globalAlpha = 1;
    c.save(); c.translate(x, y - 30 + p); fillPath(c, 'M-13-17H13L0 3Z', '#3a1020'); fillPath(c, 'M-8-14H8L0-2Z', '#ffe07a'); c.restore();
  }
  // 배치 미리보기
  if (h && ui.tool) {
    const bad = ui.hoverWhy, x = h.x, y = h.y;
    if (!bad) range(x, y, TOWERS[ui.tool].range || 0, 'rgba(255,255,255,.16)');
    box(c, x * U + 2, y * U + 2, U - 4, U - 4, 8, bad ? 'rgba(226,40,50,.6)' : 'rgba(255,255,255,.45)');
    c.globalAlpha = bad ? 0.35 : 0.75; drawTower(c, ui.tool, px(x), px(y)); c.globalAlpha = 1;
  }
}

// ── 첫 화면 풍경 ───────────────────────────────────────
function drawScene(c, w, h, t) {
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#e2533f'); sky.addColorStop(1, '#ffb45e'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const s = h / 400, sun = w * 0.74;
  el(c, sun, h * 0.5, 100 * s, 100 * s, '#ffd98a'); el(c, sun, h * 0.5, 76 * s, 76 * s, '#fff0c2');
  for (const [a, b, r] of [[0.12, 0.16, 1], [0.5, 0.2, 0.8], [0.93, 0.17, 1.1]]) { const x = ((a * w + t * 5) % (w + 160)) - 60; for (const [i, j, k] of [[0, 0, 26], [28, 5, 20], [-26, 6, 18]]) el(c, x + i * r * s, b * h + j * s, k * 1.5 * r * s, k * 0.5 * r * s, 'rgba(255,225,185,.28)'); }
  const hill = (base, amp, f, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) c.lineTo(x, h * base + Math.sin(x / s / f + ph) * amp * s); c.lineTo(w, h); c.fill(); };
  hill(0.6, 26, 130, '#d0504c', 1); hill(0.7, 20, 95, '#a33a4d', 3.4);
  for (let i = 0; i < w / (64 * s); i++) {             // 도심 건물
    const bw = (40 + hash(i, 3) * 18) * s, bh = (50 + hash(i, 4) * 75) * s, x = i * 64 * s, y = h * 0.81 - bh; c.fillStyle = i % 2 ? '#7c2b48' : '#8c3350'; c.fillRect(x, y, bw, bh);
    for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) if (hash(i * 7 + k, j) > 0.45 && 14 * j * s < bh) { c.fillStyle = '#ffc46b'; c.fillRect(x + (7 + k * 12) * s, y + (8 + j * 14) * s, 6 * s, 7 * s); }
  }
  const road = h * 0.86; hill(0.78, 5, 160, '#5f1f3d', 0.5);
  c.fillStyle = '#f0a45a'; c.fillRect(0, road - 4 * s, w, 34 * s); c.fillStyle = '#c9713f'; c.fillRect(0, road + 26 * s, w, 7 * s); c.fillStyle = '#4a1530'; c.fillRect(0, road + 33 * s, w, h);
  const home = w - 70 * s; c.save(); c.translate(home, road - 22 * s); c.scale(2 * s, 2 * s); drawHome(c, 0, 0); c.restore();
  drawOffice(c, 78 * s, road - 2 * s, 80 * s, (w < 600 ? 84 : 112) * s, t);
  const span = w + 120 * s, walkers = ['senior', 'junior', 'runner', 'intern', 'junior', 'lead'];
  const limit = home - 40 * s;
  walkers.forEach((k, i) => { const x = ((i * span / 6 + t * 22 * s) % span) - 60 * s; if (x < limit) { el(c, x, road + 17 * s, 24 * s, 6 * s, 'rgba(90,30,30,.3)'); drawMonster(c, k, x, road - 3 * s, t + i, 1, 1.5 * s); } });
  ['frontend', 'devops', 'backend'].forEach((k, i) => { const x = ((i * span / 3 + w * 0.35 + t * 30 * s) % span) - 60 * s; drawMonster(c, k, x, h * ((w < 600 ? 0.66 : 0.5) + i * 0.055) + Math.sin(t * 2 + i) * 6 * s, t + i, 1, 1.4 * s); });
  ['gun', 'frost', 'sniper', 'flak'].slice(0, w < 600 ? 2 : 4).forEach((k, i) => { c.save(); c.translate(w * (w < 600 ? 0.2 + i * 0.32 : 0.4 + i * 0.13), h * 0.765); c.scale(1.25 * s, 1.25 * s); drawTower(c, k, 0, 0, 1 + i, -Math.PI / 2 - 0.5 + Math.sin(t + i) * 0.3, 0, t); c.restore(); });
}
