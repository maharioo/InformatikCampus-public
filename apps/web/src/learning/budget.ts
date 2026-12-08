import { referencesIn, valueAt } from '../sheet/engine.ts';
import type { Cells } from '../sheet/engine.ts';

/** Budgetblatt des Klassenausflugs: Raster, Vorgaben und Prüfregeln. */
export const budgetSize = { rows: 6, cols: 7 };
export const budgetWidths = [150, 76, 112, 132, 132, 132, 64];
export const budgetPositions = ['D2', 'E2', 'D3', 'E3', 'D4', 'E4', 'E5', 'E6'];
const euro = { kind: 'waehrung' } as const;

type Scenario = { items: { label: string; quantity: number; price: number }[]; surcharge: number; people: number };

export function budgetCells(scenario: Scenario): Cells {
  const cells: Cells = {
    A1: { value: 'Position' }, B1: { value: 'Menge' }, C1: { value: 'Einzelpreis' }, D1: { value: 'Grundkosten' },
    E1: { value: 'Mit Zuschlag' }, F1: { value: 'Annahmen' }, G1: { value: 'Wert' },
    A5: { value: 'Summe' }, A6: { value: 'Pro Person' },
    F2: { value: 'Zuschlag in %' }, G2: { value: scenario.surcharge }, F3: { value: 'Personen' }, G3: { value: scenario.people },
  };
  scenario.items.forEach((item, index) => {
    const row = index + 2;
    cells['A' + row] = { value: item.label };
    cells['B' + row] = { value: item.quantity };
    cells['C' + row] = { value: item.price, format: euro };
  });
  for (let row = 1; row <= budgetSize.rows; row++) for (const column of 'ABCDEFG') {
    const key = column + row;
    const open = (column === 'D' || column === 'E') && row >= 2;
    cells[key] = open ? { ...cells[key], format: euro } : { ...cells[key], locked: true };
  }
  return cells;
}

/** Setzt Eingabewerte (z. B. aus Planänderungen) in die gesperrten Vorgabezellen. */
export function withInputs(cells: Cells, inputs: Record<string, number>): Cells {
  const next = { ...cells };
  for (const [key, value] of Object.entries(inputs)) next[key] = { ...next[key], value };
  return next;
}

/** Erwarteter Wert: D2:D4 Grundkosten, E2:E4 mit Zuschlag, E5 Summe, E6 pro Person. */
export function expectedBudgetValue(key: string, inputs: Record<string, number>): number {
  const row = Number(key.slice(1));
  if (key === 'E5') return [2, 3, 4].reduce((sum, item) => sum + expectedBudgetValue('E' + item, inputs), 0);
  if (key === 'E6') return expectedBudgetValue('E5', inputs) / inputs.G3;
  const base = inputs['B' + row] * inputs['C' + row];
  return key.startsWith('E') ? base * (1 + inputs.G2 / 100) : base;
}

/** Eine Zelle besteht, wenn sie mit allen Testwerten stimmt; E2:E4 müssen den Zuschlag über $G$2 festhalten. */
export function passesBudgetCell(key: string, cells: Cells, variants: Record<string, number>[]) {
  const formula = cells[key]?.formula;
  if (!formula) return false;
  if (/^E[2-4]$/.test(key)) {
    const surcharge = referencesIn(formula).filter(ref => ref.text.replaceAll('$', '') === 'G2');
    if (!surcharge.length || surcharge.some(ref => ref.text !== '$G$2')) return false;
  }
  return variants.every(inputs => {
    const value = valueAt(key, cells, budgetSize, inputs);
    return typeof value === 'number' && Math.abs(value - expectedBudgetValue(key, inputs)) < 0.00001;
  });
}

export type BudgetHint = 'd-start' | 'e-start' | 'summe' | 'pro-person' | 'zahl-statt-bezug' | 'zeile' | 'fester-bezug' | 'fehlerwert';

/**
 * Wählt die Hilfekette nach der wahrscheinlichen Ursache: leer, Zahl statt Bezug, Fehlerwert,
 * falsche Zeile, wandernder Zuschlag oder allgemeiner Einstieg der jeweiligen Zelle.
 */
export function diagnoseBudgetCell(key: string, cells: Cells): BudgetHint {
  const start: BudgetHint = key.startsWith('D') ? 'd-start' : key === 'E5' ? 'summe' : key === 'E6' ? 'pro-person' : 'e-start';
  const cell = cells[key];
  if (!cell?.formula) return typeof cell?.value === 'number' ? 'zahl-statt-bezug' : start;
  const refs = referencesIn(cell.formula);
  if (!refs.length) return 'zahl-statt-bezug';
  const value = valueAt(key, cells, budgetSize);
  if (typeof value === 'object' && value !== null) return 'fehlerwert';
  const row = Number(key.slice(1));
  if (row >= 2 && row <= 4) {
    const rowRefs = refs.filter(ref => !ref.text.replaceAll('$', '').startsWith('G'));
    if (rowRefs.some(ref => ref.rect.top !== row - 1 || ref.rect.bottom !== row - 1)) return 'zeile';
    if (key.startsWith('E')) {
      const surcharge = refs.filter(ref => ref.rect.left === 6);
      if (surcharge.length && surcharge.some(ref => ref.text !== '$G$2')) return 'fester-bezug';
    }
  }
  return start;
}
