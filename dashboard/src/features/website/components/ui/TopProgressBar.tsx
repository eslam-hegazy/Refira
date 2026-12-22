import { useEffect, useRef, useState } from 'react';
import { subscribeToNetworkActivity } from '../../services/api/client';

/**
 * Slim gold progress bar at the very top of the viewport.
 * Automatically appears whenever ANY API request (fetch or send) is in flight.
 */
export function TopProgressBar() {
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);

  useEffect(() => {
    return subscribeToNetworkActivity((inFlight) => {
      if (inFlight > 0) {
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
        setActive(true);
        setProgress((p) => (p === 0 || p === 100 ? 8 : p));
        if (!timer.current) {
          timer.current = window.setInterval(() => {
            setProgress((p) => (p < 90 ? p + (90 - p) * 0.12 : p));
          }, 200);
        }
      } else {
        if (timer.current) {
          window.clearInterval(timer.current);
          timer.current = null;
        }
        setProgress(100);
        hideTimer.current = window.setTimeout(() => {
          setActive(false);
          setProgress(0);
        }, 300);
      }
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[100] h-[3px] pointer-events-none transition-opacity duration-300"
      style={{ opacity: active ? 1 : 0 }}
    >
      <div
        className="h-full bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.7)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
