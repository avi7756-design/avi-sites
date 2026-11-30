// ספריית חפצים וירטואליים. כל וידג'ט: (root, params, emit) => () => state
import { movable } from './drag.js';
import { sfx } from './sound.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const count = (zone, sel = '.tok') => zone.querySelectorAll(sel).length;

export const widgets = {
  // ---- אבנים + כרטיסי ספרות ----
  count(root, p, emit) {
    const tray = h('div', 'zone tray', '<span class="zlabel">ערימה</span>'); tray.dataset.zone = 'tray';
    const box = h('div', 'zone box', '<span class="zlabel">📦 קופסה</span>'); box.dataset.zone = 'box';
    root.append(tray, box);
    let card = null;
    for (let i = 0; i < (p.stones || 5); i++) {
      const s = h('div', 'tok stone'); s.setAttribute('aria-label', 'אבן');
      tray.appendChild(s);
      movable(s, root, { tapTarget: (it) => it.parentElement === tray ? box : tray, onMove: () => { sfx('tick'); emit(); } });
    }
    if (p.cards) {
      const cards = h('div', 'cards ltr');
      for (let d = 0; d <= Math.max(5, p.stones || 5); d++) {
        const b = h('button', 'card', String(d));
        b.onclick = () => { card = d; cards.querySelectorAll('.card').forEach((c) => c.classList.toggle('sel', c === b)); sfx('tick'); emit(); };
        cards.appendChild(b);
      }
      root.appendChild(cards);
    }
    return () => ({ inBox: count(box), card });
  },

  // ---- כוסות וקוביות: התאמה אחד לאחד ----
  match(root, p, emit) {
    const cupsRow = h('div', 'row cups');
    const cups = [];
    for (let i = 0; i < p.cups; i++) { const c = h('div', 'zone cup', '<span class="cupicon">🥤</span>'); c.dataset.zone = 'cup'; cups.push(c); cupsRow.appendChild(c); }
    const tray = h('div', 'zone tray', '<span class="zlabel">קוביות</span>'); tray.dataset.zone = 'tray';
    root.append(cupsRow, tray);
    const accept = (z) => z === tray || count(z) === 0;
    for (let i = 0; i < p.cubes; i++) {
      const c = h('div', 'tok cube'); c.setAttribute('aria-label', 'קובייה');
      (p.keep ? cups[i] : tray).appendChild(c);
      movable(c, root, { accept, tapTarget: (it) => it.parentElement === tray ? cups.find((z) => count(z) === 0) : tray, onMove: () => { sfx('tick'); emit(); } });
    }
    return () => { const matched = cups.filter((z) => count(z) === 1).length; return { matched, emptyCups: p.cups - matched, left: count(tray) }; };
  },

  // ---- מה מתחבא ביד ----
  hide(root, p, emit) {
    const out = h('div', 'zone tray', '<span class="zlabel">בחוץ</span>'); out.dataset.zone = 'out';
    const hand = h('div', 'zone handzone', '<span class="zlabel">מתחת ליד</span>'); hand.dataset.zone = 'hand';
    const cover = h('div', 'handcover', '✋');
    hand.appendChild(cover);
    let revealed = false;
    const btn = h('button', 'btn small', 'הרם את היד');
    btn.onclick = () => { revealed = !revealed; hand.classList.toggle('revealed', revealed); btn.textContent = revealed ? 'הורד את היד' : 'הרם את היד'; sfx('tick'); emit(); };
    root.append(out, hand, h('div', 'center').appendChild(btn).parentElement);
    for (let i = 0; i < p.total; i++) {
      const s = h('div', 'tok stone');
      (i < (p.hidden || 0) ? hand : out).appendChild(s);
      if (p.locked) s.dataset.locked = '1';
      movable(s, root, { tapTarget: (it) => it.parentElement === out ? hand : out, onMove: () => { sfx('tick'); emit(); } });
    }
    return () => ({ hidden: count(hand), outside: count(out), revealed });
  },

  // ---- ציר מספרים עם דמות שקופצת ----
  numberline(root, p, emit) {
    const max = p.max || 10;
    let pos = p.start || 0, busy = false;
    const wrap = h('div', 'nline ltr');
    const hopper = h('div', 'hopper', p.avatar || '🐸');
    const ticks = [];
    for (let i = 0; i <= max; i++) {
      const t = h('button', 'tick', `<span>${i}</span>`);
      t.setAttribute('aria-label', `מספר ${i}`);
      t.onclick = () => hopTo(i);
      ticks.push(t); wrap.appendChild(t);
    }
    wrap.appendChild(hopper);
    const ctr = h('div', 'row center');
    const back = h('button', 'btn small', '◀ צעד אחורה'); const fwd = h('button', 'btn small', 'צעד קדימה ▶');
    back.onclick = () => hopTo(pos - 1); fwd.onclick = () => hopTo(pos + 1);
    ctr.dir = 'ltr'; ctr.append(back, fwd);
    root.append(wrap, ctr);
    const place = () => {
      const t = ticks[pos];
      hopper.style.left = (t.offsetLeft + t.offsetWidth / 2) + 'px';
      ticks.forEach((x, i) => x.classList.toggle('on', i === pos));
    };
    requestAnimationFrame(place);
    window.addEventListener('resize', place);
    async function hopTo(target) {
      if (busy || target < 0 || target > max || target === pos) return;
      busy = true;
      const dir = target > pos ? 1 : -1;
      while (pos !== target) {
        pos += dir; hopper.classList.remove('hop'); void hopper.offsetWidth; hopper.classList.add('hop'); place(); sfx('hop');
        await new Promise((r) => setTimeout(r, document.body.classList.contains('nomotion') ? 60 : 320));
      }
      busy = false; emit();
    }
    return () => ({ pos });
  },

  // ---- עוגיות ושתי צלחות ----
  takeaway(root, p, emit) {
    const a = h('div', 'zone plate', '<span class="zlabel">צלחת 1</span>'); a.dataset.zone = 'a';
    const b = h('div', 'zone plate', '<span class="zlabel">צלחת 2</span>'); b.dataset.zone = 'b';
    root.append(h('div', 'row plates').appendChild(a).parentElement);
    root.querySelector('.plates').appendChild(b);
    for (let i = 0; i < p.total; i++) {
      const c = h('div', 'tok emoji', '🍪');
      (i < (p.b || 0) ? b : a).appendChild(c);
      movable(c, root, { tapTarget: (it) => it.parentElement === a ? b : a, onMove: () => { sfx('tick'); emit(); } });
    }
    return () => ({ a: count(a), b: count(b) });
  },

  // ---- מסגרת עשר ----
  tenframe(root, p, emit) {
    const grid = h('div', 'tenframe ltr');
    const cells = [];
    for (let i = 0; i < 10; i++) {
      const c = h('button', 'tcell'); c.setAttribute('aria-label', `משבצת ${i + 1}`);
      if (i < (p.prefill || 0)) c.classList.add('full');
      if (i < (p.locked || 0)) c.classList.add('locked');
      c.onclick = () => { if (c.classList.contains('locked')) return; c.classList.toggle('full'); sfx('tick'); emit(); };
      cells.push(c); grid.appendChild(c);
    }
    root.appendChild(grid);
    return () => { const filled = cells.filter((c) => c.classList.contains('full')).length; return { filled, empty: 10 - filled }; };
  },

  // ---- מקלות וגומייה ----
  bundles(root, p, emit) {
    let bundles = p.bundled ? Math.floor(p.sticks / 10) : 0;
    let loose = p.sticks - bundles * 10;
    const area = h('div', 'sticks');
    const info = h('div', 'info');
    const tie = h('button', 'btn small', '🔗 קשור 10');
    const untie = h('button', 'btn small ghostbtn', 'פתח חבילה');
    const selected = new Set();
    const draw = () => {
      area.innerHTML = '';
      for (let i = 0; i < bundles; i++) { const b = h('div', 'bundle', '<i></i>'.repeat(10) + '<b class="band"></b>'); b.setAttribute('aria-label', 'חבילה של 10'); area.appendChild(b); }
      for (let i = 0; i < loose; i++) {
        const s = h('button', 'stick' + (selected.has(i) ? ' sel' : '')); s.setAttribute('aria-label', 'מקל');
        s.onclick = () => { selected.has(i) ? selected.delete(i) : selected.add(i); sfx('tick'); draw(); };
        area.appendChild(s);
      }
      info.textContent = `נבחרו ${selected.size} מקלות. בחר 10 מקלות ולחץ "קשור 10".`;
      tie.disabled = selected.size !== 10;
      untie.disabled = bundles === 0;
    };
    tie.onclick = () => { if (selected.size !== 10) return; bundles++; loose -= 10; selected.clear(); sfx('good'); draw(); emit(); };
    untie.onclick = () => { if (!bundles) return; bundles--; loose += 10; selected.clear(); draw(); emit(); };
    const pickTen = h('button', 'btn small ghostbtn', 'בחר 10 בשבילי');
    pickTen.onclick = () => { selected.clear(); for (let i = 0; i < Math.min(10, loose); i++) selected.add(i); draw(); };
    root.append(area, info, h('div', 'row center'));
    root.lastChild.append(tie, pickTen, untie);
    draw();
    return () => ({ bundles, loose, total: bundles * 10 + loose });
  },

  // ---- צורות ----
  shapes(root, p, emit) {
    if (p.mode === 'trace') {
      let sides = new Set(), turns = 0, rot = 0;
      const svg = `<svg viewBox="0 0 200 200" class="shapesvg"><g class="rot" style="transform-origin:100px 110px">
        <polygon points="100,25 180,170 20,170" class="shapefill"/>
        ${[[100, 25, 180, 170], [180, 170, 20, 170], [20, 170, 100, 25]].map((s, i) => `<line data-side="${i}" x1="${s[0]}" y1="${s[1]}" x2="${s[2]}" y2="${s[3]}" class="side"/>`).join('')}
      </g></svg>`;
      const box = h('div', 'center', svg);
      const rotBtn = h('button', 'btn small', '↻ סובב');
      root.append(box, h('div', 'center').appendChild(rotBtn).parentElement);
      box.querySelectorAll('.side').forEach((l) => l.addEventListener('click', () => { l.classList.add('found'); sides.add(l.dataset.side); sfx('tick'); emit(); }));
      rotBtn.onclick = () => { rot += 75; turns++; box.querySelector('.rot').style.transform = `rotate(${rot}deg)`; sfx('hop'); emit(); };
      return () => ({ sides: sides.size, turns });
    }
    // find mode
    const polys = {
      tri: '50,10 90,85 10,85', tri2: '15,15 85,50 15,85', tri3: '10,20 90,20 60,85',
      sq: '15,15 85,15 85,85 15,85', rect: '5,30 95,30 95,70 5,70', pent: '50,8 92,40 76,90 24,90 8,40'
    };
    let seed = p.seed || 7; const rr = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const kinds = ['tri', 'tri2', 'tri3', 'tri', 'sq', 'rect', 'pent', 'circle', 'tri2'];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const grid = h('div', 'shapegrid');
    let found = 0; const total = kinds.filter((k) => k.startsWith('tri')).length;
    kinds.forEach((k) => {
      const rot = Math.floor(rr() * 8) * 45;
      const inner = k === 'circle' ? '<circle cx="50" cy="50" r="38" class="shapefill"/>' : `<polygon points="${polys[k]}" class="shapefill"/>`;
      const b = h('button', 'shapebtn', `<svg viewBox="0 0 100 100"><g style="transform:rotate(${rot}deg);transform-origin:50px 50px">${inner}</g></svg>`);
      b.setAttribute('aria-label', 'צורה');
      b.onclick = () => {
        if (b.classList.contains('ok')) return;
        if (k.startsWith('tri')) { b.classList.add('ok'); found++; sfx('good'); emit(); }
        else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); sfx('soft'); }
      };
      grid.appendChild(b);
    });
    root.appendChild(grid);
    return () => ({ found, total, foundAll: found === total });
  },

  // ---- לוח ערך מקום ----
  placevalue(root, p, emit) {
    const v = { h: p.h || 0, t: p.t || 0, u: p.u || 0 };
    const board = h('div', 'pvboard ltr');
    const out = h('div', 'pvnum ltr');
    const cols = [['h', 'מאות', 'pv-h'], ['t', 'עשרות', 'pv-t'], ['u', 'יחידות', 'pv-u']];
    const draw = () => {
      board.querySelectorAll('.pvcol').forEach((c) => {
        const k = c.dataset.k; const body = c.querySelector('.pvbody'); body.innerHTML = '';
        for (let i = 0; i < v[k]; i++) body.appendChild(h('div', 'pvb ' + c.dataset.cls));
        c.querySelector('.pvcount').textContent = v[k];
      });
      out.textContent = String(v.h * 100 + v.t * 10 + v.u);
    };
    cols.forEach(([k, name, cls]) => {
      const c = h('div', 'pvcol', `<div class="pvhead">${name}</div><div class="pvbody"></div><div class="pvcount"></div>`);
      c.dataset.k = k; c.dataset.cls = cls;
      const plus = h('button', 'btn small', '+'); const minus = h('button', 'btn small ghostbtn', '−');
      plus.setAttribute('aria-label', 'הוסף ' + name); minus.setAttribute('aria-label', 'הורד ' + name);
      plus.onclick = () => { if (v[k] < 9) { v[k]++; sfx('tick'); draw(); emit(); } };
      minus.onclick = () => { if (v[k] > 0) { v[k]--; sfx('tick'); draw(); emit(); } };
      const ctr = h('div', 'pvctr'); ctr.append(minus, plus); c.appendChild(ctr);
      board.appendChild(c);
    });
    root.append(board, out);
    draw();
    return () => ({ ...v, value: v.h * 100 + v.t * 10 + v.u });
  },

  // ---- שקיות/צלחות/קבוצות + אזור בודדים ----
  bags(root, p, emit) {
    const k = p.containers;
    const row = h('div', 'row bagsrow');
    const bags = [];
    for (let i = 0; i < k; i++) { const b = h('div', 'zone bag', `<span class="zlabel">${p.container || 'שקית'} ${i + 1}</span>`); b.dataset.zone = 'bag'; bags.push(b); row.appendChild(b); }
    let extra = null;
    if (p.extraZone) { extra = h('div', 'zone extra', `<span class="zlabel">${p.extraZone}</span>`); extra.dataset.zone = 'extra'; row.appendChild(extra); }
    const tray = h('div', 'zone tray', '<span class="zlabel">לחלוקה</span>'); tray.dataset.zone = 'tray';
    root.append(tray, row);
    const each0 = Math.floor(p.items / k);
    const least = () => bags.reduce((m, b) => (count(b) < count(m) ? b : m), bags[0]);
    for (let i = 0; i < p.items; i++) {
      const it = h('div', 'tok emoji', p.item || '🔵');
      let dest = tray;
      if (p.prefilled) {
        const per = p.each || each0;
        dest = i < per * k ? bags[i % k] : (extra || tray);
      }
      dest.appendChild(it);
      movable(it, root, { tapTarget: (x) => x.parentElement === tray ? least() : tray, onMove: () => { sfx('tick'); emit(); } });
    }
    return () => {
      const per = bags.map((b) => count(b));
      const eq = per.every((n) => n === per[0]) && per[0] > 0;
      const left = count(tray);
      return { per, each: eq ? per[0] : -1, left, extra: extra ? count(extra) : 0, fair: eq && left < k };
    };
  },

  // ---- רצועה לשברים ----
  strip(root, p, emit) {
    let parts = 1; const colored = new Set();
    const s = h('div', 'strip ltr');
    const draw = () => {
      s.innerHTML = '';
      for (let i = 0; i < parts; i++) {
        const c = h('button', 'spart' + (colored.has(i) ? ' col' : ''));
        c.setAttribute('aria-label', `חלק ${i + 1}`);
        c.onclick = () => { colored.has(i) ? colored.delete(i) : colored.add(i); sfx('tick'); draw(); emit(); };
        s.appendChild(c);
      }
    };
    const fold = h('button', 'btn small', '📄 קפל לשניים');
    const open = h('button', 'btn small ghostbtn', 'פתח את הרצועה');
    fold.onclick = () => { if (parts >= 8) return; parts *= 2; colored.clear(); s.classList.remove('folding'); void s.offsetWidth; s.classList.add('folding'); sfx('hop'); draw(); emit(); };
    open.onclick = () => { parts = 1; colored.clear(); draw(); emit(); };
    root.append(s, h('div', 'row center'));
    root.lastChild.append(fold, open);
    draw();
    return () => ({ parts, colored: colored.size });
  },

  // ---- חנות ומטבעות ----
  shop(root, p, emit) {
    const counts = (p.cart || p.products.map(() => 0)).slice();
    const shelf = h('div', 'row shelf');
    const cart = h('div', 'cart', '');
    p.products.forEach((pr, i) => {
      const b = h('button', 'product', `<span class="pi">${pr.icon}</span><span>${pr.name}</span><span class="price ltr">${pr.price} ₪</span>`);
      b.onclick = () => { counts[i]++; sfx('tick'); draw(); emit(); };
      shelf.appendChild(b);
    });
    const draw = () => {
      cart.innerHTML = '<span class="zlabel">🛒 עגלה (לחץ להוריד)</span>';
      counts.forEach((n, i) => { for (let j = 0; j < n; j++) { const x = h('button', 'cartitem', p.products[i].icon); x.onclick = () => { counts[i]--; draw(); emit(); }; cart.appendChild(x); } });
    };
    const wallet = h('div', 'zone wallet', '<span class="zlabel">👛 ארנק – גרור לכאן מטבעות</span>'); wallet.dataset.zone = 'wallet';
    const bank = h('div', 'row coinbank');
    const addCoin = (val) => {
      const c = h('div', 'tok coin c' + val, String(val)); c.dataset.v = val; c.setAttribute('aria-label', `מטבע ${val} שקלים`);
      bank.insertBefore(c, bank.children[[1, 2, 5, 10].indexOf(val)] || null);
      movable(c, root, { tapTarget: (it) => it.parentElement === wallet ? removeZone : wallet, accept: (z) => z === wallet || z === removeZone, onMove: (it, z) => { sfx('coin'); if (z === wallet && it._fresh) { it._fresh = false; addCoin(val); } if (z === removeZone) it.remove(); emit(); } });
      c._fresh = true;
    };
    const removeZone = bank; bank.dataset.zone = 'bank';
    [1, 2, 5, 10].forEach(addCoin);
    root.append(shelf, cart, wallet, bank);
    draw();
    return () => {
      const st = { cartTotal: counts.reduce((s, n, i) => s + n * p.products[i].price, 0), paid: [...wallet.querySelectorAll('.coin')].reduce((s, c) => s + Number(c.dataset.v), 0) };
      counts.forEach((n, i) => { st['c' + i] = n; });
      return st;
    };
  },

  // ---- רשת משבצות עם קו חיתוך ----
  grid(root, p, emit) {
    let cut = p.cut || 0;
    const g = h('div', 'cgrid ltr');
    const lab = h('div', 'cutlabels ltr');
    const draw = () => {
      g.innerHTML = '';
      g.style.gridTemplateColumns = Array.from({ length: p.cols }, (_, c) => (c > 0 ? '14px ' : '') + 'var(--cell)').join(' ');
      for (let r = 0; r < p.rows; r++) {
        for (let c = 0; c < p.cols; c++) {
          if (c > 0) {
            const gap = h('button', 'cutgap' + (cut === c ? ' on' : ''));
            gap.setAttribute('aria-label', `חתוך אחרי ${c} עמודות`);
            gap.onclick = () => { cut = cut === c ? 0 : c; sfx('hop'); draw(); emit(); };
            g.appendChild(gap);
          }
          g.appendChild(h('div', 'gcell' + (cut && c >= cut ? ' b' : cut ? ' a' : '')));
        }
      }
      lab.innerHTML = cut ? `<span class="la">${p.rows}×${cut}</span> + <span class="lb">${p.rows}×${p.cols - cut}</span>` : `${p.rows}×${p.cols}`;
    };
    root.append(g, lab);
    draw();
    return () => ({ cut });
  },

  // ---- מלבן מקיסמים + מרצפות ----
  rect(root, p, emit) {
    let w = p.w || 2, hh = p.h || 2; let tiles = new Set();
    const stage = h('div', 'rectstage ltr');
    const draw = () => {
      stage.innerHTML = '';
      stage.style.gridTemplateColumns = `repeat(${w}, var(--rc))`;
      for (let i = 0; i < w * hh; i++) {
        const c = h('button', 'rcell' + (tiles.has(i) || p.fill ? ' tiled' : ''));
        const r = Math.floor(i / w), col = i % w;
        if (r === 0) c.classList.add('ft'); if (r === hh - 1) c.classList.add('fb');
        if (col === 0) c.classList.add('fl'); if (col === w - 1) c.classList.add('fr');
        c.setAttribute('aria-label', 'משבצת');
        c.onclick = () => { if (p.locked && !p.allowTiles) return; tiles.has(i) ? tiles.delete(i) : tiles.add(i); sfx('tick'); draw(); emit(); };
        stage.appendChild(c);
      }
    };
    const mk = (label, fn) => { const b = h('button', 'btn small', label); b.onclick = fn; return b; };
    const ctr = h('div', 'rectctr');
    if (!p.locked) {
      ctr.append(
        h('div', 'rcgroup', '<span>רוחב</span>'), h('div', 'rcgroup', '<span>גובה</span>')
      );
      ctr.children[0].append(mk('−', () => { if (w > 1) { w--; tiles.clear(); draw(); emit(); } }), mk('+', () => { if (w < 8) { w++; tiles.clear(); draw(); emit(); } }));
      ctr.children[1].append(mk('−', () => { if (hh > 1) { hh--; tiles.clear(); draw(); emit(); } }), mk('+', () => { if (hh < 6) { hh++; tiles.clear(); draw(); emit(); } }));
    }
    root.append(h('div', 'center').appendChild(stage).parentElement, ctr);
    draw();
    return () => ({ w, h: hh, tiles: tiles.size, perimeter: 2 * (w + hh), area: w * hh });
  },

  // ---- שני סרגלים: מקבילים ומאונכים ----
  lines(root, p, emit) {
    let angle = p.angle ?? 30, extended = false, corner = false;
    const svgWrap = h('div', 'center');
    const draw = () => {
      const len = extended ? 400 : 110;
      const rad = (-angle * Math.PI) / 180;
      const cx = 160, cy = 150;
      const x1 = cx - Math.cos(rad) * len, y1 = cy - Math.sin(rad) * len, x2 = cx + Math.cos(rad) * len, y2 = cy + Math.sin(rad) * len;
      const bl = extended ? 0 : 50, br = extended ? 320 : 270;
      svgWrap.innerHTML = `<svg viewBox="0 0 320 240" class="linesvg">
        <line x1="${bl}" y1="60" x2="${br}" y2="60" class="ruler blue"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ruler orange"/>
        ${corner ? `<g transform="translate(${cx},${cy}) rotate(${-angle})"><path d="M0,0 L0,-34 L34,-34 L34,0 Z" class="corner"/></g>` : ''}
        <circle cx="${cx}" cy="${cy}" r="6" class="pivot"/></svg>`;
    };
    const mk = (label, fn, cls = 'btn small') => { const b = h('button', cls, label); b.onclick = fn; return b; };
    const ctr = h('div', 'row center');
    ctr.append(
      mk('↺ סובב', () => { angle = (angle + 15) % 180; sfx('tick'); draw(); emit(); }),
      mk('↻ סובב', () => { angle = (angle + 165) % 180; sfx('tick'); draw(); emit(); }),
      mk('↔ הארך', () => { extended = !extended; draw(); emit(); }, 'btn small ghostbtn'),
      mk('📄 פינת דף', () => { corner = !corner; draw(); emit(); }, 'btn small ghostbtn')
    );
    root.append(svgWrap, ctr);
    draw();
    return () => ({ angle, parallel: angle % 180 === 0, perpendicular: angle % 180 === 90, extended });
  }
};

export function mountWidget(type, root, params, onChange) {
  root.innerHTML = '';
  root.className = 'widget w-' + type;
  const fn = widgets[type];
  if (!fn) { root.textContent = 'חסר רכיב: ' + type; return () => ({}); }
  let getState;
  getState = fn(root, params || {}, () => onChange && onChange(getState()));
  return getState;
}
