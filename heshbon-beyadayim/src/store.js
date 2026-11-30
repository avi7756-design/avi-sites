// שמירה מקומית בלבד (localStorage). אין שרת ואין איסוף מידע.
const KEY = 'heshbon-beyadayim-v1';

const fresh = () => ({
  profile: null, // { nick, avatar }
  progress: {}, // id -> { stars, done, correct, wrong, timeMs, plays, last }
  stickers: [],
  treasureOpened: 0,
  totalMs: 0,
  settings: { sound: true, speech: true, autoRead: true, motion: true, sessionMin: 25, unlockAll: false }
});

let data = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const d = JSON.parse(raw);
    const f = fresh();
    return { ...f, ...d, settings: { ...f.settings, ...(d.settings || {}) } };
  } catch (_) { return fresh(); }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { /* אחסון מלא/חסום – ממשיכים */ }
}

export const store = {
  get: () => data,
  reset() { const s = data.settings; data = fresh(); data.settings = s; save(); },
  lesson(id) {
    if (!data.progress[id]) data.progress[id] = { stars: 0, done: false, correct: 0, wrong: 0, timeMs: 0, plays: 0, last: 0 };
    return data.progress[id];
  },
  record(id, ok) { const l = store.lesson(id); ok ? l.correct++ : l.wrong++; save(); },
  addTime(id, ms) { if (id) store.lesson(id).timeMs += ms; data.totalMs += ms; save(); },
  totalStars() { return Object.values(data.progress).reduce((s, l) => s + (l.stars || 0), 0); },
  isUnlocked(id) { return data.settings.unlockAll || id === 1 || !!(data.progress[id - 1] && data.progress[id - 1].done); }
};
