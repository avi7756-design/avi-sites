import { store, save } from './store.js';
import { speak, stop, setSpeech, hasHebrewVoice } from './speech.js';
import { sfx, setSound } from './sound.js';
import { mountWidget } from './widgets.js';
import { generateQuestion, generateGame, checkAnswer } from './generators.js';

const app = document.getElementById('app');
let LESSONS = [], GAMES = [];

const AVATARS = [['🦊', 'שועל'], ['🐢', 'צב'], ['🦉', 'ינשוף'], ['🐘', 'פיל'], ['🦁', 'אריה'], ['🐙', 'תמנון'], ['🐧', 'פינגווין'], ['🦔', 'קיפוד']];
const STICKERS = ['🪨', '⚖️', '✋', '🐸', '🍪', '🏠', '🎋', '🔺', '💯', '🔵', '🎗️', '🎈', '🍕', '🔨', '🧮', '🌱', '🚂', '🃏'];
const BONUS = ['🏆', '💎', '👑', '🚀', '🌈', '🎁', '🦄', '🌟'];
const REGIONS = [['אי החוף', '🏝️', 'r1'], ['היער', '🌳', 'r2'], ['הנהר', '🏞️', 'r3'], ['ההר', '⛰️', 'r4'], ['עמק הפרחים', '🌼', 'r5'], ['הטירה', '🏰', 'r6']];
const PRAISE = ['כל הכבוד!', 'יפה מאוד!', 'מצוין!', 'אלוף!', 'עבודה יפה!', 'ראיתי שהתאמצת – מעולה!'];
const TRY = ['בוא ננסה ביחד.', 'כמעט! בוא נסתכל שוב.', 'בוא נחשוב על זה ביחד.'];
const STAR_PER_CHEST = 9;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// עוטף ביטויים מתמטיים כך שיוצגו משמאל לימין בתוך משפט עברי
const math = (s) => esc(s).replace(/([0-9(][0-9 ×÷+\-−=?()/|]*[0-9?)])/g, (m) => (/[×÷+\-−=/]/.test(m) ? `<bdi dir="ltr" class="ltr">${m}</bdi>` : m));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const $ = (sel, el = app) => el.querySelector(sel);
const S = () => store.get().settings;
const avatar = () => (store.get().profile && store.get().profile.avatar) || '🦊';

function applySettings() {
  const s = S();
  setSound(s.sound); setSpeech(s.speech);
  document.body.classList.toggle('nomotion', !s.motion);
}

// ---------- טיימר מפגש (תזכורת עדינה להפסקה) ----------
let sessionStart = Date.now(), breakShown = false, activeLesson = null, lastTick = Date.now();
setInterval(() => {
  const now = Date.now();
  if (document.visibilityState === 'visible') store.addTime(activeLesson, now - lastTick);
  lastTick = now;
  if (!breakShown && now - sessionStart > S().sessionMin * 60000) {
    breakShown = true;
    modal(`<div class="big">🧃</div><h2>זמן להפסקה קטנה!</h2><p>עבדת יפה ${S().sessionMin} דקות. אפשר לשתות מים, לזוז קצת, ולחזור.</p>`, [['אוקיי', () => {}]]);
  }
}, 15000);

// ---------- רכיבי ממשק ----------
function topbar(title, back = renderMap) {
  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `<button class="iconbtn" aria-label="חזרה">→</button><h1>${esc(title)}</h1><span class="stars-pill" aria-label="כוכבים">⭐ ${store.totalStars()}</span>`;
  bar.querySelector('button').onclick = () => { stop(); activeLesson = null; back(); };
  return bar;
}

function bubble(text, who = avatar()) {
  const b = document.createElement('div');
  b.className = 'bubble-row';
  b.innerHTML = `<div class="buddy" aria-hidden="true">${who}</div><div class="bubble"><p>${math(text)}</p><button class="speak" aria-label="הקרא">🔊</button></div>`;
  b.querySelector('.speak').onclick = () => speak(text);
  if (S().autoRead) setTimeout(() => speak(text), 150);
  return b;
}

function modal(html, buttons) {
  const m = document.createElement('div');
  m.className = 'modal-back';
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}<div class="row center mbtns"></div></div>`;
  buttons.forEach(([label, fn, cls]) => {
    const b = document.createElement('button');
    b.className = cls || 'btn';
    b.textContent = label;
    b.onclick = () => { m.remove(); fn && fn(); };
    m.querySelector('.mbtns').appendChild(b);
  });
  document.body.appendChild(m);
  return m;
}

function toast(text, kind = 'good') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = math(text);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

// ---------- קלט תשובה: מקלדת מספרים / בחירה / מנה+שארית ----------
function answerPad(ask, onSubmit) {
  const box = document.createElement('div');
  box.className = 'answer';
  if (ask.kind === 'choice') {
    box.innerHTML = '<div class="choices"></div>';
    ask.choices.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'choice';
      b.textContent = c;
      b.onclick = () => onSubmit(c, b);
      box.firstChild.appendChild(b);
    });
    return box;
  }
  const qr = ask.kind === 'qr';
  const vals = [''], labels = qr ? ['בכל קבוצה', 'שארית'] : [''];
  if (qr) vals.push('');
  let active = 0;
  box.innerHTML = `<div class="display ${qr ? 'qr' : ''}">${labels.map((l, i) => `<button class="field ${i === 0 ? 'act' : ''}" data-i="${i}">${l ? `<small>${l}</small>` : ''}<b class="ltr">?</b></button>`).join('')}</div><div class="keypad ltr"></div>`;
  const fields = [...box.querySelectorAll('.field')];
  const draw = () => fields.forEach((f, i) => { f.querySelector('b').textContent = vals[i] === '' ? '?' : vals[i]; f.classList.toggle('act', i === active); });
  fields.forEach((f, i) => (f.onclick = () => { active = i; draw(); }));
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
  keys.forEach((k) => {
    const b = document.createElement('button');
    b.className = 'key' + (k === '✓' ? ' ok' : k === '⌫' ? ' del' : '');
    b.textContent = k;
    b.setAttribute('aria-label', k === '✓' ? 'בדוק' : k === '⌫' ? 'מחק' : k);
    b.onclick = () => {
      if (k === '⌫') vals[active] = vals[active].slice(0, -1);
      else if (k === '✓') {
        if (vals.some((v) => v === '')) { active = vals.findIndex((v) => v === ''); draw(); return; }
        onSubmit(qr ? `${Number(vals[0])}|${Number(vals[1])}` : String(Number(vals[0])), b);
        return;
      } else if (vals[active].length < 4) { vals[active] += k; if (qr && active === 0 && vals[0].length >= 2) active = 1; }
      sfx('tick'); draw();
    };
    box.querySelector('.keypad').appendChild(b);
  });
  box.reset = () => { vals.fill(''); active = 0; draw(); };
  return box;
}

// ---------- מריץ צעדים (מדגימים יחד / משחק / משחקי לוח) ----------
// step: { widget?, params?, say, goal?|ask? }
function runSteps(container, steps, done, opts = {}) {
  let i = 0, getState = null, misses = 0;
  const widgetBox = document.createElement('div');
  const talk = document.createElement('div');
  const askBox = document.createElement('div');
  const nav = document.createElement('div'); nav.className = 'row center nav';
  const next = document.createElement('button'); next.className = 'btn primary'; next.textContent = 'הבא ←';
  const prog = document.createElement('div'); prog.className = 'dots';
  nav.appendChild(next);
  container.append(prog, talk, widgetBox, askBox, nav);

  const isMet = (goal, st) => goal && Object.keys(goal).every((k) => st[k] === goal[k]);

  function show() {
    const step = steps[i];
    misses = 0;
    prog.innerHTML = steps.map((_, j) => `<i class="${j < i ? 'd' : j === i ? 'c' : ''}"></i>`).join('');
    talk.innerHTML = ''; talk.appendChild(bubble(step.say));
    askBox.innerHTML = '';
    if (step.widget) {
      getState = mountWidget(step.widget, widgetBox, { avatar: avatar(), ...(step.params || {}) }, (st) => {
        if (steps[i].goal && isMet(steps[i].goal, st) && next.disabled) succeed();
      });
    }
    next.disabled = !!(step.goal || step.ask);
    next.classList.toggle('pulse', !next.disabled);
    if (step.goal && getState && isMet(step.goal, getState())) {
      // אם המצב כבר מתאים (למשל הוידג'ט נשמר מצעד קודם) – לא דורשים פעולה
    }
    if (step.ask) {
      askBox.appendChild(answerPad(step.ask, (val, btn) => {
        if (checkAnswer(step.ask, val)) { btn && btn.classList.add('right'); succeed(); }
        else {
          misses++; sfx('soft');
          btn && btn.classList.add('soft');
          const pad = askBox.querySelector('.answer'); pad.reset && pad.reset();
          if (misses >= 2) {
            const ans = step.ask.answer.replace('|', ' ושארית ');
            toast(`בוא נבדוק ביחד: התשובה היא ${ans}. נסתכל על החפצים ונראה למה.`, 'soft');
            speak(`בוא נבדוק ביחד. התשובה היא ${ans}`);
            next.disabled = false; next.classList.add('pulse');
          } else { toast(pick(TRY) + ' הסתכל על החפצים וספור שוב.', 'soft'); speak(pick(TRY)); }
          opts.onAnswer && opts.onAnswer(false);
        }
      }));
    }
  }
  function succeed() {
    sfx('good');
    const p = pick(PRAISE);
    toast(p);
    next.disabled = false; next.classList.add('pulse');
    opts.onAnswer && opts.onAnswer(true);
    setTimeout(() => { if (!next.disabled && steps[i] && (steps[i].goal || steps[i].ask)) advance(); }, 1100);
  }
  function advance() {
    stop();
    i++;
    if (i >= steps.length) { done(); return; }
    show();
  }
  next.onclick = () => { if (!next.disabled) advance(); };
  show();
}

// ---------- מסך פתיחה ----------
function renderWelcome() {
  app.innerHTML = '';
  const s = document.createElement('section');
  s.className = 'screen welcome';
  let chosen = AVATARS[0][0];
  s.innerHTML = `<div class="logo">🧮</div><h1 class="title">חשבון בידיים</h1><p class="lead">מסע של 18 תחנות. בוחרים חבר למסע ויוצאים לדרך!</p>
    <h2>בחר חבר למסע</h2><div class="avatars"></div>
    <label class="nick"><span>איך לקרוא לך? (כינוי קצר)</span><input maxlength="12" autocomplete="off" placeholder="למשל: אלוף" /></label>
    <button class="btn primary big-btn">יוצאים לדרך ←</button>`;
  const av = s.querySelector('.avatars');
  AVATARS.forEach(([e, n]) => {
    const b = document.createElement('button');
    b.className = 'avatar' + (e === chosen ? ' sel' : '');
    b.innerHTML = `<span>${e}</span><small>${n}</small>`;
    b.onclick = () => { chosen = e; av.querySelectorAll('.avatar').forEach((x) => x.classList.toggle('sel', x === b)); sfx('tick'); speak(n); };
    av.appendChild(b);
  });
  s.querySelector('.big-btn').onclick = () => {
    const nick = s.querySelector('input').value.trim().slice(0, 12) || 'חבר';
    store.get().profile = { nick, avatar: chosen };
    save(); sfx('good');
    renderMap();
  };
  app.appendChild(s);
}

// ---------- מפת מסע ----------
function renderMap() {
  stop(); activeLesson = null;
  app.innerHTML = '';
  const d = store.get();
  const s = document.createElement('section');
  s.className = 'screen map';
  s.innerHTML = `<header class="maphead"><div class="me"><span class="meav">${avatar()}</span><b>${esc(d.profile.nick)}</b></div><span class="stars-pill">⭐ ${store.totalStars()}</span></header>
    <nav class="menu"><button data-go="album">📒<span>אלבום</span></button><button data-go="practice">🔁<span>תרגול</span></button><button data-go="games">🎲<span>משחקים</span></button><button data-go="parents" class="parentbtn">👪<span>הורים</span></button></nav>
    <div class="path"></div>`;
  const path = s.querySelector('.path');
  const rowH = 104, top = 70;
  const pts = [];
  let html = '';
  LESSONS.forEach((L, idx) => {
    const reg = REGIONS[Math.floor(idx / 3)];
    const y = top + idx * rowH + Math.floor(idx / 3) * 60;
    const x = 50 + 28 * Math.sin(idx * 1.1);
    pts.push([x, y]);
    if (idx % 3 === 0) html += `<div class="region ${reg[2]}" style="top:${y - 62}px;height:${3 * rowH + 60}px"><span>${reg[1]} ${reg[0]}</span></div>`;
    const p = d.progress[L.id];
    const open = store.isUnlocked(L.id);
    const stars = p && p.stars ? '⭐'.repeat(p.stars) + '<span class="dim">' + '☆'.repeat(3 - p.stars) + '</span>' : '';
    html += `<button class="station ${open ? 'open' : 'locked'} ${p && p.done ? 'done' : ''}" data-id="${L.id}" style="top:${y}px;left:${x}%" aria-label="תחנה ${L.id}: ${esc(L.title)}${open ? '' : ' (נעולה)'}">
      <span class="num">${open ? L.id : '🔒'}</span><span class="st-title">${esc(L.title)}</span><span class="st-stars">${stars}</span></button>`;
  });
  const H = pts[pts.length - 1][1] + 90;
  path.style.height = H + 'px';
  path.innerHTML = `<svg class="trail" viewBox="0 0 100 ${H}" preserveAspectRatio="none"><polyline points="${pts.map(([x, y]) => `${x},${y}`).join(' ')}" /></svg>` + html;
  // הדמות עומדת בתחנה הפתוחה האחרונה
  const cur = LESSONS.filter((L) => store.isUnlocked(L.id) && !(d.progress[L.id] && d.progress[L.id].done))[0] || LESSONS[LESSONS.length - 1];
  const ci = LESSONS.indexOf(cur);
  path.insertAdjacentHTML('beforeend', `<div class="walker" style="top:${pts[ci][1] - 52}px;left:calc(${pts[ci][0]}% ${pts[ci][0] > 50 ? '-' : '+'} 56px)">${avatar()}</div>`);
  path.querySelectorAll('.station').forEach((b) => (b.onclick = () => {
    const id = Number(b.dataset.id);
    if (!store.isUnlocked(id)) { toast('התחנה תיפתח אחרי שתסיים את הקודמת 🙂', 'soft'); return; }
    renderLesson(id);
  }));
  s.querySelector('[data-go=album]').onclick = renderAlbum;
  s.querySelector('[data-go=practice]').onclick = renderPractice;
  s.querySelector('[data-go=games]').onclick = renderGames;
  parentGate(s.querySelector('[data-go=parents]'));
  app.appendChild(s);
  requestAnimationFrame(() => { const w = $('.walker'); w && w.scrollIntoView({ block: 'center', behavior: S().motion ? 'smooth' : 'auto' }); });
}

// ---------- תחנה = מערך שיעור (5 שלבים) ----------
const STAGES = ['פתיחה', 'מדגימים יחד', 'משחק', 'בדיקת הבנה', 'סיום'];

function renderLesson(id) {
  const L = LESSONS.find((x) => x.id === id);
  activeLesson = id;
  store.lesson(id).plays++; save();
  app.innerHTML = '';
  const s = document.createElement('section');
  s.className = 'screen lesson';
  s.appendChild(topbar(`תחנה ${id}: ${L.title}`));
  const stageBar = document.createElement('ol'); stageBar.className = 'stages';
  stageBar.innerHTML = STAGES.map((n, i) => `<li data-i="${i}"><span>${i + 1}</span>${n}</li>`).join('');
  const body = document.createElement('div'); body.className = 'stagebody';
  s.append(stageBar, body);
  app.appendChild(s);
  const setStage = (k) => {
    stageBar.querySelectorAll('li').forEach((li, i) => { li.classList.toggle('cur', i === k); li.classList.toggle('done', i < k); });
    body.innerHTML = ''; window.scrollTo(0, 0);
  };
  let level = 1;

  // 1. פתיחה
  setStage(0);
  body.append(bubble(L.openingLine));
  body.insertAdjacentHTML('beforeend', `<div class="card-info"><div><b>הנושא:</b> ${esc(L.topic)}</div><div><b>החפצים שלנו:</b> ${esc(L.materials.join(', '))}</div></div>`);
  const go = document.createElement('button'); go.className = 'btn primary big-btn'; go.textContent = 'בוא נתחיל ←';
  go.onclick = demo; body.appendChild(go);

  // 2. מדגימים יחד
  function demo() {
    setStage(1);
    const steps = L.demo.steps.map((st, i) => (i === 0 ? { ...st, widget: L.demo.widget, params: L.demo.params } : st));
    runSteps(body, steps, game);
  }
  // 3. משחק
  function game() {
    setStage(2);
    body.appendChild(bubble(L.gameDescription));
    const rounds = generateGame(id, level);
    const wrap = document.createElement('div'); body.appendChild(wrap);
    runSteps(wrap, rounds, check);
  }
  // 4. בדיקת הבנה
  function check() {
    setStage(3);
    const fixed = L.checkQuestions.map((q) => ({ kind: 'number', ...q, explain: L.ifHard }));
    const queue = fixed.slice();
    let wrongStreak = 0, rightStreak = 0, wrong = 0, total = 0, challengeGiven = false, hardShown = false;
    let t0 = Date.now();
    const askNext = () => {
      body.innerHTML = '';
      if (!queue.length) {
        if (total < 5) queue.push(generateQuestion(id, level));
        else return finish(wrong);
      }
      const q = queue.shift();
      t0 = Date.now();
      const counter = document.createElement('div'); counter.className = 'qcount';
      counter.textContent = q.challenge ? '🏅 אתגר בונוס' : `שאלה ${Math.min(total + 1, 5)} מתוך 5`;
      body.appendChild(counter);
      body.appendChild(bubble(q.question));
      if (q.visual) body.insertAdjacentHTML('beforeend', `<div class="visual">${math(q.visual).replace(/\n/g, '<br>')}</div>`);
      const pad = answerPad(q, (val, btn) => {
        const ok = checkAnswer(q, val);
        if (!q.challenge) { total++; store.record(id, ok); }
        if (ok) {
          btn && btn.classList.add('right');
          sfx('good'); toast(pick(PRAISE));
          wrongStreak = 0;
          rightStreak = Date.now() - t0 < 20000 ? rightStreak + 1 : 0;
          if (rightStreak >= 3 && !challengeGiven) {
            challengeGiven = true; level = 2;
            const c = L.ifEasyQuestion ? { kind: 'number', ...L.ifEasyQuestion } : generateQuestion(id, 2);
            queue.unshift({ ...c, challenge: true, intro: L.ifEasy });
          }
          setTimeout(askNext, 1000);
        } else {
          if (!q.challenge) wrong++;
          wrongStreak++; rightStreak = 0; sfx('soft');
          showTogether(q, () => {
            if (wrongStreak >= 2 && !hardShown) {
              hardShown = true; level = 0;
              modal(`<div class="big">💡</div><h2>רמז</h2><p>${math(L.ifHard)}</p>`, [['הבנתי', askNext]]);
              speak(L.ifHard);
            } else askNext();
          });
        }
      });
      body.appendChild(pad);
      if (q.challenge && q.intro) toast(q.intro);
    };
    askNext();
  }
  // משוב: אף פעם לא "טעית" – תמיד "בוא ננסה ביחד" + הדרך הנכונה
  function showTogether(q, cont) {
    const ans = String(q.answer).replace('|', ' ושארית ');
    const explain = q.explain || L.ifHard;
    modal(`<div class="big">${avatar()}</div><h2>בוא ננסה ביחד</h2><p>${math(explain)}</p>${q.visual ? `<div class="visual small">${math(q.visual).replace(/\n/g, '<br>')}</div>` : ''}<p class="answerline">התשובה: <b>${math(ans)}</b></p><p class="effort">אהבתי שניסית! ככה לומדים.</p>`, [['ממשיכים ←', cont]]);
    speak('בוא ננסה ביחד. ' + explain);
  }
  // 5. סיום
  function finish(wrong) {
    setStage(4);
    const stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1;
    const p = store.lesson(id);
    const first = !p.done;
    p.done = true; p.stars = Math.max(p.stars || 0, stars); p.last = Date.now();
    const sticker = STICKERS[id - 1];
    if (!store.get().stickers.includes(sticker)) store.get().stickers.push(sticker);
    save(); sfx('star');
    const nextL = LESSONS.find((x) => x.id === id + 1);
    body.innerHTML = `<div class="finish"><div class="bigstars">${[1, 2, 3].map((n) => `<span class="${n <= stars ? 'on' : ''}" style="animation-delay:${n * 0.25}s">⭐</span>`).join('')}</div>
      <h2>${stars === 3 ? 'מושלם!' : stars === 2 ? 'עבודה מצוינת!' : 'התאמצת – וזה הכי חשוב!'}</h2>
      <p>קיבלת מדבקה חדשה לאלבום:</p><div class="sticker-new">${sticker}</div>
      ${first && nextL ? `<p>תחנה ${nextL.id} נפתחה: <b>${esc(nextL.title)}</b></p>` : ''}</div>`;
    speak(`${stars === 3 ? 'מושלם' : 'כל הכבוד'}! קיבלת ${stars} כוכבים ומדבקה חדשה.`);
    const row = document.createElement('div'); row.className = 'row center';
    if (nextL) { const n = document.createElement('button'); n.className = 'btn primary'; n.textContent = 'לתחנה הבאה ←'; n.onclick = () => renderLesson(nextL.id); row.appendChild(n); }
    const again = document.createElement('button'); again.className = 'btn ghostbtn'; again.textContent = 'שוב את התחנה'; again.onclick = () => renderLesson(id);
    const map = document.createElement('button'); map.className = 'btn'; map.textContent = 'למפה'; map.onclick = renderMap;
    row.append(again, map); body.appendChild(row);
    if (Math.floor(store.totalStars() / STAR_PER_CHEST) > store.get().treasureOpened) setTimeout(() => toast('🎁 תיבת אוצר מחכה לך באלבום!'), 1500);
  }
}

// ---------- אלבום ותיבת אוצר ----------
function renderAlbum() {
  app.innerHTML = '';
  const d = store.get();
  const s = document.createElement('section'); s.className = 'screen album';
  s.appendChild(topbar('אלבום המדבקות'));
  const avail = Math.floor(store.totalStars() / STAR_PER_CHEST) - d.treasureOpened;
  const toNext = STAR_PER_CHEST - (store.totalStars() % STAR_PER_CHEST);
  s.insertAdjacentHTML('beforeend', `<div class="stickers">${STICKERS.map((st, i) => `<div class="slot ${d.stickers.includes(st) ? 'have' : ''}" title="תחנה ${i + 1}">${d.stickers.includes(st) ? st : `<small>${i + 1}</small>`}</div>`).join('')}
    ${BONUS.map((b) => `<div class="slot bonus ${d.stickers.includes(b) ? 'have' : ''}">${d.stickers.includes(b) ? b : '🎁'}</div>`).join('')}</div>
    <div class="chest-box"><div class="chest ${avail > 0 ? 'ready' : ''}">🧰</div><p>${avail > 0 ? 'יש לך תיבת אוצר! לחץ לפתוח.' : `עוד ${toNext} כוכבים לתיבת האוצר הבאה.`}</p></div>`);
  const ch = s.querySelector('.chest');
  ch.onclick = () => {
    if (avail <= 0) { toast(`אסוף עוד ${toNext} כוכבים 🙂`, 'soft'); return; }
    const prize = BONUS.find((b) => !d.stickers.includes(b)) || pick(BONUS);
    if (!d.stickers.includes(prize)) d.stickers.push(prize);
    d.treasureOpened++; save(); sfx('star');
    modal(`<div class="big pop">${prize}</div><h2>מצאת אוצר!</h2><p>מדבקת זהב חדשה באלבום.</p>`, [['איזה כיף!', renderAlbum]]);
  };
  app.appendChild(s);
}

// ---------- תרגול חופשי (חזרה מרווחת) ----------
function renderPractice() {
  const d = store.get();
  const done = LESSONS.filter((L) => d.progress[L.id] && d.progress[L.id].done);
  app.innerHTML = '';
  const s = document.createElement('section'); s.className = 'screen practice';
  s.appendChild(topbar('תרגול חופשי'));
  const body = document.createElement('div'); body.className = 'stagebody'; s.appendChild(body);
  app.appendChild(s);
  if (!done.length) { body.appendChild(bubble('עוד אין תחנות שסיימת. סיים את תחנה 1 ואז נתרגל כאן!')); return; }
  // משקל: יותר טעויות → חוזר יותר. ותיק יותר → חוזר מעט יותר.
  const weight = (L) => { const p = d.progress[L.id]; const tot = p.correct + p.wrong; return 1 + 4 * (tot ? p.wrong / tot : 0) + (4 - p.stars) * 0.5 + Math.min(3, (Date.now() - p.last) / 86400000 / 3); };
  const pickL = () => { const ws = done.map(weight); let r = Math.random() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < done.length; i++) { r -= ws[i]; if (r <= 0) return done[i]; } return done[0]; };
  let n = 0, right = 0;
  const N = 8;
  const nextQ = () => {
    body.innerHTML = '';
    if (n >= N) {
      body.appendChild(bubble(`סיימת תרגול! ${right} מתוך ${N} נכון. אהבתי את ההתמדה שלך!`));
      const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'עוד סבב'; b.onclick = renderPractice;
      const m = document.createElement('button'); m.className = 'btn'; m.textContent = 'למפה'; m.onclick = renderMap;
      const r = document.createElement('div'); r.className = 'row center'; r.append(b, m); body.appendChild(r);
      return;
    }
    const L = pickL();
    const q = generateQuestion(L.id, 1);
    body.insertAdjacentHTML('beforeend', `<div class="qcount">שאלה ${n + 1} מתוך ${N} · <small>${esc(L.title)}</small></div>`);
    body.appendChild(bubble(q.question));
    if (q.visual) body.insertAdjacentHTML('beforeend', `<div class="visual">${math(q.visual).replace(/\n/g, '<br>')}</div>`);
    body.appendChild(answerPad(q, (val) => {
      const ok = checkAnswer(q, val);
      store.record(L.id, ok); n++;
      if (ok) { right++; sfx('good'); toast(pick(PRAISE)); setTimeout(nextQ, 900); }
      else {
        sfx('soft');
        modal(`<div class="big">${avatar()}</div><h2>בוא ננסה ביחד</h2><p>${math(q.explain)}</p><p class="answerline">התשובה: <b>${math(String(q.answer).replace('|', ' ושארית '))}</b></p>`, [['ממשיכים ←', nextQ]]);
        speak('בוא ננסה ביחד. ' + q.explain);
      }
    }));
  };
  nextQ();
}

// ---------- משחקי "לוח הכיתה" ----------
function renderGames() {
  app.innerHTML = '';
  const s = document.createElement('section'); s.className = 'screen games';
  s.appendChild(topbar('משחקים'));
  const list = document.createElement('div'); list.className = 'gamelist';
  GAMES.forEach((g) => {
    const b = document.createElement('button'); b.className = 'gamecard';
    b.innerHTML = `<span class="gicon">${g.icon}</span><b>${esc(g.title)}</b><small>${esc(g.description)}</small>`;
    b.onclick = () => playGame(g);
    list.appendChild(b);
  });
  s.appendChild(list);
  app.appendChild(s);
}
function playGame(g) {
  app.innerHTML = '';
  const s = document.createElement('section'); s.className = 'screen lesson';
  s.appendChild(topbar(g.title, renderGames));
  const body = document.createElement('div'); body.className = 'stagebody'; s.appendChild(body);
  app.appendChild(s);
  runSteps(body, g.rounds, () => {
    body.innerHTML = '';
    sfx('star');
    body.appendChild(bubble(`סיימת את "${g.title}"! כל הכבוד על המאמץ.`));
    const r = document.createElement('div'); r.className = 'row center';
    const a = document.createElement('button'); a.className = 'btn primary'; a.textContent = 'שוב'; a.onclick = () => playGame(g);
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'למשחקים'; b.onclick = renderGames;
    r.append(a, b); body.appendChild(r);
  });
}

// ---------- כניסת הורים: שאלת חשבון למבוגר או לחיצה ארוכה 3 שניות ----------
function parentGate(btn) {
  let timer = null;
  btn.addEventListener('pointerdown', () => { timer = setTimeout(() => { timer = null; btn.dataset.long = '1'; renderParents(); }, 3000); });
  const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  btn.addEventListener('pointerup', cancel); btn.addEventListener('pointerleave', cancel);
  btn.addEventListener('click', () => {
    if (btn.dataset.long) return;
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    const m = modal(`<h2>כניסה להורים</h2><p>כמה זה <bdi dir="ltr">${a} × ${b}</bdi>?</p><input class="gate" inputmode="numeric" aria-label="תשובה" /><p class="hint">או: לחיצה ארוכה של 3 שניות על כפתור ההורים.</p>`, [
      ['כניסה', () => { if (Number(m.querySelector('.gate').value) === a * b) renderParents(); else toast('התשובה לא נכונה', 'soft'); }],
      ['ביטול', null, 'btn ghostbtn']
    ]);
    setTimeout(() => m.querySelector('.gate').focus(), 50);
  });
}

function renderParents() {
  stop(); app.innerHTML = '';
  const d = store.get(); const st = d.settings;
  const s = document.createElement('section'); s.className = 'screen parents';
  s.appendChild(topbar('אזור הורים ומורים'));
  const fmt = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} ד'` : `${Math.floor(m / 60)} ש' ${m % 60} ד'`; };
  const rows = LESSONS.map((L) => {
    const p = d.progress[L.id] || { correct: 0, wrong: 0, timeMs: 0, stars: 0, done: false };
    const tot = p.correct + p.wrong; const pct = tot ? Math.round((100 * p.correct) / tot) : null;
    const weak = tot >= 3 && pct < 65;
    return `<tr class="${weak ? 'weak' : ''}"><td>${L.id}</td><td>${esc(L.title)}</td><td>${p.done ? '⭐'.repeat(p.stars) : '—'}</td><td>${pct == null ? '—' : pct + '%'}</td><td>${tot}</td><td>${fmt(p.timeMs)}</td><td>${weak ? '⚠️ לחזק' : pct != null && pct >= 85 ? '✅' : ''}</td></tr>`;
  }).join('');
  const weakList = LESSONS.filter((L) => { const p = d.progress[L.id]; if (!p) return false; const t = p.correct + p.wrong; return t >= 3 && p.correct / t < 0.65; }).map((L) => L.title);
  s.insertAdjacentHTML('beforeend', `<div class="pcard"><h2>סיכום</h2>
    <p>זמן תרגול כולל: <b>${fmt(d.totalMs)}</b> · תחנות שהושלמו: <b>${LESSONS.filter((L) => d.progress[L.id] && d.progress[L.id].done).length} / 18</b> · כוכבים: <b>${store.totalStars()}</b></p>
    <p>${weakList.length ? 'דורש חיזוק: <b>' + weakList.map(esc).join(', ') + '</b>' : 'אין כרגע מערכים שדורשים חיזוק.'}</p>
    <p class="hint">קול עברי במכשיר: ${hasHebrewVoice() ? '✅ זמין' : '⚠️ לא נמצא – האפליקציה עובדת בלי הקראה. באייפון: הגדרות ← נגישות ← תוכן מוקרא ← קולות ← עברית.'}</p></div>
    <div class="pcard"><h2>התקדמות לפי מערך</h2><div class="tablewrap"><table><thead><tr><th>#</th><th>מערך</th><th>כוכבים</th><th>הצלחה</th><th>תשובות</th><th>זמן</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <div class="pcard settings"><h2>הגדרות</h2>
      <label><input type="checkbox" data-k="sound" ${st.sound ? 'checked' : ''}> צלילים</label>
      <label><input type="checkbox" data-k="speech" ${st.speech ? 'checked' : ''}> הקראה קולית</label>
      <label><input type="checkbox" data-k="autoRead" ${st.autoRead ? 'checked' : ''}> הקראה אוטומטית של כל הוראה</label>
      <label><input type="checkbox" data-k="motion" ${st.motion ? 'checked' : ''}> אנימציות</label>
      <label><input type="checkbox" data-k="unlockAll" ${st.unlockAll ? 'checked' : ''}> פתח את כל התחנות</label>
      <label>משך מפגש: <select data-k="sessionMin">${[10, 15, 20, 25, 30, 40].map((m) => `<option ${m === st.sessionMin ? 'selected' : ''} value="${m}">${m} דקות</option>`).join('')}</select></label>
      <div class="row"><button class="btn ghostbtn" data-act="profile">שינוי דמות וכינוי</button><button class="btn danger" data-act="reset">איפוס התקדמות</button></div>
    </div>
    <div class="pcard"><h2>פרטיות</h2><p>אין פרסומות, אין רכישות, אין קישורים החוצה ואין איסוף מידע. כל ההתקדמות נשמרת רק במכשיר הזה.</p></div>`);
  s.querySelectorAll('[data-k]').forEach((inp) => inp.addEventListener('change', () => {
    const k = inp.dataset.k;
    st[k] = inp.type === 'checkbox' ? inp.checked : Number(inp.value);
    if (k === 'sessionMin') { sessionStart = Date.now(); breakShown = false; }
    save(); applySettings();
  }));
  s.querySelector('[data-act=reset]').onclick = () => modal('<h2>לאפס את כל ההתקדמות?</h2><p>הכוכבים, המדבקות וההיסטוריה יימחקו מהמכשיר. אי אפשר לבטל.</p>', [['כן, לאפס', () => { store.reset(); renderWelcome(); }, 'btn danger'], ['ביטול', null, 'btn ghostbtn']]);
  s.querySelector('[data-act=profile]').onclick = renderWelcome;
  app.appendChild(s);
}

// ---------- אתחול ----------
async function boot() {
  applySettings();
  try {
    const [l, g] = await Promise.all([fetch('src/content/lessons.json').then((r) => r.json()), fetch('src/content/games.json').then((r) => r.json())]);
    LESSONS = l; GAMES = g;
  } catch (e) {
    app.innerHTML = '<p class="error">לא הצלחתי לטעון את התוכן. נסה לרענן.</p>';
    return;
  }
  if (store.get().profile) renderMap(); else renderWelcome();
  // לבדיקות אוטומטיות
  window.__heshbon = { LESSONS, GAMES, store, renderLesson, renderMap, renderParents };
}
boot();

// בפיתוח (localhost) בלי Service Worker כדי לראות שינויים מיד. ב-127.0.0.1 ובאתר החי – עם.
if ('serviceWorker' in navigator && location.protocol !== 'file:' && location.hostname !== 'localhost') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
