// 배경음악: 음원 파일 없이 악보(아래 TRACKS)를 Web Audio로 연주합니다.
'use strict';

const Music = (() => {
  // 악보: 한 마디는 16칸, 숫자는 MIDI 음높이(60 = 가운데 도), 점은 쉼
  const TRACKS = {
    calm: {                                                // 첫 화면: 나른한 퇴근길
      bpm: 92, lead: 'triangle', leadVol: 0.13, cut: 2600,
      chords: [[53,57,60,64], [52,55,59,62], [50,53,57,60], [48,52,55,59], [53,57,60,64], [52,55,59,62], [50,53,57,60], [55,59,62,65]],
      melody: [
        '76 . . 74 . . 72 . 69 . . . 72 . . .', '71 . . 74 . . 79 . . . 76 . . . . .',
        '74 . . 72 . . 69 . 65 . . . 69 . . .', '67 . . . 71 . . . 72 . . . . . . .',
        '76 . . 77 . . 79 . 76 . . . 72 . . .', '74 . . 71 . . 67 . . . 71 . . . . .',
        '69 . . 72 . . 74 . 77 . . . 76 . . .', '74 . . . 71 . . . 67 . . . . . . .'],
      bass: 'x . . . . . x . . . x . . . . .', kick: 'x . . . . . . . . . x . . . . .', snare: '. . . . x . . . . . . . x . . .', hat: 'x . x . x . x . x . x . x . x .',
    },
    work: {                                                // 게임: 바쁜 사무실
      bpm: 122, lead: 'square', leadVol: 0.05, cut: 2200,
      chords: [[57,60,64], [53,57,60], [55,60,64], [55,59,62], [50,57,62], [57,60,64], [53,57,60], [52,56,59]],
      melody: [
        '69 . 72 . 76 . . 74 . 72 . 74 . 76 . .', '77 . . 76 . 72 . . 69 . . . 72 . . .',
        '76 . 79 . 76 . . 74 . 72 . 74 . 76 . .', '74 . . 71 . 67 . . 71 . 74 . . . . .',
        '77 . 76 . 74 . . 69 . 74 . 77 . 81 . .', '76 . . 74 . 72 . . 69 . . . . . . .',
        '77 . 76 . 77 . . 79 . 77 . 76 . 72 . .', '71 . . 68 . 71 . . 76 . . . 74 . 71 .'],
      bass: 'x . . x . . x . x . . x . . x .', kick: 'x . . . x . . . x . . . x . . .', snare: '. . . . x . . . . . . . x . . x', hat: '. . x . . . x . . . x . . . x .',
    },
    boss: {                                                // 팀장·CTO 퇴근: 비상
      bpm: 140, lead: 'sawtooth', leadVol: 0.045, cut: 1900,
      chords: [[57,60,64], [57,60,64], [53,57,60], [52,56,59]],
      melody: [
        '69 . 69 . 72 . 69 . 75 . 74 . 72 . 69 .', '69 . 69 . 72 . 76 . 75 . 74 . 72 . 71 .',
        '65 . 65 . 69 . 72 . 77 . 76 . 72 . 69 .', '64 . 68 . 71 . 76 . 80 . 76 . 74 . 71 .'],
      bass: 'x . x x x . x x x . x x x . x x', kick: 'x . . . x . . . x . . . x . x .', snare: '. . . . x . . . . . . . x . x .', hat: 'x . x . x . x . x . x . x . x x',
    },
  };
  for (const T of Object.values(TRACKS)) {
    T.melody = T.melody.map(s => s.split(' ').map(n => +n || 0));
    for (const k of ['bass', 'kick', 'snare', 'hat']) T[k] = T[k].split(' ').map(c => c === 'x');
  }

  const hz = n => 440 * 2 ** ((n - 69) / 12);
  let noiseBuf = null;
  function env(ac, dest, at, len, vol, attack = 0.005) {
    const v = ac.createGain(); v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol, at + attack); v.gain.exponentialRampToValueAtTime(0.0001, at + len); v.connect(dest); return v;
  }
  function note(ac, dest, type, f, at, len, vol, cut, attack, to = f) {
    const o = ac.createOscillator(), l = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len);
    l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(env(ac, dest, at, len, vol, attack)); o.start(at); o.stop(at + len + 0.02);
  }
  function hiss(ac, dest, at, len, vol, cut) {
    if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), h = ac.createBiquadFilter(); s.buffer = noiseBuf; h.type = 'highpass'; h.frequency.value = cut; s.connect(h); h.connect(env(ac, dest, at, len, vol)); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.02);
  }

  // 16분음표 한 칸을 연주. full이 아니면 드럼과 주선율을 빼고 잔잔하게
  const stepLen = name => 60 / TRACKS[name].bpm / 4;
  function playStep(ac, dest, name, step, at, full) {
    const T = TRACKS[name], bar = Math.floor(step / 16) % T.chords.length, i = step % 16, len = stepLen(name), chord = T.chords[bar], m = T.melody[bar][i];
    if (i === 0) for (const n of chord) note(ac, dest, 'triangle', hz(n), at, len * 15, 0.045, 1200, 0.08);
    if (name !== 'calm' && i % 2 === 0) note(ac, dest, 'triangle', hz(chord[(i / 2) % chord.length] + 12), at, len * 1.8, 0.04, 2400);
    if (T.bass[i] && (full || i % 8 === 0)) note(ac, dest, 'triangle', hz(chord[0] - 12 - (chord[0] > 54 ? 12 : 0)), at, len * 2.2, 0.2, 700);
    if (m && full) note(ac, dest, T.lead, hz(m), at, len * 3.2, T.leadVol, T.cut, 0.012);
    if (full) {
      if (T.kick[i]) note(ac, dest, 'sine', 130, at, 0.16, name === 'calm' ? 0.16 : 0.26, 3000, 0.003, 42);
      if (T.snare[i]) hiss(ac, dest, at, 0.12, name === 'calm' ? 0.04 : 0.09, 1400);
    }
    if (T.hat[i]) hiss(ac, dest, at, 0.04, full ? 0.035 : 0.018, 7000);
  }

  let now = 'calm', full = true, step = 0, next = 0;
  function tick() {                                        // 조금 앞서 예약해 끊김을 막음
    const bus = Sound.musicBus(); if (!bus) return;
    const ac = bus.context; if (next < ac.currentTime) next = ac.currentTime + 0.06;
    while (next < ac.currentTime + 0.3) { playStep(ac, bus, now, step, next, full); next += stepLen(now); step++; }
  }
  setInterval(tick, 80);

  return {
    tracks: Object.keys(TRACKS), playStep, stepLen,
    bars: name => TRACKS[name].chords.length,
    scene(name, isFull) { full = isFull; if (name !== now) { now = name; step = 0; } },
    get now() { return now + (full ? '' : '(잔잔하게)'); },
  };
})();
