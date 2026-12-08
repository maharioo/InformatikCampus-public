import { expect, test } from 'vitest';
import { earnedXp, levelFor, newlyReached, totalXp } from './progress.ts';
import type { Milestone } from './progress.ts';
import trip from '../../../../content/r8/klassenausflug.json' with { type: 'json' };
import information from '../../../../content/r8/informationssystem.json' with { type: 'json' };

const milestones: Milestone[] = [
  { id: 'a', section: 'practice', xp: 40, de: 'A', 'de-einfach': 'A' },
  { id: 'b', section: 'check', xp: 20, de: 'B', 'de-einfach': 'B' },
];

test('vergibt XP je Mission genau einmal und ignoriert unbekannte Schlüssel', () => {
  expect(earnedXp(milestones, ['a', 'a', 'x'])).toBe(40);
  expect(earnedXp(milestones, [])).toBe(0);
  expect(totalXp(milestones)).toBe(60);
});

test('berechnet Stufe, Fortschritt und Rest bis zur nächsten Stufe', () => {
  expect(levelFor(0)).toMatchObject({ level: 1, progress: 0, toNext: 100 });
  expect(levelFor(140)).toMatchObject({ level: 2, name: 'Spurensuche', progress: 40, toNext: 60 });
  expect(levelFor(9999).name).toBe('Meisterklasse');
});

test('meldet nur neu erreichte Missionen', () => {
  expect(newlyReached(milestones, new Set(['a']), new Set(['a', 'b'])).map(item => item.id)).toEqual(['b']);
  expect(newlyReached(milestones, new Set(['a', 'b']), new Set(['a']))).toEqual([]);
});

test('Einheiten haben eindeutige Missionen mit 100 XP und beidseitigen Sprachfassungen', () => {
  for (const unit of [trip, information]) {
    const ids = unit.milestones.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(totalXp(unit.milestones as Milestone[])).toBe(100);
    for (const item of unit.milestones) expect(item.de && item['de-einfach']).toBeTruthy();
    expect(unit.badge.de && unit.badge['de-einfach']).toBeTruthy();
  }
});
