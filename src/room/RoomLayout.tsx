import { Outlet } from "react-router";
import { RoomScene } from "./RoomScene";

/**
 * The room stays mounted while a feature sheet is open, so closing the sheet
 * returns to the same room view.
 */
export function RoomLayout() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-neutral-950">
      <RoomScene />
      <Outlet />
    </div>
  );
}
