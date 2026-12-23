// audio.js - all sound is generated with WebAudio: engine, jingles and a synth music loop.
let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  // Engine: two detuned saws through a lowpass, pitch follows speed.
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 900;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
  engineOsc.start();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

export function updateEngineSound(speedRatio, racing) {
  if (!ctx || !engineOsc) return;
  const target = racing ? 55 + speedRatio * 190 : 0;
  engineOsc.frequency.setTargetAtTime(Math.max(40, target), ctx.currentTime, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.045 + speedRatio * 0.05 : 0, ctx.currentTime, 0.1);
}

function tone(freq, dur, type = 'square', vol = 0.16, when = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function playCountdownBeep(final) {
  if (final) { tone(880, 0.55, 'square', 0.22); tone(1320, 0.55, 'triangle', 0.16); }
  else tone(440, 0.22, 'square', 0.18);
}
export function playItemPickup() { tone(660, 0.09, 'square', 0.14); tone(880, 0.09, 'square', 0.14, 0.08); tone(1320, 0.16, 'square', 0.14, 0.16); }
export function playTurbo() { tone(300, 0.45, 'sawtooth', 0.14, 0, 1100); }
export function playShield() { tone(520, 0.3, 'sine', 0.2, 0, 980); }
export function playSparkShot() { tone(1400, 0.28, 'sawtooth', 0.12, 0, 300); }
export function playSpinOut() { tone(700, 0.5, 'square', 0.15, 0, 160); }
export function playBump() { tone(120, 0.14, 'triangle', 0.25, 0, 60); }
export function playLapJingle(finalLap) {
  const base = finalLap ? [784, 988, 1175, 1568] : [659, 784, 988];
  base.forEach((f, i) => tone(f, 0.22, 'square', 0.15, i * 0.11));
}
export function playFinishFanfare(won) {
  const notes = won ? [523, 659, 784, 1047, 784, 1047, 1319] : [392, 523, 659, 784];
  notes.forEach((f, i) => { tone(f, 0.34, 'square', 0.16, i * 0.16); tone(f / 2, 0.34, 'triangle', 0.14, i * 0.16); });
}

// Cheerful nordic-pop loop: bass pulse plus a pentatonic arp, scheduled a step at a time.
const BASS = [110, 110, 131, 98, 110, 110, 147, 131];
const ARP = [440, 523, 659, 784, 659, 523, 587, 659, 440, 523, 659, 880, 784, 659, 587, 523];
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const step = musicStep % 16;
    if (step % 2 === 0) tone(BASS[(step / 2) % BASS.length], 0.24, 'triangle', 0.13);
    tone(ARP[step], 0.16, 'square', 0.045);
    musicStep++;
  }, 205);
}
export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
