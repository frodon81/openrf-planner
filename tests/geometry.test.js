import test from 'node:test';
import assert from 'node:assert/strict';
import {
  segmentsIntersect, pointInPolygon, distancePointToSegment, polygonArea, snapPoint,
} from '../js/geometry.js';

test('segments intersect when crossing', () => {
  assert.equal(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 }), true);
});

test('segments do not intersect when apart', () => {
  assert.equal(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }, { x: 10, y: 5 }), false);
});

test('touching wall corners count as intersection', () => {
  assert.equal(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 10 }), true);
});

test('point in polygon', () => {
  const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  assert.equal(pointInPolygon({ x: 5, y: 5 }, square), true);
  assert.equal(pointInPolygon({ x: 15, y: 5 }, square), false);
});

test('distance to segment', () => {
  assert.equal(distancePointToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }), 3);
});

test('polygon area and snapping', () => {
  assert.equal(polygonArea([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }]), 12);
  assert.deepEqual(snapPoint({ x: 1.1, y: 2.4 }, 0.25), { x: 1, y: 2.5 });
});
