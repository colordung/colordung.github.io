// 게임 데이터: 밸런스를 바꾸고 싶다면 이 파일만 수정하면 됩니다.
'use strict';

const COLS = 18, ROWS = 11;

// lives는 화면의 "인력", gold는 "예산(만 원)", 웨이브는 "N차 퇴근"입니다.
// ── 공통 규칙 ─────────────────────────────────────────
const RULES = {
  lives: 20,
  baseSpeed: 1.5,        // 속도 1인 개발자의 초당 이동 칸 수
  baseHp: 24,            // 체력 1인 개발자의 1웨이브 체력
  hpPerDiff: 0.18,       // 난이도 1단계마다 체력 증가율
  hpPerWave: 1.23,       // 웨이브마다 체력 배율
  startGold: 340,
  startGoldPerDiff: 25,
  prepTime: 15,          // 웨이브 사이 준비 시간(초)
  refund: 0.7,           // 판매 환급률 (이번 준비 시간에 쓴 돈은 전액 환급)
  maxLevel: 5,
  waves: d => Math.round(8 + (d - 1) * 12 / 9),   // 난이도 1: 8웨이브 → 난이도 10: 20웨이브
  waveGold: w => 85 + 15 * w,                     // 웨이브 전체 처치 보상
  clearGold: w => 15 + 3 * w,                     // 웨이브 완료 보너스
};

// ── 난이도 이름: [전체 이름, 스테이지 버튼용 짧은 이름(4자 이내)] ──────
const LEVELS = [
  ['칼퇴 데이', '칼퇴'], ['눈치 퇴근', '눈치'], ['가벼운 잔업', '잔업'], ['저녁 야근', '야근'], ['막차 야근', '막차'],
  ['택시 야근', '택시'], ['밤샘 철야', '철야'], ['주말 출근', '주말'], ['크런치 모드', '크런치'], ['출시 전날', '출시'],
];

// ── 개발자: 체력(hp)이 높을수록 속도(speed)가 느림 ──────────
const MONSTERS = {
  junior: { name: '신입 개발자', hp: 1,   speed: 1,    air: false, leak: 1, gap: 0.8,  size: 1 },
  runner: { name: '칼퇴 개발자', hp: 0.5, speed: 1.8,  air: false, leak: 1, gap: 0.5,  size: 0.95 },
  intern: { name: '인턴', hp: 0.3, speed: 1.35, air: false, leak: 1, gap: 0.32, size: 0.75 },
  senior: { name: '시니어 개발자', hp: 2.8, speed: 0.6,  air: false, leak: 2, gap: 1.7,  size: 1.15 },
  lead: { name: '개발팀장', hp: 13,  speed: 0.45, air: false, leak: 8, gap: 4,    size: 1.6, boss: true },
  frontend: { name: '프런트엔드 개발자', hp: 0.4, speed: 1.5,  air: true,  leak: 1, gap: 0.5,  size: 0.9 },
  backend: { name: '백엔드 개발자', hp: 0.8, speed: 1.05, air: true,  leak: 1, gap: 0.8,  size: 0.95 },
  devops: { name: '데브옵스 개발자', hp: 2.4, speed: 0.6,  air: true,  leak: 2, gap: 1.7,  size: 1.25 },
  cto: { name: 'CTO', hp: 9,   speed: 0.5,  air: true,  leak: 8, gap: 4,    size: 1.6, boss: true },
};

// leak: 퇴근에 성공했을 때 빠지는 인력 (팀장이 나가면 팀원도 따라 나갑니다)
// ── 건물 ───────────────────────────────────────────────
// hits: 공격 대상(g 지상, a 공중) / rate: 초당 공격 횟수 / range, splash: 칸
const TOWERS = {
  wall:   { name: '서류 더미',          cost: 8,   desc: '산더미처럼 쌓인 서류로 길을 막아 걸어서 퇴근하는 개발자를 돌아가게 합니다. 공격은 못 하지만, 그 자리에 업무를 바로 배치할 수 있습니다.' },
  gun:    { name: '메신저 알림',   cost: 50,  dmg: 6,   rate: 5,    range: 2.6, hits: 'ga', aim: true, desc: '"잠깐 시간 되세요?" 한 건의 피해는 낮지만 쉴 새 없이 울립니다. 빠르고 체력이 낮은 개발자에게 강합니다.' },
  sniper: { name: '긴급 장애 호출',   cost: 120, dmg: 115, rate: 0.6,  range: 4.8, hits: 'ga', aim: true, desc: '"서버가 죽었어요!" 자주 울리지는 않지만 한 통이 치명적이고 사거리가 깁니다. 체력이 높은 개발자에게 강합니다.' },
  pulse:  { name: '전체 회의', cost: 90,  dmg: 24,  rate: 1,    range: 1.6, hits: 'g',  desc: '"잠깐 모여 볼까요?" 가까이 지나가는 지상 개발자 모두에게 범위 피해를 줍니다.' },
  flak:   { name: '화상회의 소집',      cost: 80,  dmg: 34,  rate: 1.2,  range: 3.4, hits: 'a',  splash: 1.1, aim: true, desc: '"카메라 켜 주세요." 공중 개발자만 노리며, 초대장이 터지면서 주변까지 범위 피해를 줍니다.' },
  frost:  { name: '기획안 수정',   cost: 70,  dmg: 5,   rate: 1,    range: 1.9, hits: 'ga', slow: 0.3, desc: '"이것만 고쳐 주세요." 피해는 적지만 주변의 모든 개발자에게 수정 요청을 붙여 느리게 만듭니다.' },
};
const URGENCY = ['천천히 해도 돼요', '이번 주까지', '내일까지', '오늘 안에', '지금 당장'];   // 레벨 1~5의 이름
const SHORT = { wall: '서류', gun: '메신저', sniper: '장애', pulse: '회의', flak: '화상', frost: '기획안' };   // 세로 화면 버튼용
const UPGRADE_COST = [0.8, 1.3, 2.1, 3.4];   // 레벨 1→2, 2→3 … 건설비 대비 배율
const UPGRADE_DMG = 1.7, UPGRADE_RANGE = 0.06, UPGRADE_SLOW = 0.06;

const AIM = { first: '선두 우선', strong: '체력 우선', near: '근접 우선' };

// ── 지도: 좌표는 [x, y], 장애물은 [x, y, 너비, 높이] ──────────
// rocks: 한 칸짜리 장애물(그림은 prop) / water: 여러 칸짜리 장애물(그림은 area) / floor: 바닥 무늬
// hp: 지형 유불리를 보정하는 개발자 체력 배율 / gold: 추가 시작 예산
const MAPS = [
  { name: '야근 사무실', prop: 'desk', area: 'pond', floor: 'tile', hp: 1, starts: [[0,5]], goals: [[17,5]],
    rocks: [[3,1],[14,1],[7,3],[10,7],[3,9],[14,9]], water: [],
    color: { a: '#a9bccb', b: '#a1b5c5', edge: '#4f6479', water: '#5bb8d4' } },
  { name: '편의점 거리', prop: 'store', area: 'pond', floor: 'brick', hp: 1, starts: [[0,1]], goals: [[17,9]],
    rocks: [[5,2],[9,1],[12,4],[4,6],[8,8],[13,8],[2,9]], water: [],
    color: { a: '#e8cda9', b: '#e1c49d', edge: '#9a6a44', water: '#5bb8d4' } },
  { name: '회사 앞 공원', prop: 'tree', area: 'pond', floor: 'grass', hp: 0.9, starts: [[0,5]], goals: [[17,5]],
    rocks: [[3,2],[14,8],[4,9],[13,1]], water: [[6,3,6,5]],
    color: { a: '#a9cf62', b: '#9fc659', edge: '#5f8f3a', water: '#3f9fd0' } },
  { name: '지하철 승강장', prop: 'vending', area: 'rail', floor: 'tile', hp: 1, starts: [[0,2]], goals: [[17,8]],
    rocks: [[2,3],[5,7],[12,2],[15,6],[1,8],[16,1]], water: [[8,0,1,5],[10,6,1,5]],
    color: { a: '#d5dde3', b: '#cbd5dc', edge: '#6f8496', water: '#5bb8d4' } },
  { name: '꽉 막힌 도로', prop: 'cone', area: 'road', floor: 'brick', hp: 1, starts: [[0,1]], goals: [[17,9]],
    rocks: [[8,2],[9,8],[2,8],[15,2]], water: [[5,0,1,7],[12,4,1,7]],
    color: { a: '#bdb8c6', b: '#b5b0bf', edge: '#6d6680', water: '#5bb8d4' } },
  { name: '회식 골목', prop: 'tent', area: 'pond', floor: 'brick', hp: 1, starts: [[0,2]], goals: [[17,8]],
    rocks: [[3,0],[3,4],[5,7],[6,2],[8,5],[9,9],[10,1],[12,6],[13,3],[15,1],[15,10],[2,8]], water: [],
    color: { a: '#8c6078', b: '#845971', edge: '#4a2a40', water: '#5bb8d4' } },
  { name: '지하철 개찰구', prop: 'gate', area: 'pond', floor: 'tile', hp: 0.9, starts: [[0,5]], goals: [[17,5]],
    rocks: [[5,0,1,3],[5,4,1,3],[5,8,1,3],[12,0,1,2],[12,3,1,5],[12,9,1,2]], water: [],
    color: { a: '#c3d6cb', b: '#b9cec2', edge: '#5f8374', water: '#5bb8d4' } },
  { name: '한강 다리', prop: 'lamp', area: 'river', floor: 'plain', hp: 1, starts: [[0,1],[0,9]], goals: [[17,5]],
    rocks: [[4,5],[13,3],[13,7]], water: [[7,0,4,2],[7,9,4,2]],
    color: { a: '#c2b9ae', b: '#b9b0a5', edge: '#7a6f66', water: '#2f9cc4' } },
  { name: '버스 환승센터', prop: 'stop', area: 'bus', floor: 'tile', hp: 0.58, gold: 60, starts: [[0,5]], goals: [[17,1],[17,9]],
    rocks: [[4,2],[4,8],[12,2],[12,8]], water: [[7,4,3,3],[14,5,4,1]],
    color: { a: '#dcd2ad', b: '#d4c9a2', edge: '#94875a', water: '#5bb8d4' } },
  { name: '아파트 단지', prop: 'apt', area: 'play', floor: 'grass', hp: 0.6, gold: 150, starts: [[0,1],[0,9]], goals: [[17,1],[17,9]],
    rocks: [[4,5],[13,5],[8,1],[9,9]], water: [[7,4,4,3]],
    color: { a: '#7fa58a', b: '#779d82', edge: '#3f6650', water: '#5bb8d4' } },
];
