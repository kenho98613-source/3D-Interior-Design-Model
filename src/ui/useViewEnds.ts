import { useEffect, useState } from 'react';
import type { Axis } from '../interior/geometry';
import { cameraPoseRef } from '../store/useModelStore';

export interface ViewEnds {
  /** True when a slider has to grow to the left, for its thumb to move with the thing on screen */
  readonly mirrored: boolean;
  /** Name and arrow of the low and the high end of the axis, as the user sees them now */
  readonly start: ViewEnd;
  readonly end: ViewEnd;
}

export interface ViewEnd {
  readonly name: string;
  readonly arrow: 'left' | 'right' | 'up' | 'down';
}

const LEFT: ViewEnd = { name: '左邊', arrow: 'left' };
const RIGHT: ViewEnd = { name: '右邊', arrow: 'right' };
const UP: ViewEnd = { name: '上邊', arrow: 'up' };
const DOWN: ViewEnd = { name: '下邊', arrow: 'down' };
const FAR: ViewEnd = { name: '遠端', arrow: 'up' };
const NEAR: ViewEnd = { name: '近端', arrow: 'down' };

const POLL_MS = 200;

/** Quarter turns of the camera from north-up: 0 looks north, 1 west, 2 south, 3 east */
const quarterOf = (yaw: number) => ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4;

/** Ends of a plan axis seen from a camera turned by `quarter` */
export function viewEnds(axis: Axis, quarter: number, fromAbove: boolean): ViewEnds {
  // Seen from the south or north X runs sideways, from the east or west Z does
  const sideways = (axis === 'x') === (quarter % 2 === 0);
  const mirrored = axis === 'x' ? quarter === 2 || quarter === 3 : quarter === 1 || quarter === 2;
  const [low, high] = sideways ? [LEFT, RIGHT] : fromAbove ? [UP, DOWN] : [FAR, NEAR];
  return mirrored ? { mirrored, start: high, end: low } : { mirrored, start: low, end: high };
}

/** How the ends of both plan axes look on screen, updated when the view turns */
export function useViewEnds(): (axis: Axis) => ViewEnds {
  const read = () => {
    const { yaw, mode } = cameraPoseRef.current;
    return mode === '2d' ? -1 : quarterOf(yaw);
  };
  const [view, setView] = useState(read);
  // The camera moves without rendering React, so look at it now and then
  useEffect(() => {
    const timer = window.setInterval(() => setView(read()), POLL_MS);
    return () => window.clearInterval(timer);
  }, []);
  return (axis) => viewEnds(axis, Math.max(0, view), view === -1);
}
