import { useRef } from "react";

/**
 * Double-click for touch screens. Phones do not reliably send a dblclick event,
 * so this counts two quick taps instead. Works with a mouse as well.
 */
export function useDoubleTap(onDoubleTap: () => void) {
  const lastTap = useRef(0);
  return (e: React.MouseEvent) => {
    if (e.timeStamp - lastTap.current < 350) {
      lastTap.current = 0;
      onDoubleTap();
    } else {
      lastTap.current = e.timeStamp;
    }
  };
}
