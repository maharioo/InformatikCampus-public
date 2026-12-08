import { expect, test } from 'vitest';
import lesson from '../../../../content/r8/tabellenblatt.json' with { type: 'json' };
import { compareList, pictureList, pictureMismatches, pictureTarget, scheduleCorrect } from './SheetBasicsLesson.tsx';
import { fill, parseAddressList } from '../sheet/engine.ts';
import type { Cells } from '../sheet/engine.ts';
import { totalXp } from './progress.ts';
import type { Milestone } from './progress.ts';
import { avatarParts } from '../avatar/avatar.ts';

const colorOf = Object.fromEntries(lesson.palette.map(entry => [entry.name, entry.color]));

test('Mias Adressliste ergibt genau das Bild', () => {
  const cells: Cells = {};
  for (const entry of pictureList) for (const key of parseAddressList(entry.ranges.join(', '), { rows: 8, cols: 10 }).cells) cells[key] = { fill: colorOf[entry.color] };
  expect(pictureMismatches(cells)).toBe(0);
  expect(Object.keys(pictureTarget)).toHaveLength(54);
  expect(pictureMismatches({ ...cells, A1: { fill: colorOf.Rot } })).toBe(1);
  expect(pictureMismatches({})).toBe(54);
  expect(pictureList.every(entry => entry.ranges.length > 0)).toBe(true);
});

test('Spielplan: Ausfüllkästchen ergänzt die Tage, Tippfehler muss korrigiert werden', () => {
  let cells: Cells = { A1: { value: 'Tag', locked: true }, B1: { value: 'Anmeldungen', locked: true }, A2: { value: 'Montag' }, B4: { value: 33 } };
  const result = fill(cells, { top: 1, bottom: 1, left: 0, right: 0 }, { top: 1, bottom: 5, left: 0, right: 0 }, { rows: 6, cols: 2 });
  if ('cells' in result) cells = result.cells;
  lesson.schedule.counts.forEach((count, index) => { if (index !== 2) cells['B' + (index + 2)] = { value: count }; });
  expect(scheduleCorrect(cells)).toBe(false);
  cells.B4 = { value: 3 };
  expect(scheduleCorrect(cells)).toBe(true);
});

test('eigenes Rätsel: Liste wird mit dem Bild verglichen', () => {
  const canvas: Cells = Object.fromEntries(['B2', 'C2', 'D2', 'C3'].map(key => [key, { fill: '#e0453a' }]));
  expect(compareList(canvas, 'Rot: B2:D2, C3')).toMatchObject({ matches: true, usedRange: true, painted: 4 });
  expect(compareList(canvas, 'B2, C2, D2')).toMatchObject({ matches: false, missing: ['C3'] });
  expect(compareList(canvas, 'B2:D2, C3, H8, Z1')).toMatchObject({ matches: false, extra: ['H8'], unknown: ['Z1'] });
});

test('Zusatzaufgabe, Ziele, 100 XP, Hut und keine Buchverweise', () => {
  expect(lesson.bonusAnswer).toBe(8 * 6);
  expect(lesson.targets.at(-1)).toContain(':');
  expect(totalXp(lesson.milestones as Milestone[])).toBe(100);
  expect(avatarParts.find(part => part.id === 'hat')!.options.find(option => option.id === 'barett')!.unlock).toEqual({ bonus: 'T1:bereich' });
  for (const ladder of Object.values(lesson.hints)) expect(ladder['de-einfach'].length).toBe(ladder.de.length);
  expect(JSON.stringify(lesson)).not.toMatch(/\b(Schulbuch|Buch|Kapitel)\b/);
});
