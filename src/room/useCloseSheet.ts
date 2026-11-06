import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

function hasFromRoomState(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    (state as { fromRoom?: unknown }).fromRoom === true
  );
}

/**
 * Closing a feature sheet returns to the room. When the sheet was opened from
 * a hotspot we go back in history (so browser back/forward stays coherent);
 * a direct visit/bookmark replaces the entry with the room instead.
 */
export function useCloseSheet() {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(() => {
    if (hasFromRoomState(location.state)) {
      navigate(-1);
    } else {
      navigate("/", { replace: true });
    }
  }, [navigate, location.state]);
}
