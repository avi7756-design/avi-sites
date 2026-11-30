// הקראה קולית בעברית (Web Speech API). אם אין קול עברי – ממשיכים בלי קול.
let voice = null;
let enabled = true;
export function setSpeech(on) { enabled = on; if (!on) stop(); }

function findVoice() {
  try {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    voice = vs.find((v) => /^he|^iw/i.test(v.lang)) || null;
  } catch (_) { voice = null; }
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  findVoice();
  speechSynthesis.onvoiceschanged = findVoice;
}

export function hasHebrewVoice() { findVoice(); return !!voice; }

export function speak(text) {
  if (!enabled || !window.speechSynthesis || !text) return;
  try {
    speechSynthesis.cancel();
    const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').replace(/×/g, ' כפול ').replace(/÷/g, ' לחלק ל ').replace(/−/g, ' פחות ').replace(/₪/g, ' שקלים');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'he-IL';
    if (voice) u.voice = voice;
    u.rate = 0.92;
    speechSynthesis.speak(u);
  } catch (_) { /* ממשיכים בלי קול */ }
}
export function stop() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (_) {} }
