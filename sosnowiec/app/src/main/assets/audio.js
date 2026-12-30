'use strict';
// Dzwiek liczony na zywo: silnik, syrena, klakson, strzaly i trzy stacje radiowe z wlasnymi melodiami.
const SND = {
  ctx: null, vol: 1, station: 0, stations: ['Radio wyłączone', 'Radio Zagłębie', 'Hałda FM', 'Nocny Tramwaj'],
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C();
    this.out = c.createGain(); this.out.gain.value = this.vol * .6; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = .32; this.mus.connect(this.out);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    const mk = (t, f) => { const o = c.createOscillator(); o.type = t; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0; o.connect(g); o.start(); return { o, g }; };
    this.e1 = mk('sawtooth', 60); this.e2 = mk('square', 30); this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 500; this.e1.g.connect(this.ef); this.e2.g.connect(this.ef); this.ef.connect(this.out);
    this.si = mk('triangle', 600); this.si.g.connect(this.out); this.ho = mk('sawtooth', 330); this.h2 = mk('sawtooth', 415); const hf = c.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 1600; this.ho.g.connect(hf); this.h2.g.connect(hf); hf.connect(this.out);
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 900; sf.Q.value = 1.4; this.sk = c.createGain(); this.sk.gain.value = 0; s.connect(sf); sf.connect(this.sk); this.sk.connect(this.out); s.start();
    this.next = c.currentTime + .1; this.step = 0;
  },
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v * .6; },
  engine(on, rpm, skid) {
    if (!this.ctx) return; const t = this.ctx.currentTime; this.e1.o.frequency.setTargetAtTime(38 + rpm * 120, t, .05); this.e2.o.frequency.setTargetAtTime(19 + rpm * 60, t, .05); this.ef.frequency.setTargetAtTime(260 + rpm * 1100, t, .06);
    this.e1.g.gain.setTargetAtTime(on ? .1 + rpm * .07 : 0, t, .08); this.e2.g.gain.setTargetAtTime(on ? .1 : 0, t, .08); this.sk.gain.setTargetAtTime(skid * .28, t, .04);
  },
  siren(v) { if (!this.ctx) return; const t = this.ctx.currentTime; this.si.o.frequency.setTargetAtTime(Math.floor(t * 1.7) % 2 ? 640 : 480, t, .02); this.si.g.gain.setTargetAtTime(v * .16, t, .1); },
  horn(on) { if (!this.ctx) return; const t = this.ctx.currentTime; this.ho.g.gain.setTargetAtTime(on ? .12 : 0, t, .01); this.h2.g.gain.setTargetAtTime(on ? .1 : 0, t, .01); },
  burst(f, q, len, vol, type = 'lowpass', f2 = f * .4) {
    if (!this.ctx || vol < .01) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * .5); s.stop(t + len);
  },
  beep(f, len = .12, vol = .2, type = 'triangle', at = 0, to) {
    if (!this.ctx) return; const c = this.ctx, t = Math.max(c.currentTime, at || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(at ? this.mus : this.out); o.start(t); o.stop(t + len + .02);
  },
  crash(v) { this.burst(900 + v * 60, .6, .28, clamp(v / 26, .05, .8)); this.burst(3200, 2, .12, clamp(v / 50, 0, .35), 'bandpass'); },
  shot(v = 1) { this.burst(2600, .5, .16, .55 * v, 'lowpass', 200); }, boom(v = 1) { this.burst(700, .4, 1.3, v, 'lowpass', 40); this.beep(90, .7, .5 * v, 'sine', 0, 28); },
  punch() { this.burst(420, 1, .09, .5); }, coin() { this.beep(880, .09, .18); setTimeout(() => this.beep(1320, .16, .18), 70); }, tape() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, .16, .2, 'square'), i * 85)); },
  win() { [392, 523, 659, 784, 659, 1046].forEach((f, i) => setTimeout(() => this.beep(f, .28, .22, 'sawtooth'), i * 120)); }, lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.beep(f, .35, .22, 'sawtooth'), i * 190)); },
  door() { this.burst(300, 1.5, .1, .5); }, click() { this.beep(700, .05, .1); },
  /** Sekwencer radia: planuje nuty odrobine naprzod. */
  music(on) {
    if (!this.ctx || !this.station || !on) { if (this.ctx) this.next = this.ctx.currentTime + .05; return; }
    const st = SONGS[this.station], c = this.ctx; if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .22) { st.play(this.step, this.next); this.next += 60 / st.bpm / 4; this.step++; }
  },
  drum(k, t) {
    const c = this.ctx, g = c.createGain(); g.connect(this.mus);
    if (k === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); o.start(t); o.stop(t + .24); return; }
    const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.noise; b.type = 'highpass'; b.frequency.value = k === 'h' ? 8000 : 1700; const l = k === 'h' ? .045 : .16; g.gain.setValueAtTime(k === 'h' ? .22 : .5, t); g.gain.exponentialRampToValueAtTime(.001, t + l); s.connect(b); b.connect(g); s.start(t, .1); s.stop(t + l + .01);
  },
};
const hz = n => 440 * 2 ** ((n - 69) / 12);
const SONGS = [null, {
  // pogodny taneczny rytm z klawiszem
  bpm: 126, ch: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], mel: [76, 0, 76, 74, 72, 0, 74, 0, 72, 69, 0, 69, 72, 0, 0, 0, 76, 0, 79, 76, 74, 0, 72, 0, 74, 0, 71, 0, 67, 0, 69, 71],
  play(s, t) {
    const b = Math.floor(s / 16) % 4, q = s % 16, c = this.ch[b], S = SND; if (q % 4 === 0) S.drum('k', t); if (q % 8 === 4) S.drum('s', t); if (q % 4 === 2) S.drum('h', t);
    if (q % 4 === 2) c.forEach(n => S.beep(hz(n + 12), .12, .1, 'sawtooth', t)); if (q % 4 === 0 || q % 8 === 6) S.beep(hz(c[0] - 24 + (q % 8 === 4 ? 7 : 0)), .2, .4, 'triangle', t);
    const m = this.mel[s % 32]; if (m && Math.floor(s / 64) % 4 !== 3) S.beep(hz(m), .2, .14, 'square', t); if (Math.floor(s / 64) % 4 === 3 && q % 2 === 0) S.beep(hz(c[(q / 2) % 3] + 24), .12, .11, 'square', t);
  },
}, {
  // ciezkie techno z haldy
  bpm: 138, bass: [33, 33, 45, 33, 36, 33, 45, 40],
  play(s, t) {
    const S = SND, q = s % 16, bar = Math.floor(s / 16); if (q % 4 === 0) S.drum('k', t); if (q % 4 === 2) S.drum('h', t); if (bar % 4 > 1 && q % 2) S.drum('h', t); if (q % 8 === 4) S.drum('s', t);
    if (q % 4) S.beep(hz(this.bass[(s + bar) % 8] + (bar % 8 > 5 ? 3 : 0)), .11, .34, 'sawtooth', t); if (bar % 8 > 3 && q % 3 === 0) S.beep(hz([69, 72, 76, 81, 79][(s >> 1) % 5]), .1, .09, 'square', t);
  },
}, {
  // spokojny wieczorny syntezator
  bpm: 92, ch: [[52, 55, 59, 62], [48, 52, 55, 59], [45, 48, 52, 55], [50, 54, 57, 60]], mel: [71, 0, 0, 74, 0, 0, 76, 0, 74, 0, 71, 0, 0, 0, 69, 0],
  play(s, t) {
    const S = SND, q = s % 16, bar = Math.floor(s / 16), c = this.ch[bar % 4]; if (q === 0 || q === 10) S.drum('k', t); if (q === 4 || q === 12) S.drum('s', t); if (q % 2 === 0) S.drum('h', t);
    if (q === 0) c.forEach(n => S.beep(hz(n + 12), 2.3, .07, 'triangle', t)); if (q % 2 === 0) S.beep(hz(c[(q / 2) % 4] + 24), .22, .06, 'sine', t); if (q % 8 === 0 || q === 6) S.beep(hz(c[0] - 12), .4, .36, 'triangle', t);
    const m = this.mel[q]; if (m && bar % 4 !== 3) S.beep(hz(m + (bar % 8 > 3 ? -3 : 0)), .45, .11, 'sawtooth', t);
  },
}];
