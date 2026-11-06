/**
 * The single source of truth for room art and hotspots.
 *
 * DESIGNER NOTES
 * --------------
 * 1. Drop the finished artwork into `public/room/` and point `background` at
 *    it (for example `/room/left.webp`). The image is drawn edge-to-edge
 *    inside the 9:19.5 portrait stage, so export it at that ratio to avoid
 *    letterboxing inside the stage.
 * 2. `rect` values are percentages of the stage (0-100), not pixels:
 *    `x`/`y` are the top-left corner, `w`/`h` the size. Use `?debug=1` on the
 *    app URL to outline every hotspot, then nudge the numbers here until the
 *    outlines sit on the furniture. Nothing else needs to change.
 * 3. `to` is the feature route opened when the hotspot is tapped. Keep the
 *    `id` stable; tests and analytics use it.
 */
export type RoomViewId = "left" | "middle" | "right";

export interface HotspotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Hotspot {
  id: string;
  label: string;
  to: string;
  rect: HotspotRect;
}

export interface RoomView {
  id: RoomViewId;
  background: string;
  hotspots: Hotspot[];
}

export const ROOM_VIEWS: RoomView[] = [
  {
    id: "left",
    background: "/room/left.svg",
    hotspots: [
      {
        id: "bookshelf",
        label: "Bookshelf",
        to: "/shelf",
        rect: { x: 7, y: 18, w: 47, h: 34 },
      },
      {
        id: "trophies",
        label: "Trophy cabinet",
        to: "/trophies",
        rect: { x: 60, y: 53, w: 31, h: 29 },
      },
    ],
  },
  {
    id: "middle",
    background: "/room/middle.svg",
    hotspots: [
      {
        id: "desk",
        label: "Reading desk",
        to: "/read",
        rect: { x: 18, y: 56, w: 60, h: 18 },
      },
      {
        id: "phone",
        label: "Phone",
        to: "/friends",
        rect: { x: 68, y: 26, w: 12, h: 10 },
      },
      {
        id: "mirror",
        label: "Mirror",
        to: "/avatar",
        rect: { x: 8, y: 19, w: 21, h: 17 },
      },
    ],
  },
  {
    id: "right",
    background: "/room/right.svg",
    hotspots: [
      {
        id: "calendar",
        label: "Calendar",
        to: "/stats",
        rect: { x: 8, y: 11, w: 32, h: 16 },
      },
      {
        id: "laptop",
        label: "Laptop",
        to: "/settings",
        rect: { x: 42, y: 55, w: 44, h: 14 },
      },
    ],
  },
];
