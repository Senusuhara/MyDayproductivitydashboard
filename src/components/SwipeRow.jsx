import { useRef, useState } from 'react';

const TRIGGER_PX = 84;
const MAX_PX = 130;

/**
 * Row that can be dragged sideways. `right` and `left` are
 * { icon, label, className, run } for each direction, or null to block it.
 * Vertical movement stays with the page (touch-action: pan-y).
 */
export default function SwipeRow({ right, left, children }) {
  const [offset, setOffset] = useState(0);
  const drag = useRef(null);
  const swiped = useRef(false);

  const onPointerDown = (e) => {
    swiped.current = false;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, active: false, dx: 0 };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.active) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.active = true;
      swiped.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const allowed = dx > 0 ? right : left;
    d.dx = allowed ? Math.max(-MAX_PX, Math.min(MAX_PX, dx)) : 0;
    setOffset(d.dx);
  };

  const finish = (shouldRun) => {
    const dx = drag.current?.dx || 0;
    drag.current = null;
    setOffset(0);
    // Touch swipes often send no click at all; don't let the flag swallow a later one.
    setTimeout(() => {
      swiped.current = false;
    }, 50);
    if (shouldRun && Math.abs(dx) >= TRIGGER_PX) (dx > 0 ? right : left).run();
  };

  const action = offset > 0 ? right : left;
  return (
    <div className="myday-swipe">
      {offset !== 0 && (
        <div
          className={`myday-swipe-action ${action.className}${Math.abs(offset) >= TRIGGER_PX ? ' is-armed' : ''}`}
          style={{ justifyContent: offset > 0 ? 'flex-start' : 'flex-end' }}
        >
          {action.icon} {action.label}
        </div>
      )}
      <div
        className="myday-swipe-content"
        style={{ transform: `translateX(${offset}px)`, transition: drag.current?.active ? 'none' : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        onClickCapture={(e) => {
          // The tap that ends a swipe must not also press what is under the finger.
          if (swiped.current) {
            e.preventDefault();
            e.stopPropagation();
            swiped.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
