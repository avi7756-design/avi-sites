// מחוללי תרגילים ומשחקים לכל מערך.
// level: 0 = "אם קשה" (מספרים קטנים), 1 = רגיל, 2 = "אם קל" (אתגר)
// כל שאלה: { question, answer (string), kind: 'number'|'choice'|'qr', choices?, visual?, explain }

let rnd = Math.random;
export function setRandom(fn) { rnd = fn || Math.random; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); // כולל a ו-b
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const rep = (s, n) => Array(Math.max(0, n)).fill(s).join('');
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const FRAC = { 2: 'חצי', 4: 'רבע', 3: 'שליש' };

export const generators = {
  1: (lv) => {
    const n = lv === 0 ? ri(0, 3) : lv === 1 ? ri(0, 5) : ri(6, 10);
    return { question: 'כמה אבנים יש כאן?', visual: n === 0 ? '(אין אבנים)' : rep('🪨', n), answer: String(n), kind: 'number',
      explain: `נגע בכל אבן ונספור: ${n === 0 ? 'אין אף אבן – זה אפס' : Array.from({ length: n }, (_, i) => i + 1).join(', ')}.` };
  },
  2: (lv) => {
    const cups = lv === 0 ? ri(2, 4) : lv === 1 ? ri(3, 6) : ri(6, 10);
    const cubes = ri(1, cups - 1);
    return { question: `יש ${cups} כוסות ו-${cubes} קוביות. שמים קובייה ליד כל כוס. כמה כוסות נשארו בלי קובייה?`,
      visual: rep('🥤', cups) + '\n' + rep('🧊', cubes), answer: String(cups - cubes), kind: 'number',
      explain: `מתאימים אחד לאחד: ${cubes} כוסות מקבלות קובייה, ו-${cups - cubes} נשארות לבד.` };
  },
  3: (lv) => {
    const total = lv === 0 ? 4 : lv === 1 ? 5 : ri(6, 10);
    const shown = ri(0, total);
    return { question: `היו ${total}. הנה ${shown}. כמה מתחבאות?`, visual: (rep('🪨', shown) || '') + ' ✋', answer: String(total - shown), kind: 'number',
      explain: `מתחילים מ-${shown} וסופרים עד ${total}: מתחבאות ${total - shown}.` };
  },
  4: (lv) => {
    if (lv === 2) { const s = ri(5, 10); const j = ri(1, s); return { question: `עמוד על ${s} וקפוץ ${j} צעדים אחורה. איפה אתה?`, visual: `${s} − ${j}`, answer: String(s - j), kind: 'number', explain: `קופצים אחורה צעד-צעד מ-${s}: נוחתים על ${s - j}.` }; }
    const max = lv === 0 ? 6 : 10;
    const s = ri(0, max - 1); const j = ri(1, Math.min(lv === 0 ? 2 : 5, max - s));
    return { question: `עמוד על ${s} וקפוץ ${j} צעדים. איפה אתה?`, visual: `${s} + ${j}`, answer: String(s + j), kind: 'number',
      explain: `מ-${s} קופצים ${j} צעדים: ${Array.from({ length: j }, (_, i) => s + i + 1).join(', ')}.` };
  },
  5: (lv) => {
    const n = lv === 0 ? ri(3, 5) : lv === 1 ? ri(5, 10) : ri(11, 20);
    const k = ri(1, n);
    return { question: `יש ${n} עוגיות. לוקחים ${k}. כמה נשארו?`, visual: n <= 10 ? rep('🍪', n) : `${n} − ${k}`, answer: String(n - k), kind: 'number',
      explain: `${n} פחות ${k} זה ${n - k}.` };
  },
  6: (lv) => {
    if (lv === 2) { const p = ri(11, 19); return { question: `${p} ועוד כמה זה 20?`, visual: `${p} + ? = 20`, answer: String(20 - p), kind: 'number', explain: `${p} ועוד ${20 - p} זה 20.` }; }
    const p = lv === 0 ? ri(6, 9) : ri(1, 9);
    return { question: `יש ${p} במסגרת. כמה מקומות ריקים?`, visual: rep('🔴', Math.min(p, 5)) + rep('⚪', Math.max(0, 5 - p)) + '\n' + rep('🔴', Math.max(0, p - 5)) + rep('⚪', Math.min(5, 10 - p)), answer: String(10 - p), kind: 'number',
      explain: `${p} ועוד ${10 - p} זה 10 – הבית מלא.` };
  },
  7: (lv) => {
    const n = lv === 0 ? ri(11, 19) : lv === 1 ? ri(20, 49) : ri(50, 99);
    const t = Math.floor(n / 10), u = n % 10;
    const which = ri(0, 2);
    if (which === 0) return { question: `יש ${n} מקלות. כמה חבילות של עשר אפשר לקשור?`, visual: String(n), answer: String(t), kind: 'number', explain: `${n} = ${t} חבילות של עשר ועוד ${u}.` };
    if (which === 1) return { question: `יש ${n} מקלות. כמה מקלות נשארו בלי חבילה?`, visual: String(n), answer: String(u), kind: 'number', explain: `${n} = ${t} חבילות של עשר ועוד ${u}.` };
    return { question: `${t} חבילות של עשר ועוד ${u} מקלות. כמה בסך הכול?`, visual: rep('🎋', t) + ' + ' + rep('|', u), answer: String(n), kind: 'number', explain: `${t} עשרות זה ${t * 10}, ועוד ${u} זה ${n}.` };
  },
  8: (lv) => {
    const bank = [
      { question: 'כמה צלעות ישרות יש למשולש?', visual: pick(['▲', '▼', '◀', '▶']), answer: '3', kind: 'number', explain: 'למשולש 3 צלעות ישרות ו-3 פינות, גם כשהוא מסובב.' },
      { question: 'משולש הסתובב. הוא עדיין משולש?', visual: pick(['◀', '▶', '▼']), answer: 'כן', kind: 'choice', choices: ['כן', 'לא'], explain: 'סיבוב לא משנה את מספר הצלעות. עדיין 3 – עדיין משולש.' },
      { question: 'לאיזו צורה יש 3 צלעות ישרות?', answer: '◀', kind: 'choice', choices: shuffle(['◀', '■', '●']), explain: 'רק למשולש יש 3 צלעות. לריבוע 4, ולעיגול אין צלעות ישרות.' },
      { question: 'כמה צלעות ישרות יש לריבוע?', visual: '■', answer: '4', kind: 'number', explain: 'לריבוע 4 צלעות שוות.' }
    ];
    if (lv === 2) bank.push({ question: 'כמה צלעות יש למחומש?', visual: '⬟', answer: '5', kind: 'number', explain: 'מחומש – 5 צלעות.' });
    return pick(lv === 0 ? bank.slice(0, 2) : bank);
  },
  9: (lv) => {
    const n = lv === 0 ? ri(10, 99) : lv === 1 ? ri(100, 999) : ri(100, 999);
    const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, u = n % 10;
    if (lv === 2) return { question: `${h} מאות, ${t} עשרות ו-${u} יחידות. איזה מספר זה?`, answer: String(n), kind: 'number', explain: `${h * 100} + ${t * 10} + ${u} = ${n}.` };
    const which = n >= 100 ? ri(0, 2) : ri(0, 1);
    if (which === 0) return { question: `במספר ${n}, כמה שוות ${t} העשרות?`, visual: String(n), answer: String(t * 10), kind: 'number', explain: `${t} עשרות שוות ${t * 10} יחידות.` };
    if (which === 1) return { question: `כמה יחידות בודדות יש במספר ${n}? (ספרת היחידות)`, visual: String(n), answer: String(u), kind: 'number', explain: `ספרת היחידות ב-${n} היא ${u}.` };
    return { question: `במספר ${n}, כמה שוות ${h} המאות?`, visual: String(n), answer: String(h * 100), kind: 'number', explain: `${h} מאות שוות ${h * 100}.` };
  },
  10: (lv) => {
    const b = lv === 0 ? ri(2, 3) : lv === 1 ? ri(2, 5) : ri(5, 9);
    const p = lv === 0 ? ri(2, 3) : lv === 1 ? ri(2, 5) : ri(5, 9);
    if (rnd() < 0.5) return { question: `${b} שקיות, בכל אחת ${p} גולות. כמה גולות בכולן?`, visual: `${b} × ${p}`, answer: String(b * p), kind: 'number', explain: `${b} כפול ${p} זה ${b * p}.` };
    return { question: `${b * p} גולות מחלקים ל-${b} שקיות שוות. כמה בכל שקית?`, visual: `${b * p} ÷ ${b}`, answer: String(p), kind: 'number', explain: `${b} שקיות של ${p} זה ${b * p}, אז בכל שקית ${p}.` };
  },
  11: (lv) => {
    const opts = [
      { parts: 2, col: 1, name: 'חצי' },
      { parts: 4, col: 1, name: 'רבע' },
      { parts: 4, col: 3, name: 'שלושה רבעים' },
      { parts: 4, col: 2, name: 'חצי' }
    ];
    const o = lv === 0 ? pick(opts.slice(0, 2)) : pick(opts);
    return { question: `הרצועה מחולקת ל-${o.parts} חלקים שווים ו-${o.col} צבועים. איזה חלק צבוע?`, visual: rep('🟦', o.col) + rep('⬜', o.parts - o.col), answer: o.name, kind: 'choice', choices: ['חצי', 'רבע', 'שלושה רבעים'],
      explain: o.parts === 4 && o.col === 2 ? 'שני רבעים זה בדיוק חצי!' : `${o.col} מתוך ${o.parts} חלקים זה ${o.name}.` };
  },
  12: (lv) => {
    const items = [['דגלים', '🚩'], ['בלונים', '🎈'], ['מדבקות', '⭐'], ['כובעים', '🎩']];
    const [nm, ic] = pick(items);
    const n = lv === 0 ? ri(2, 3) : ri(2, 5), price = lv === 0 ? 2 : ri(2, 5), extra = ri(1, lv === 2 ? 9 : 5);
    const total = n * price + extra;
    if (lv === 2) { const pay = Math.ceil((total + 1) / 10) * 10; return { question: `קנו ${n} ${nm}, כל אחד ב-${price} ₪, ועוד שרשרת ב-${extra} ₪. שילמו ${pay} ₪. כמה עודף?`, visual: rep(ic, n) + ' 📿', answer: String(pay - total), kind: 'number', explain: `${n}×${price}=${n * price}, ועוד ${extra} זה ${total}. ${pay}−${total}=${pay - total}.` }; }
    return { question: `קנו ${n} ${nm}, כל אחד ב-${price} ₪, ועוד שרשרת ב-${extra} ₪. כמה שילמו?`, visual: rep(ic, n) + ' 📿', answer: String(total), kind: 'number',
      explain: `קודם ${n} כפול ${price} זה ${n * price}. ועוד ${extra} זה ${total}.` };
  },
  13: (lv) => {
    if (lv === 2) { const q = ri(3, 6), d = ri(3, 5), r = ri(1, d - 1); return { question: `בכל צלחת ${q} פקקים, יש ${d} צלחות, ונשארו ${r}. כמה פקקים היו?`, answer: String(q * d + r), kind: 'number', explain: `${d}×${q}=${q * d}, ועוד ${r} שנשארו זה ${q * d + r}.` }; }
    const d = lv === 0 ? 2 : ri(2, 5);
    const q = lv === 0 ? ri(2, 5) : ri(2, 6);
    const r = ri(1, d - 1);
    const n = q * d + r;
    return { question: `${n} לחלק ל-${d}. כמה בכל קבוצה וכמה שארית?`, visual: `${n} ÷ ${d}`, answer: `${q}|${r}`, kind: 'qr',
      explain: `${d} קבוצות של ${q} זה ${q * d}. נשארו ${r} – פחות מ-${d}, אז זו השארית.` };
  },
  14: (lv) => {
    if (lv === 2) { const b = ri(3, 9), a = ri(11, 19); return { question: `${a}×${b} = 10×${b} + ${a - 10}×${b} = ?`, visual: `${10 * b} + ${(a - 10) * b}`, answer: String(a * b), kind: 'number', explain: `10×${b}=${10 * b}, ${a - 10}×${b}=${(a - 10) * b}, ביחד ${a * b}.` }; }
    const a = lv === 0 ? ri(2, 5) : ri(3, 9);
    const b = lv === 0 ? 6 : ri(6, 9);
    return { question: `${a}×${b} = ${a}×5 + ${a}×${b - 5} = ?`, visual: `${a * 5} + ${a * (b - 5)}`, answer: String(a * b), kind: 'number',
      explain: `${a}×5=${a * 5}, ${a}×${b - 5}=${a * (b - 5)}. ביחד ${a * b}.` };
  },
  15: (lv) => {
    const a = ri(2, lv === 0 ? 3 : 5), b = ri(2, 5), c = ri(1, lv === 0 ? 3 : 9);
    if (lv === 0 || rnd() < 0.6) {
      if (lv === 2) return { question: `${c} + ${a} × ${b} = ?`, answer: String(c + a * b), kind: 'number', explain: `כפל קודם: ${a}×${b}=${a * b}. ועוד ${c} זה ${c + a * b}.` };
      return { question: `${a} × ${b} + ${c} = ?`, answer: String(a * b + c), kind: 'number', explain: `קודם הכפל: ${a}×${b}=${a * b}. אחר כך החיבור: ועוד ${c} זה ${a * b + c}.` };
    }
    return { question: `(${a} + ${c}) × ${b} = ?`, answer: String((a + c) * b), kind: 'number', explain: `קודם הסוגריים: ${a}+${c}=${a + c}. אחר כך ×${b} = ${(a + c) * b}.` };
  },
  16: (lv) => {
    const w = ri(2, lv === 0 ? 4 : 8), h = ri(2, lv === 0 ? 3 : 6);
    const shape = w === h ? 'ריבוע' : 'מלבן';
    if (lv === 2) { const area = w * h; return { question: `למלבן שטח ${area} ורוחב ${w}. מה הגובה?`, answer: String(h), kind: 'number', explain: `${w} כפול ${h} זה ${area}.` }; }
    if (rnd() < 0.5) return { question: `${shape} ${w} על ${h}. כמה קיסמים בגדר מסביב (היקף)?`, visual: `${w} × ${h}`, answer: String(2 * (w + h)), kind: 'number', explain: `${w}+${h}+${w}+${h} = ${2 * (w + h)}.` };
    return { question: `${shape} ${w} על ${h}. כמה מרצפות מכסות אותו (שטח)?`, visual: `${w} × ${h}`, answer: String(w * h), kind: 'number', explain: `${h} שורות של ${w} מרצפות: ${w * h}.` };
  },
  17: (lv) => {
    const bank = [
      { question: 'פסי רכבת: אם נאריך אותם, הם ייפגשו?', visual: '═══', answer: 'לא ייפגשו', kind: 'choice', choices: ['ייפגשו', 'לא ייפגשו'], explain: 'פסי רכבת מקבילים – תמיד באותו מרחק, ולכן לא נפגשים אף פעם.' },
      { question: 'קווים שנפגשים בפינה ישרה נקראים:', visual: '┗', answer: 'מאונכים', kind: 'choice', choices: ['מקבילים', 'מאונכים'], explain: 'פינה ישרה, כמו פינת דף – הקווים מאונכים.' },
      { question: 'קווים שלא נפגשים אף פעם נקראים:', visual: '‖', answer: 'מקבילים', kind: 'choice', choices: ['מקבילים', 'מאונכים'], explain: 'קווים שלא נפגשים אף פעם – מקבילים.' },
      { question: 'כמה פינות ישרות יש במלבן?', visual: '▭', answer: '4', kind: 'number', explain: 'בכל אחת מ-4 הפינות של המלבן נכנסת פינת דף בדיוק.' },
      { question: 'באות ה', visual: 'ה', answer: 'מאונכים', kind: 'choice', choices: ['מקבילים', 'מאונכים'], explain: 'הקו העליון והקו הימני נפגשים בפינה ישרה.' }
    ];
    bank[4].question = 'באות ה, הקו העליון והקו הימני הם:';
    if (lv === 2) bank.push({ question: 'כמה זוגות של צלעות מקבילות יש בריבוע?', visual: '■', answer: '2', kind: 'number', explain: 'למעלה-למטה, וימין-שמאל: 2 זוגות.' });
    return pick(lv === 0 ? bank.slice(0, 3) : bank);
  },
  18: (lv) => {
    const k = lv === 0 ? 2 : pick([2, 3, 4]);
    const m = ri(2, lv === 0 ? 5 : 6);
    const n = k * m;
    if (lv === 2) { const k2 = 4, m2 = ri(2, 5), n2 = k2 * m2; return { question: `כמה זה 3/4 מתוך ${n2}?`, visual: `${n2} ÷ 4 × 3`, answer: String(m2 * 3), kind: 'number', explain: `${n2} לחלק ל-4 זה ${m2}. 3 קבוצות כאלה: ${m2 * 3}.` }; }
    return { question: `כמה זה 1/${k} (${FRAC[k]}) מתוך ${n}?`, visual: `${n} ÷ ${k}`, answer: String(m), kind: 'number',
      explain: `מחלקים את ${n} ל-${k} קבוצות שוות. בכל קבוצה ${m}.` };
  }
};

export function generateQuestion(lessonId, level = 1) {
  const g = generators[lessonId];
  return g ? g(level) : null;
}

// בדיקת תשובה (כולל שאלות עם שארית)
export function checkAnswer(q, given) {
  const norm = (s) => String(s).trim().replace(/\s+/g, ' ');
  return norm(given) === norm(q.answer);
}

// ---------- סבבי משחק (שלב 3) ----------
// כל סבב: { widget, params, say, goal } או { widget, params, say, ask }
export const gameRounds = {
  1: (lv) => [0, 1, 2].map(() => { const n = ri(lv === 0 ? 1 : 2, lv === 2 ? 8 : 5); return { widget: 'count', params: { stones: lv === 2 ? 10 : 6 }, say: `שים בקופסה בדיוק ${n} אבנים.`, goal: { inBox: n } }; }),
  2: (lv) => { const cups = ri(3, lv === 2 ? 8 : 6), cubes = ri(1, cups - 1); return [
    { widget: 'match', params: { cups, cubes }, say: `שים קובייה בכל כוס שאפשר.`, goal: { matched: cubes } },
    { widget: 'match', params: { cups, cubes, keep: true }, say: 'כמה כוסות נשארו לבד?', ask: { kind: 'number', answer: String(cups - cubes) } }
  ]; },
  3: (lv) => { const total = lv === 2 ? 7 : 5; const h1 = ri(1, total - 1); const h2 = ri(1, total - 1); return [
    { widget: 'hide', params: { total, hidden: 0 }, say: `תורך להחביא! החבא ${h1} אבנים מתחת ליד.`, goal: { hidden: h1 } },
    { widget: 'hide', params: { total, hidden: h2, locked: true }, say: `עכשיו אני מחביא. היו ${total}. כמה מתחבאות?`, ask: { kind: 'number', answer: String(h2) } }
  ]; },
  4: (lv) => [0, 1].map(() => { const s = ri(0, 6), j = ri(1, Math.min(4, 10 - s)); return { widget: 'numberline', params: { start: s, max: 10 }, say: `אתה עומד על ${s}. קפוץ ${j} צעדים קדימה.`, goal: { pos: s + j } }; }),
  5: (lv) => { const n = ri(4, lv === 2 ? 10 : 7), k = ri(1, n - 1); return [
    { widget: 'takeaway', params: { total: n }, say: `יש ${n} עוגיות. קח ${k} לצלחת השנייה.`, goal: { b: k } },
    { widget: 'takeaway', params: { total: n, b: k }, say: 'כמה נשארו בצלחת הראשונה?', ask: { kind: 'number', answer: String(n - k) } }
  ]; },
  6: (lv) => { const p = ri(2, 8); return [
    { widget: 'tenframe', params: { prefill: p, locked: p }, say: `יש ${p} בבית. מלא את הבית עד עשר.`, goal: { filled: 10 } },
    { widget: 'tenframe', params: { prefill: 10 }, say: `כמה הוספת?`, ask: { kind: 'number', answer: String(10 - p) } }
  ]; },
  7: (lv) => { const n = ri(lv === 0 ? 11 : 20, lv === 2 ? 49 : 35); return [
    { widget: 'bundles', params: { sticks: n }, say: `יש ${n} מקלות. קשור כמה חבילות של עשר שאפשר.`, goal: { bundles: Math.floor(n / 10) } },
    { widget: 'bundles', params: { sticks: n, bundled: true }, say: 'כמה מקלות נשארו בודדים?', ask: { kind: 'number', answer: String(n % 10) } }
  ]; },
  8: (lv) => [{ widget: 'shapes', params: { mode: 'find', seed: ri(1, 1000) }, say: 'בלש צורות: לחץ על כל המשולשים, גם על המסובבים!', goal: { foundAll: true } }],
  9: (lv) => [0, 1].map(() => { const n = lv === 0 ? ri(11, 99) : ri(101, 999); return { widget: 'placevalue', params: {}, say: `בנה את המספר ${n}.`, goal: { value: n } }; }),
  10: (lv) => { const b = ri(2, 4), p = ri(2, lv === 2 ? 6 : 4); return [
    { widget: 'bags', params: { containers: b, items: b * p, item: '🔵', container: 'שקית' }, say: `חלק את ${b * p} הגולות ל-${b} שקיות שוות.`, goal: { each: p } },
    { widget: 'bags', params: { containers: b, items: b * p, item: '🔵', container: 'שקית', prefilled: true }, say: 'כמה גולות בכל שקית?', ask: { kind: 'number', answer: String(p) } }
  ]; },
  11: (lv) => { const o = pick([{ p: 2, c: 1, t: 'חצי' }, { p: 4, c: 1, t: 'רבע' }, { p: 4, c: 3, t: 'שלושה רבעים' }]); return [
    { widget: 'strip', params: {}, say: `צבע ${o.t} מהרצועה. קפל קודם לחלקים שווים.`, goal: { parts: o.p, colored: o.c } }
  ]; },
  12: (lv) => { const products = [{ name: 'דגל', icon: '🚩', price: 2 }, { name: 'בלון', icon: '🎈', price: 3 }, { name: 'מדבקה', icon: '⭐', price: 1 }]; const a = ri(1, 3), b = ri(1, 2); const total = a * 2 + b * 3; return [
    { widget: 'shop', params: { products }, say: `קנה ${a} דגלים ו-${b} בלונים.`, goal: { c0: a, c1: b, c2: 0 } },
    { widget: 'shop', params: { products, cart: [a, b, 0] }, say: `שלם בדיוק. גרור מטבעות לארנק.`, goal: { paid: total } }
  ]; },
  13: (lv) => { const d = 4, n = 17; return [
    { widget: 'bags', params: { containers: d, items: n, item: '🍕', container: 'חבר' }, say: 'שליח הפיצה! חלק 17 חתיכות ל-4 חברים בצורה הוגנת.', goal: { fair: true } },
    { widget: 'bags', params: { containers: d, items: n, item: '🍕', container: 'חבר', prefilled: true }, say: 'כמה חתיכות קיבל כל חבר, וכמה נשארו?', ask: { kind: 'qr', answer: `${Math.floor(n / d)}|${n % d}` } }
  ]; },
  14: (lv) => { const a = ri(3, 6), b = ri(6, 8); return [
    { widget: 'grid', params: { rows: a, cols: b }, say: `הקיר המתפרק: ${a}×${b}. חתוך אחרי 5 עמודות.`, goal: { cut: 5 } },
    { widget: 'grid', params: { rows: a, cols: b, cut: 5 }, say: `${a}×5 + ${a}×${b - 5} = ?`, ask: { kind: 'number', answer: String(a * b) } }
  ]; },
  15: (lv) => { const g = ri(2, 3), p = ri(3, 5), s = ri(1, 4); return [
    { widget: 'bags', params: { containers: g, items: g * p + s, item: '🪙', container: 'קבוצה', extraZone: 'בודדים' }, say: `שים ${p} מטבעות בכל קבוצה, ואת השאר בבודדים.`, goal: { each: p, extra: s, left: 0 } },
    { widget: 'bags', params: { containers: g, items: g * p + s, item: '🪙', container: 'קבוצה', extraZone: 'בודדים', prefilled: true, each: p }, say: `${g} × ${p} + ${s} = ?`, ask: { kind: 'number', answer: String(g * p + s) } }
  ]; },
  16: (lv) => { const w = ri(2, 5), h = ri(2, 4); return [
    { widget: 'rect', params: { w: 1, h: 1 }, say: `בנה גינה ברוחב ${w} ובגובה ${h}.`, goal: { w, h } },
    { widget: 'rect', params: { w, h, locked: true }, say: 'כמה קיסמים בגדר (היקף)?', ask: { kind: 'number', answer: String(2 * (w + h)) } },
    { widget: 'rect', params: { w, h, locked: true, fill: true }, say: 'וכמה מרצפות בדשא (שטח)?', ask: { kind: 'number', answer: String(w * h) } }
  ]; },
  17: (lv) => [
    { widget: 'lines', params: { angle: pick([20, 45, 60]) }, say: 'סובב את הסרגל הכתום כך שיהיה מאונך לכחול (פינה ישרה).', goal: { perpendicular: true } },
    { widget: 'lines', params: { angle: pick([30, 75, 120]) }, say: 'עכשיו סובב כך שיהיו מקבילים, כמו פסי רכבת.', goal: { parallel: true } }
  ],
  18: (lv) => { const k = pick([2, 3, 4]), m = ri(2, 4); return [
    { widget: 'bags', params: { containers: k, items: k * m, item: '🃏', container: 'קבוצה' }, say: `חלק ${k * m} קלפים ל-${k} קבוצות שוות.`, goal: { each: m } },
    { widget: 'bags', params: { containers: k, items: k * m, item: '🃏', container: 'קבוצה', prefilled: true }, say: `כמה זה 1/${k} מתוך ${k * m}?`, ask: { kind: 'number', answer: String(m) } }
  ]; }
};

export function generateGame(lessonId, level = 1) {
  const g = gameRounds[lessonId];
  return g ? g(level) : [];
}
