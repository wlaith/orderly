import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from './Icon';

export interface MenuItem {
  label: string;
  icon: IconName;
  onSelect: () => void;
  /** Leave the menu open after selecting (default: it closes). */
  keepOpen?: boolean;
}

export interface MenuTrigger {
  ref: Ref<HTMLButtonElement>;
  open: boolean;
  props: {
    onClick: () => void;
    'aria-haspopup': 'menu';
    'aria-expanded': boolean;
    'aria-label': string;
  };
}

const GAP = 6;
const PAD = 8;

type Side = 'bottom' | 'top' | 'left' | 'right';
interface Placed {
  left: number;
  top: number;
  maxHeight?: number;
}

// Standard collision handling (as in Floating UI and Radix): measure the real
// menu, try below, then above, then beside; slide along the edge so it stays
// inside the viewport; if nothing fits, use the roomier vertical side and scroll.
function place(a: DOMRect, w: number, h: number): Placed {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clampX = (x: number) => Math.max(PAD, Math.min(x, vw - PAD - w));
  const clampY = (y: number) => Math.max(PAD, Math.min(y, vh - PAD - h));
  const room: Record<Side, number> = {
    bottom: vh - a.bottom - GAP - PAD,
    top: a.top - GAP - PAD,
    left: a.left - GAP - PAD,
    right: vw - a.right - GAP - PAD,
  };
  const fits = (s: Side) =>
    s === 'bottom' || s === 'top' ? room[s] >= h : room[s] >= w && vh - 2 * PAD >= h;
  const side = (['bottom', 'top', 'left', 'right'] as Side[]).find(fits);
  if (side === 'bottom') return { left: clampX(a.right - w), top: a.bottom + GAP };
  if (side === 'top') return { left: clampX(a.right - w), top: a.top - GAP - h };
  if (side === 'left') return { left: a.left - GAP - w, top: clampY(a.top + a.height / 2 - h / 2) };
  if (side === 'right') return { left: a.right + GAP, top: clampY(a.top + a.height / 2 - h / 2) };
  const below = room.bottom >= room.top;
  const maxHeight = Math.max(96, below ? room.bottom : room.top);
  return {
    left: clampX(a.right - w),
    top: below ? a.bottom + GAP : a.top - GAP - Math.min(h, maxHeight),
    maxHeight,
  };
}

/**
 * Shared dropdown menu. The caller draws the trigger button and spreads
 * `props` and `ref` onto it; the menu is portaled to <body>, placed beside the
 * trigger with collision handling, and supports full keyboard navigation.
 */
export function Menu({
  label,
  items,
  header,
  width = 240,
  trigger,
}: {
  label: string;
  items: MenuItem[];
  header?: ReactNode;
  width?: number;
  trigger: (t: MenuTrigger) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<Placed | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    setAt(null);
  };

  useLayoutEffect(() => {
    if (!open || !menu.current || !btn.current) return;
    const { offsetWidth: w, offsetHeight: h } = menu.current;
    setAt(place(btn.current.getBoundingClientRect(), w, h));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const shut = () => {
      setOpen(false);
      setAt(null);
    };
    const out = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!menu.current?.contains(n) && !btn.current?.contains(n)) shut();
    };
    const key = (e: KeyboardEvent) => {
      const els = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? []);
      const i = els.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'Escape') {
        shut();
        btn.current?.focus();
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        els[(i + 1) % els.length]?.focus();
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        els[(i - 1 + els.length) % els.length]?.focus();
      }
      if (e.key === 'Home') {
        e.preventDefault();
        els[0]?.focus();
      }
      if (e.key === 'End') {
        e.preventDefault();
        els[els.length - 1]?.focus();
      }
      if (e.key === 'Tab') shut();
    };
    const onScroll = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) shut();
    };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', shut);
    return () => {
      document.removeEventListener('pointerdown', out);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', shut);
    };
  }, [open]);

  // Focus the first item once the menu has been placed and is visible.
  useEffect(() => {
    if (at) menu.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
  }, [at]);

  return (
    <>
      {trigger({
        ref: btn,
        open,
        props: {
          onClick: () => (open ? close() : setOpen(true)),
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          'aria-label': label,
        },
      })}
      {open &&
        createPortal(
          // Portaled to body: rows animate with transforms, which would otherwise become the containing block for fixed positioning.
          <div
            ref={menu}
            role="menu"
            aria-label={label}
            style={{
              position: 'fixed',
              width,
              left: at?.left ?? 0,
              top: at?.top ?? 0,
              maxHeight: at?.maxHeight,
              visibility: at ? 'visible' : 'hidden',
            }}
            className={`menu-pop z-50 overflow-y-auto rounded-[14px] bg-white p-1.5 text-ink ${at ? 'fade-in' : ''}`}
          >
            {header && (
              <>
                <div className="px-3 pb-2.5 pt-2">{header}</div>
                <div className="mx-3 mb-1 h-px bg-line" />
              </>
            )}
            {items.map((it) => (
              <button
                key={it.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  if (!it.keepOpen) close();
                  it.onSelect();
                }}
                className="flex min-h-touch w-full items-center gap-2.5 rounded-[9px] px-3 text-left text-[15px] outline-none hover:bg-ink/[0.05] focus-visible:bg-ink/[0.06]"
              >
                <Icon name={it.icon} size={18} bare />
                {it.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
