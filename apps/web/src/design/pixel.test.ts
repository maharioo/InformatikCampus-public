import { expect, test } from 'vitest';
import { pixelIcons, pixelPath, pixelSize } from './Icon.tsx';
import { avatarSize, grid, rasterize, toRects } from '../avatar/Avatar.tsx';
import { avatarParts, defaultAvatar } from '../avatar/avatar.ts';

test('jedes Pixel-Symbol ist ein 12×12-Raster aus # und .', () => {
  for (const [name, rows] of Object.entries(pixelIcons)) {
    expect(rows, name).toHaveLength(12);
    for (const row of rows) expect(row, name).toMatch(/^[#.]{12}$/);
    expect(rows.join('').includes('#'), name).toBe(true);
  }
  expect(pixelPath(['##..', '.#..'])).toBe('M0 0h2v1h-2zM1 1h1v1h-1z');
  expect([16, 18, 24, 40].map(pixelSize)).toEqual([12, 24, 24, 36]);
});

test('jede Avatar-Option rastert vollständig auf 32×32 mit Umriss', () => {
  for (const part of avatarParts) for (const option of part.options) {
    const canvas = rasterize({ ...defaultAvatar, [part.id]: option.id });
    expect(canvas, part.id + ':' + option.id).toHaveLength(grid);
    expect(canvas.every(row => row.length === grid && row.every(Boolean)), part.id + ':' + option.id).toBe(true);
  }
  const rects = toRects(rasterize(defaultAvatar));
  expect(rects.some(rect => rect.color === '#1a1220')).toBe(true);
  expect(rects.reduce((sum, rect) => sum + rect.w, 0)).toBe(grid * grid);
  expect([20, 96, 160].map(avatarSize)).toEqual([32, 96, 160]);
});
