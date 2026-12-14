// 효과음: 음원 파일 없이 Web Audio로 합성합니다.
'use strict';

const Sound = (() => {
  let ac = null, out = null, music = null, noiseBuf = null;
  const vol = { muted: false, sfx: 0.8, music: 0.5, duck: 1 };
  const apply = () => {                                    // 음량 설정을 실제 출력에 반영
    if (!ac) return; const t = ac.currentTime;
    out.gain.setTargetAtTime(vol.muted ? 0 : vol.sfx * 0.6, t, 0.02); music.gain.setTargetAtTime(vol.muted ? 0 : vol.music * 2 * vol.duck, t, 0.12);
  };
  const lastAt = {};

  // 브라우저 정책상 첫 클릭이나 키 입력 이후에만 소리를 낼 수 있습니다.
  function unlock() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ac = new AC();
        const comp = ac.createDynamicsCompressor();            // 소리가 겹쳐도 찢어지지 않게
        out = ac.createGain(); music = ac.createGain(); out.gain.value = music.gain.value = 0; music.connect(comp);
        out.connect(comp); comp.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        apply();
      }
      if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
    } catch { ac = null; }
  }

  const env = (vol, at, len) => {
    const v = ac.createGain(); v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); v.connect(out); return v;
  };
  // 음: 파형, 시작 → 끝 주파수, 길이, 음량, 지연
  function tone(type, from, to, len, vol, delay = 0) {
    const at = ac.currentTime + delay, o = ac.createOscillator();
    o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    o.connect(env(vol, at, len)); o.start(at); o.stop(at + len);
  }
  // 잡음: 필터 종류, 시작 → 끝 주파수, 길이, 음량
  function noise(filter, from, to, len, vol, delay = 0) {
    const at = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = filter; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
    s.connect(f); f.connect(env(vol, at, len)); s.start(at, Math.random() * 0.5); s.stop(at + len);
  }
  const tune = (notes, gap, len, vol, type = 'triangle') => notes.forEach((n, i) => tone(type, n, n, len, vol, i * gap));

  // [최소 간격(초), 재생 함수]: 간격 안에 겹친 같은 소리는 생략
  const BANK = {
    gun:     [0.09, () => { tone('sine', 1180, 1120, 0.05, 0.09); tone('sine', 1560, 1500, 0.06, 0.07, 0.035); }],
    sniper:  [0.12, () => { for (let i = 0; i < 5; i++) tone('square', i % 2 ? 880 : 1100, i % 2 ? 870 : 1090, 0.045, 0.07, i * 0.04); noise('lowpass', 2500, 200, 0.2, 0.28); }],
    pulse:   [0.12, () => tone('sine', 190, 45, 0.28, 0.4)],
    frost:   [0.18, () => { noise('highpass', 1800, 5000, 0.09, 0.1); noise('highpass', 2600, 1500, 0.11, 0.08, 0.1); }],
    burst:   [0.09, () => { noise('lowpass', 1600, 150, 0.28, 0.35); tone('sine', 130, 45, 0.22, 0.22); }],
    pop:     [0.05, () => tone('triangle', 480 + Math.random() * 160, 1050, 0.08, 0.14)],
    leak:    [0.15, () => { tone('sawtooth', 330, 150, 0.3, 0.16); tone('sawtooth', 220, 95, 0.4, 0.16, 0.12); }],
    build:   [0.05, () => { noise('lowpass', 900, 200, 0.08, 0.3); tone('triangle', 240, 150, 0.1, 0.25); }],
    upgrade: [0.05, () => tune([523, 659, 880], 0.07, 0.16, 0.18)],
    sell:    [0.05, () => tune([988, 740], 0.07, 0.12, 0.15)],
    error:   [0.12, () => tone('square', 150, 120, 0.13, 0.09)],
    click:   [0.04, () => tone('triangle', 620, 520, 0.05, 0.12)],
    wave:    [0.2,  () => tune([392, 523], 0.13, 0.25, 0.12, 'sawtooth')],
    boss:    [0.2,  () => tune([147, 139, 110], 0.22, 0.4, 0.2, 'sawtooth')],
    win:     [1,    () => tune([523, 659, 784, 1047, 1319], 0.12, 0.35, 0.2)],
    lose:    [1,    () => tune([392, 349, 311, 233], 0.2, 0.4, 0.2)],
  };

  // 다른 탭으로 가면 멈추고, 돌아오면 이어서 재생
  document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });

  return {
    unlock,
    play(name) {
      if (vol.muted || !vol.sfx || !ac || ac.state !== 'running') return;
      const [gap, run] = BANK[name], now = ac.currentTime;
      if (now - (lastAt[name] ?? -9) < gap) return;
      lastAt[name] = now; run();
    },
    set(v) { Object.assign(vol, v); apply(); },
    // 배경음악이 나가는 통로. 소리를 낼 수 없거나 꺼져 있으면 null
    musicBus: () => ac && ac.state === 'running' && !vol.muted && vol.music > 0 ? music : null,
    names: Object.keys(BANK),
  };
})();
