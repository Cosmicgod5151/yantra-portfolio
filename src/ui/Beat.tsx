// A block of words that belongs to a stretch of the marble's path. While the marble is between
// from and to (0 to 1 along the station), the words stand still on screen; then they scroll away.
import type { CSSProperties, ReactNode } from "react";

interface Props {
  from: number;
  to: number;
  /** How long the words stand still, in screen heights of scrolling. */
  hold?: number;
  /** "below": the words stand on the ground in front of the scene. Give style={grid(...)} so they share its grid. */
  side?: "left" | "right" | "middle" | "below";
  className?: string;
  style?: Record<string, string>;
  children?: ReactNode;
}

export function Beat({ from, to, hold = 0.6, side = "left", className = "", style, children }: Props) {
  return (
    <div className={`beat ${side} ${className}`} data-from={from} data-to={to} style={{ ...style, "--hold": hold } as CSSProperties}>
      <div className="beat-stay">{children}</div>
    </div>
  );
}
/** Scrolling with no words, so the machine can be watched. */
export const Gap = ({ hold = 0.6 }: { hold?: number }) => <div className="gap" style={{ "--hold": hold } as CSSProperties} aria-hidden="true" />;
