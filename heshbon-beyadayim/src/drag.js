// גרירה במגע ובעכבר + לחיצה כחלופה נגישה.
// item: האלמנט שנגרר. root: גבול הווידג'ט. zones: אלמנטים עם data-zone.
// opts.tapTarget(item) -> zone להעברה בלחיצה. opts.accept(zone,item) -> boolean. opts.onMove()
export function movable(item, root, opts = {}) {
  item.classList.add('movable');
  item.setAttribute('role', 'button');
  item.tabIndex = 0;
  let start = null, ghost = null, moved = false, pid = null;

  const moveTo = (zone) => {
    if (!zone || zone === item.parentElement) return false;
    if (opts.accept && !opts.accept(zone, item)) return false;
    zone.appendChild(item);
    item.classList.remove('pop'); void item.offsetWidth; item.classList.add('pop');
    opts.onMove && opts.onMove(item, zone);
    return true;
  };

  item.addEventListener('pointerdown', (e) => {
    if (item.dataset.locked === '1') return;
    e.preventDefault();
    pid = e.pointerId;
    start = { x: e.clientX, y: e.clientY };
    moved = false;
    try { item.setPointerCapture(pid); } catch (_) {}
  });
  item.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== pid) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) > 8) {
      moved = true;
      const r = item.getBoundingClientRect();
      ghost = item.cloneNode(true);
      ghost.classList.add('ghost');
      ghost.style.width = r.width + 'px';
      ghost.style.height = r.height + 'px';
      document.body.appendChild(ghost);
      item.classList.add('dragging');
    }
    if (moved && ghost) {
      ghost.style.left = (e.clientX - ghost.offsetWidth / 2) + 'px';
      ghost.style.top = (e.clientY - ghost.offsetHeight / 2) + 'px';
      const z = zoneAt(e.clientX, e.clientY, root);
      root.querySelectorAll('.zone.over').forEach((n) => n !== z && n.classList.remove('over'));
      if (z) z.classList.add('over');
    }
  });
  const end = (e) => {
    if (!start || e.pointerId !== pid) return;
    const wasMoved = moved;
    start = null;
    root.querySelectorAll('.zone.over').forEach((n) => n.classList.remove('over'));
    if (ghost) { ghost.remove(); ghost = null; }
    item.classList.remove('dragging');
    if (wasMoved) {
      if (e.type === 'pointerup') moveTo(zoneAt(e.clientX, e.clientY, root));
    } else if (e.type === 'pointerup' && opts.tapTarget) {
      moveTo(opts.tapTarget(item));
    }
  };
  item.addEventListener('pointerup', end);
  item.addEventListener('pointercancel', end);
  item.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && opts.tapTarget && item.dataset.locked !== '1') { e.preventDefault(); moveTo(opts.tapTarget(item)); }
  });
  return { moveTo };
}

function zoneAt(x, y, root) {
  const el = document.elementFromPoint(x, y);
  const z = el && el.closest('[data-zone]');
  return z && root.contains(z) ? z : null;
}
