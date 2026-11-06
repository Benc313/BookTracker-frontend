import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useNavigate } from "react-router";
import { ROOM_VIEWS, type Hotspot, type RoomView } from "./roomConfig";

const START_INDEX = 1;
const SWIPE_THRESHOLD_PX = 44;

/**
 * Every overlay in the app (feature `<Sheet>` and the book detail dialog) is a
 * modal dialog. Checking this one selector keeps the room from stealing arrow
 * keys no matter which overlay is on top.
 */
const OPEN_OVERLAY_SELECTOR = '[role="dialog"][aria-modal="true"]';

function hasOpenOverlay(): boolean {
  return document.querySelector(OPEN_OVERLAY_SELECTOR) !== null;
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function RoomPanel({
  view,
  active,
  debug,
  onHotspot,
}: {
  view: RoomView;
  active: boolean;
  debug: boolean;
  onHotspot: (hotspot: Hotspot) => void;
}) {
  return (
    <section
      data-testid={`room-view-${view.id}`}
      data-active={active ? "true" : "false"}
      aria-label={`${view.id} room view`}
      inert={!active}
      className="relative h-full shrink-0"
      style={{ width: `${100 / ROOM_VIEWS.length}%` }}
    >
      <img
        src={view.background}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />
      {view.hotspots.map((hotspot) => (
        <button
          key={hotspot.id}
          type="button"
          aria-label={hotspot.label}
          title={hotspot.label}
          tabIndex={active ? 0 : -1}
          onClick={() => onHotspot(hotspot)}
          className={[
            "absolute rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600",
            debug
              ? "border-2 border-dashed border-red-600 bg-red-500/15"
              : "bg-transparent",
          ].join(" ")}
          style={{
            left: `${hotspot.rect.x}%`,
            top: `${hotspot.rect.y}%`,
            width: `${hotspot.rect.w}%`,
            height: `${hotspot.rect.h}%`,
          }}
        >
          {debug ? (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-red-700">
              {hotspot.id}
            </span>
          ) : null}
        </button>
      ))}
    </section>
  );
}

export function RoomScene() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(START_INDEX);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  const debug = useMemo(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return new URLSearchParams(window.location.search).get("debug") === "1";
  }, []);

  const move = useCallback((delta: number) => {
    setIndex((current) =>
      Math.min(ROOM_VIEWS.length - 1, Math.max(0, current + delta)),
    );
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
      }
      // A sheet or detail dialog may be open over the room; never steal arrows
      // from its forms or its own navigation.
      if (hasOpenOverlay()) {
        return;
      }
      if (isTextEntryTarget(event.target)) {
        return;
      }
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (
      Math.abs(dx) < SWIPE_THRESHOLD_PX ||
      Math.abs(dx) <= Math.abs(dy)
    ) {
      return;
    }
    move(dx < 0 ? 1 : -1);
  };

  const openHotspot = (hotspot: Hotspot) => {
    navigate(hotspot.to, { state: { fromRoom: true } });
  };

  return (
    <div className="flex h-dvh w-full items-center justify-center bg-neutral-950">
      <div
        className="relative overflow-hidden bg-neutral-800 shadow-2xl"
        style={{
          width: "min(100vw, calc(100dvh * 9 / 19.5))",
          aspectRatio: "9 / 19.5",
          touchAction: "pan-y",
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStart.current = null;
        }}
        data-testid="room-stage"
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{
            width: `${ROOM_VIEWS.length * 100}%`,
            transform: `translateX(-${index * (100 / ROOM_VIEWS.length)}%)`,
          }}
        >
          {ROOM_VIEWS.map((view, viewIndex) => (
            <RoomPanel
              key={view.id}
              view={view}
              active={viewIndex === index}
              debug={debug}
              onHotspot={openHotspot}
            />
          ))}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-neutral-950/55 px-3 py-3 backdrop-blur-[1px]">
          <button
            type="button"
            aria-label="Previous room view"
            disabled={index === 0}
            onClick={() => move(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl text-neutral-900 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            ‹
          </button>

          <div className="flex items-center gap-2" aria-label="Room position">
            {ROOM_VIEWS.map((view, viewIndex) => (
              <button
                key={view.id}
                type="button"
                aria-label={`Go to ${view.id} view`}
                aria-current={viewIndex === index ? "true" : undefined}
                onClick={() => setIndex(viewIndex)}
                className={[
                  "h-2.5 w-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400",
                  viewIndex === index ? "bg-amber-300" : "bg-white/40",
                ].join(" ")}
              />
            ))}
          </div>

          <button
            type="button"
            aria-label="Next room view"
            disabled={index === ROOM_VIEWS.length - 1}
            onClick={() => move(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl text-neutral-900 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            ›
          </button>
        </div>

        {debug ? (
          <p className="absolute left-2 top-2 rounded bg-red-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
            Hotspot debug
          </p>
        ) : null}
      </div>
    </div>
  );
}
