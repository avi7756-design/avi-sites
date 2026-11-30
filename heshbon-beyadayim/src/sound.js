// צלילים קצרים שנוצרים בקוד (בלי קבצים, בלי רשת)
let ctx = null;
let enabled = true;
export function setSound(on) { enabled = on; }

const tones = {
  tick: [[660, 0.05]],
  hop: [[520, 0.06], [700, 0.06]],
  coin: [[990, 0.05], [1320, 0.08]],
  good: [[523, 0.09], [659, 0.09], [784, 0.14]],
  soft: [[392, 0.12], [440, 0.14]],
  star: [[784, 0.1], [988, 0.1], [1175, 0.1], [1568, 0.25]]
};

export function sfx(name) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    let t = ctx.currentTime;
    for (const [f, d] of tones[name] || tones.tick) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + d + 0.02);
      t += d * 0.9;
    }
  } catch (_) { /* אין שמע – ממשיכים בשקט */ }
}
