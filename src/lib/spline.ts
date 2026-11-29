import { CatmullRomCurve3, Vector3 } from 'three';

export interface Waypoint {
  pos: Vector3;
}

/**
 * Generates a centripetal CatmullRomCurve3 from waypoints for smooth camera flythroughs.
 */
export function buildCurve(waypoints: Waypoint[]): CatmullRomCurve3 {
  const points = waypoints.map((w) => w.pos);
  return new CatmullRomCurve3(points, false, 'centripetal', 0.5);
}
