import { expect, test } from 'vitest';
import { budgetCells, budgetSize, expectedBudgetValue, passesBudgetCell, withInputs } from './budget.ts';
import { fill, valueAt } from '../sheet/engine.ts';
import type { Cells } from '../sheet/engine.ts';
import lesson from '../../../../content/r8/klassenausflug.json' with { type: 'json' };

const start = { B2: 24, B3: 24, B4: 6, C2: 7.5, C3: 4.2, C4: 12, G2: 10, G3: 24 };
const changed = { B2: 21, B3: 21, B4: 8, C2: 8.3, C3: 5.2, C4: 14.5, G2: 15, G3: 21 };
const variants = [start, changed, { ...changed, G2: 0 }];
const rect = (top: number, bottom: number, col: number) => ({ top, bottom, left: col, right: col });

/** Baut die Lösung so, wie ein Kind sie bedient: D2 und E2 schreiben, dann mit dem Ausfüllkästchen nach unten ziehen. */
function solved(e2 = '=D2*(1+$G$2/100)', e6 = '=E5/G3'): Cells {
  let cells = budgetCells(lesson.scenario);
  cells = { ...cells, D2: { ...cells.D2, formula: '=B2*C2' }, E2: { ...cells.E2, formula: e2 } };
  for (const col of [3, 4]) {
    const result = fill(cells, rect(1, 1, col), rect(1, 3, col), budgetSize);
    if ('error' in result) throw Error(result.error);
    cells = result.cells;
  }
  return { ...cells, E5: { ...cells.E5, formula: '=SUMME(E2:E4)' }, E6: { ...cells.E6, formula: e6 } };
}

test('Vorgaben sind gesperrt, nur D2:E6 ist frei', () => {
  const cells = budgetCells(lesson.scenario);
  expect(cells.B2).toMatchObject({ value: 24, locked: true });
  expect(cells.G2).toMatchObject({ value: 10, locked: true });
  expect(cells.D2.locked).toBeUndefined();
  expect(cells.F5.locked).toBe(true);
});

test('eine per Ausfüllkästchen kopierte Lösung besteht alle Testfälle', () => {
  const cells = solved();
  expect(cells.E4.formula).toBe('=D4*(1+$G$2/100)');
  for (const key of ['D2', 'D3', 'D4', 'E2', 'E3', 'E4', 'E5', 'E6']) expect(passesBudgetCell(key, cells, variants), key).toBe(true);
  expect(valueAt('E6', cells, budgetSize)).toBeCloseTo(16.17, 2);
});

test('relativer Zuschlagsbezug und feste Zahlen fallen durch', () => {
  const relative = solved('=D2*(1+G2/100)');
  expect(passesBudgetCell('E2', relative, variants)).toBe(false);
  expect(passesBudgetCell('E3', relative, variants)).toBe(false);
  expect(passesBudgetCell('E6', solved(undefined, '=E5/24'), variants)).toBe(false);
});

test('Planoptionen: keine Einzeländerung reicht, jede Zweierkombination hält 15 € ein', () => {
  const cells = solved();
  const choices = lesson.planOptions.filter(option => !('whatIf' in option));
  const cost = (selected: typeof choices) => valueAt('E6', withInputs(cells, Object.assign({}, ...selected.map(option => option.set))), budgetSize) as number;
  expect(cost([])).toBeCloseTo(expectedBudgetValue('E6', start));
  expect(cost([])).toBeGreaterThan(lesson.scenario.limit);
  for (const option of choices) expect(cost([option])).toBeGreaterThan(lesson.scenario.limit);
  for (const [index, first] of choices.entries()) {
    for (const second of choices.slice(index + 1)) expect(cost([first, second])).toBeLessThanOrEqual(lesson.scenario.limit);
  }
});
