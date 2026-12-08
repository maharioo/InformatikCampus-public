import { expect, test } from 'vitest';
import trip from '../../../../content/r8/klassenausflug.json' with { type: 'json' };
import information from '../../../../content/r8/informationssystem.json' with { type: 'json' };
import { budgetCells, diagnoseBudgetCell } from './budget.ts';
import type { BudgetHint } from './budget.ts';
import { fill } from '../sheet/engine.ts';
import { budgetSize } from './budget.ts';

const units = { trip, information };
const allStrings = (value: unknown): string[] => typeof value === 'string' ? [value]
  : Array.isArray(value) ? value.flatMap(allStrings) : value && typeof value === 'object' ? Object.values(value).flatMap(allStrings) : [];

test('jede Hilfekette hat 3 bis 4 Stufen in beiden Sprachfassungen', () => {
  for (const [name, unit] of Object.entries(units)) {
    for (const [id, ladder] of Object.entries(unit.hints as Record<string, Record<string, string[]>>)) {
      expect(ladder.de.length, name + ':' + id).toBeGreaterThanOrEqual(3);
      expect(ladder.de.length, name + ':' + id).toBeLessThanOrEqual(4);
      expect(ladder['de-einfach'].length, name + ':' + id).toBe(ladder.de.length);
    }
  }
  const causes: BudgetHint[] = ['d-start', 'e-start', 'summe', 'pro-person', 'zahl-statt-bezug', 'zeile', 'fester-bezug', 'fehlerwert'];
  for (const cause of causes) expect(trip.hints, cause).toHaveProperty(cause);
});

test('kein Tipp verrät die Lösung einer Zielzelle', () => {
  const solutions = ['=B2*C2', '=B3*C3', '=B4*C4', '=D2*(1+$G$2/100)', '=SUMME(E2:E4)', '=E2+E3+E4', '=E5/G3', '=E5/$G$3'];
  for (const text of allStrings(trip.hints)) for (const solution of solutions) expect(text.replaceAll(' ', ''), solution).not.toContain(solution);
  const modelAnswers = allStrings(information.hints).join(' ');
  expect(modelAnswers).not.toMatch(/Haltestellen und Abfahrtszeiten/);
});

test('Inhalte verweisen nicht auf ein Schulbuch und enthalten keine Beispielantworten', () => {
  for (const unit of Object.values(units)) {
    for (const text of allStrings(unit)) expect(text).not.toMatch(/\b(Schulbuch|Buch|Buchseite|Seite \d+|Kapitel)\b/i);
    for (const language of Object.values(unit.language)) expect(language).not.toHaveProperty('example');
  }
});

test('Diagnose findet die Ursache statt nur das Symptom', () => {
  const base = budgetCells(trip.scenario);
  const set = (entries: Record<string, string | number>) => {
    const cells = { ...base };
    for (const [key, value] of Object.entries(entries)) cells[key] = typeof value === 'number' ? { ...cells[key], value } : { ...cells[key], formula: value };
    return cells;
  };
  expect(diagnoseBudgetCell('D2', base)).toBe('d-start');
  expect(diagnoseBudgetCell('E5', base)).toBe('summe');
  expect(diagnoseBudgetCell('E6', base)).toBe('pro-person');
  expect(diagnoseBudgetCell('D2', set({ D2: 180 }))).toBe('zahl-statt-bezug');
  expect(diagnoseBudgetCell('D2', set({ D2: '=24*7,5' }))).toBe('zahl-statt-bezug');
  expect(diagnoseBudgetCell('D2', set({ D2: '=A2*C2' }))).toBe('fehlerwert');
  expect(diagnoseBudgetCell('D3', set({ D3: '=B2*C2' }))).toBe('zeile');
  let cells = set({ D2: '=B2*C2', E2: '=D2*(1+G2/100)' });
  const filled = fill(cells, { top: 1, bottom: 1, left: 4, right: 4 }, { top: 1, bottom: 3, left: 4, right: 4 }, budgetSize);
  if ('cells' in filled) cells = filled.cells;
  expect(diagnoseBudgetCell('E3', cells)).toBe('fester-bezug');
  expect(diagnoseBudgetCell('E2', cells)).toBe('fester-bezug');
});
