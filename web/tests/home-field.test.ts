import { describe, expect, it } from 'vitest';
import { stepPoint, type Point } from '../src/islands/home-field';

const AWAY = 1e4;
const point = (x: number, y: number): Point => ({ x, y, dx: 0, dy: 0, vx: 0, vy: 0 });

/** Runs a point at 60 fps until a step changes nothing, and returns the frames it took. */
function settle(p: Point, mouseX: number, mouseY: number): number {
  for (let frame = 0; frame < 600; frame += 1) {
    const before = { ...p };
    stepPoint(p, mouseX, mouseY, 1 / 60);
    if (p.dx === before.dx && p.dy === before.dy) return frame;
  }
  return Infinity;
}

describe('home field under the mouse', () => {
  it('leaves points beyond its reach alone', () => {
    const p = point(200, 0);
    expect(settle(p, 0, 0)).toBe(0);
    expect(p).toEqual(point(200, 0));
  });

  it('pushes a near point away, then lets it rest while the mouse is still', () => {
    const p = point(10, 0);
    expect(settle(p, 0, 0)).toBeLessThan(120);
    expect(p.dx).toBeGreaterThan(10);
    expect(p.dy).toBe(0);
  });

  it('brings a point back exactly to its place', () => {
    const p = point(6, -8);
    settle(p, 0, 0);
    expect(settle(p, AWAY, AWAY)).toBeLessThan(120);
    expect(p.x + p.dx).toBe(6);
    expect(p.y + p.dy).toBe(-8);
  });

  it('stays bounded on slow frames', () => {
    const p = point(10, 0);
    for (let i = 0; i < 300; i += 1) {
      stepPoint(p, 0, 0, 0.03);
      expect(Math.abs(p.dx)).toBeLessThan(40);
    }
  });
});
