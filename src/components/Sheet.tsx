import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  headerExtra?: ReactNode;
}

/**
 * Full-height overlay used by every feature route. It sits above the still
 * mounted room, closes on Escape or a downward swipe on its header, and keeps
 * its own scroll area.
 */
export function Sheet({ title, onClose, children, headerExtra }: SheetProps) {
  const pointerStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      // A nested detail dialog owns Escape while it is open.
      if (document.querySelector('[data-detail-open="true"]')) {
        return;
      }
      onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    pointerStart.current = event.clientY;
  };

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (pointerStart.current === null) {
      return;
    }
    setDragY(Math.max(0, event.clientY - pointerStart.current));
  };

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    setDragY(0);
    if (start !== null && event.clientY - start > 70) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="sheet-enter fixed inset-0 z-40 flex flex-col bg-[#f7f2e8] text-stone-900"
      style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
    >
      <header
        className="shrink-0 touch-none border-b border-stone-300/70 bg-[#f7f2e8] px-4 pb-2 pt-2"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={() => {
          pointerStart.current = null;
          setDragY(0);
        }}
      >
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-stone-300" />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold">{title}</h1>
            {headerExtra}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl leading-none text-stone-600 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
          >
            ×
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </div>
    </div>
  );
}
