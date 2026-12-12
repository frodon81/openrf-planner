/* OpenRF Planner — 2D geometry used by the plan editor and the propagation engine.
   Plan coordinates are metres with the origin in the top-left corner, y pointing down. */

export const EPS = 1e-9;

export function dist(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function segmentLength(a, b) {
  return dist(a, b);
}

export function bboxPoints(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function segmentBBox(a, b) {
  return {
    minX: Math.min(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxX: Math.max(a.x, b.x),
    maxY: Math.max(a.y, b.y),
  };
}

export function bboxIntersects(a, b) {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

/** Returns true when two closed segments properly intersect (touching counts). */
export function segmentsIntersect(p1, p2, q1, q2) {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  if (((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) &&
      ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS))) return true;
  // Collinear and touching cases.
  if (Math.abs(d1) <= EPS && onSegment(q1, q2, p1)) return true;
  if (Math.abs(d2) <= EPS && onSegment(q1, q2, p2)) return true;
  if (Math.abs(d3) <= EPS && onSegment(p1, p2, q1)) return true;
  if (Math.abs(d4) <= EPS && onSegment(p1, p2, q2)) return true;
  return false;
}

function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function onSegment(a, b, p) {
  return p.x >= Math.min(a.x, b.x) - EPS && p.x <= Math.max(a.x, b.x) + EPS &&
         p.y >= Math.min(a.y, b.y) - EPS && p.y <= Math.max(a.y, b.y) + EPS;
}

/** Intersection point of two segments, or null when parallel/not crossing. */
export function segmentIntersection(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: d.x - c.x, y: d.y - c.y };
  const denom = r.x * s.y - r.y * s.x;
  if (Math.abs(denom) < EPS) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / denom;
  const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / denom;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return { x: a.x + t * r.x, y: a.y + t * r.y, t };
}

export function distancePointToSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(p, a);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function pointInPolygon(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i], pj = polygon[j];
    if ((pi.y > p.y) !== (pj.y > p.y)) {
      const x = ((pj.x - pi.x) * (p.y - pi.y)) / (pj.y - pi.y) + pi.x;
      if (p.x < x) inside = !inside;
    }
  }
  return inside;
}

export function polygonArea(points) {
  let s = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    s += (points[j].x + points[i].x) * (points[j].y - points[i].y);
  }
  return Math.abs(s / 2);
}

export function polygonCentroid(points) {
  let x = 0, y = 0, area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const f = points[j].x * points[i].y - points[i].x * points[j].y;
    area += f;
    x += (points[j].x + points[i].x) * f;
    y += (points[j].y + points[i].y) * f;
  }
  area *= 3;
  if (Math.abs(area) < EPS) return { x: points[0].x, y: points[0].y };
  return { x: x / area, y: y / area };
}

export function rectPolygon(p) {
  return [{ x: p.x, y: p.y }, { x: p.x + p.w, y: p.y }, { x: p.x + p.w, y: p.y + p.h }, { x: p.x, y: p.y + p.h }];
}

export function snap(value, step) {
  if (!step) return value;
  return Math.round(value / step) * step;
}

export function snapPoint(p, step) {
  return { x: snap(p.x, step), y: snap(p.y, step) };
}
