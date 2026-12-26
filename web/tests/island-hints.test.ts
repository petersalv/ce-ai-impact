import { describe, expect, it } from 'vitest';
import { placeHint } from '../src/islands/island-hints';

describe('the menu hints', () => {
  it('centres the label under its button', () => {
    expect(placeHint(200, 100, 390)).toEqual({ left: 150, width: 100, tail: 50 });
  });

  it('stays inside the page and keeps the tail on the button', () => {
    expect(placeHint(300, 140, 320)).toEqual({ left: 172, width: 140, tail: 128 });
    expect(placeHint(30, 140, 320)).toEqual({ left: 8, width: 140, tail: 22 });
  });
});
