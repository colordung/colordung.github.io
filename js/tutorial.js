// 튜토리얼(신입 교육): 지도, 퇴근 예정자, 단계별 안내
'use strict';

// 서류 더미를 놓은 뒤 퇴근길이 어느 쪽으로 돌아가는지에 맞춰 배치 위치를 정합니다.
const goesTop = g => g.paths()[0].some(([x, y]) => x === 7 && y < 5);
const at = (x, y) => y * COLS + x;

const TUTORIAL = {
  gold: 300,
  map: { name: '신입 교육장', prop: 'desk', area: 'pond', floor: 'tile', hp: 1, starts: [[0,5]], goals: [[17,5]],
    rocks: [[2,1],[15,1],[2,9],[15,9]], water: [],
    color: { a: '#b9d3c8', b: '#afcabe', edge: '#4f7a6c', water: '#5bb8d4' } },
  // [종류, 인원]
  waves: [
    [['junior', 4]],
    [['intern', 6], ['runner', 2], ['senior', 1]],
    [['frontend', 3], ['backend', 2], ['devops', 1]],
    [['junior', 4], ['runner', 3], ['backend', 3], ['lead', 1]],
  ],
  notes: {
    junior: '가장 흔한 기본형', runner: '매우 빠르지만 체력이 낮음', intern: '약하지만 한꺼번에 몰려옴', senior: '느리지만 잘 버팀. 퇴근하면 인력 -2',
    lead: '보스. 퇴근하면 인력 -8', frontend: '빠르고 체력이 낮음', backend: '속도와 체력이 보통', devops: '느리지만 잘 버팀. 퇴근하면 인력 -2', cto: '보스. 퇴근하면 인력 -8',
  },

  // say: 안내 문구 / fight: 퇴근이 시작된 뒤 문구 / dialog: 설명 창 / hint: 강조할 버튼
  // type + cells: 정해진 칸에 배치 / gold: 최소 보장 예산 / done: 다음 단계로 넘어갈 조건
  steps: [
    { dialog: { title: '신입 교육을 시작합니다', body: [
        '개발자들이 <b>회사</b>를 나와 <b>집</b>으로 퇴근하려고 합니다. 끝없는 업무로 붙잡아 두는 것이 여러분의 일입니다.',
        '한 명이 집에 도착할 때마다 <b>인력</b>이 줄고, 0명이 되면 실패합니다. 업무를 배치하려면 <b>예산</b>이 필요합니다.',
        '교육 중에는 실패하지 않으니 편하게 눌러 보세요.'] } },
    { say: '<b>서류 더미</b>를 고른 뒤 깜빡이는 세 칸에 놓아 보세요. 끌어서 한 번에 놓을 수도 있습니다.',
      hint: 'wall', type: 'wall', gold: 60, cells: () => [at(7, 4), at(7, 5), at(7, 6)] },
    { say: '점선이 서류 더미를 피해 돌아갑니다. 개발자는 항상 가장 빠른 퇴근길을 다시 찾습니다. 단, 길을 완전히 막을 수는 없습니다.', next: true },
    { say: '이제 붙잡을 업무입니다. <b>메신저 알림</b>을 골라 깜빡이는 서류 더미 위에 놓으세요. 빠르게 울려 약한 상대에게 좋습니다.',
      hint: 'gun', type: 'gun', gold: 60, cells: () => [at(7, 5)] },
    { say: '준비가 끝났습니다. <b>1차 퇴근 시작</b>을 눌러 보세요.', fight: '사거리에 들어온 개발자를 자동으로 붙잡습니다. 퇴근을 막을 때마다 예산이 들어옵니다.', hint: 'next', wave: 1 },
    { dialog: { title: '걸어서 퇴근하는 개발자', body: ['체력이 높으면 느리고, 빠르면 체력이 낮습니다. 다음 퇴근 예정자는 시작 전에 미리 볼 수 있습니다.'], roster: ['junior', 'runner', 'intern', 'senior', 'lead'] } },
    { say: '몰려오는 인턴에게는 <b>전체 회의</b>가 좋습니다. 가까이 지나가는 지상 개발자 모두에게 피해를 줍니다. 길 바로 옆에 놓으세요.',
      hint: 'pulse', type: 'pulse', gold: 100, cells: g => [at(7, goesTop(g) ? 4 : 6)] },
    { say: '<b>기획안 수정</b>은 피해가 적은 대신 주변 개발자를 느리게 만듭니다. 다른 업무 옆에 두면 효과가 큽니다.',
      hint: 'frost', type: 'frost', gold: 80, cells: () => [at(6, 5)] },
    { say: '배치한 업무는 <b>독촉</b>해서 강화합니다. 깜빡이는 메신저 알림을 누른 뒤 독촉 버튼을 누르세요.',
      hint: 'up', up: true, gold: 60, cells: () => [at(7, 5)], done: (g, cells) => g.towers[cells[0]].level > 1 },
    { say: '마감이 "이번 주까지"로 급해졌습니다. <b>2차 퇴근 시작</b>을 눌러 효과를 확인하세요.', fight: '노란 쪽지가 붙은 개발자는 느려진 상태입니다. 체력 막대도 살펴보세요.', hint: 'next', wave: 2 },
    { dialog: { title: '하늘로 퇴근하는 개발자', body: ['공중 개발자는 서류 더미를 무시하고 집까지 직선으로 날아갑니다. 전체 회의도 통하지 않습니다.'], roster: ['frontend', 'backend', 'devops', 'cto'] } },
    { say: '공중 개발자만 노리는 <b>화상회의 소집</b>을 놓으세요. 파란 점선이 비행 경로이고, 초대장이 터지면 주변까지 피해를 줍니다.',
      hint: 'flak', type: 'flak', gold: 90, cells: g => [at(9, goesTop(g) ? 6 : 4)] },
    { say: '<b>긴급 장애 호출</b>은 느리지만 한 통이 치명적이고 사거리가 깁니다. 지상과 공중을 모두 노립니다.',
      hint: 'sniper', type: 'sniper', gold: 130, cells: g => [at(10, goesTop(g) ? 7 : 3)] },
    { say: '<b>3차 퇴근 시작</b>을 눌러 공중 퇴근을 막아 보세요.', fight: '급하면 배속 버튼으로 빨리 감고, 생각할 시간이 필요하면 일시정지하세요. 멈춘 동안에도 배치할 수 있습니다.', hint: 'next', wave: 3 },
    { say: '잘못 놓은 업무는 되돌릴 수 있습니다. 깜빡이는 서류 더미를 누르고 <b>업무 취소</b>를 눌러 보세요.',
      hint: 'sell', sell: true, cells: g => [at(7, goesTop(g) ? 6 : 4)], done: (g, cells) => !g.towers[cells[0]] },
    { say: '방금 배치한 업무는 예산을 전액, 이전 퇴근 때부터 있던 업무는 70%를 돌려받습니다.', next: true },
    { say: '마지막은 자유 연습입니다. 예산을 드릴 테니 원하는 대로 배치하고 <b>4차 퇴근 시작</b>을 누르세요. 개발팀장이 옵니다!',
      fight: '퇴근 중에도 배치하고 독촉할 수 있습니다.', hint: 'next', wave: 4, free: true, gold: 700 },
  ],
};
