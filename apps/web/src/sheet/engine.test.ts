import { expect, test } from 'vitest';
import {
  SheetError, computeAll, continueSeries, editText, fill, formatValue, parseEntry, paste, referencesIn, shiftFormula,
  toggleAbsolute, valueAt,
} from './engine.ts';
import type { Cells } from './engine.ts';

const size = { rows: 8, cols: 7 };
const code = (value: unknown) => value instanceof SheetError ? value.code : value;

test('rechnet mit Vorrang, Dezimalkomma, Prozent und Klammern', () => {
  const cells: Cells = { A1: { value: 4 }, B1: { value: 5 }, C1: { formula: '=2*(3+1,5)-8/4' }, D1: { formula: '=A1+B1*10%' }, E1: { formula: '=2^3' } };
  expect(valueAt('C1', cells, size)).toBe(7);
  expect(valueAt('D1', cells, size)).toBeCloseTo(4.5);
  expect(valueAt('E1', cells, size)).toBe(8);
});

test('Funktionen mit Bereichen ignorieren Text und leere Zellen', () => {
  const cells: Cells = { A1: { value: 'Posten' }, A2: { value: 2 }, A3: { value: 4 }, A5: { value: 6 },
    B1: { formula: '=SUMME(A1:A5)' }, B2: { formula: '=MITTELWERT(A2:A5)' }, B3: { formula: '=MIN(A2:A5;1)' },
    B4: { formula: '=MAX(A2:A5)' }, B5: { formula: '=ANZAHL(A1:A5)' }, B6: { formula: '=RUNDEN(10/3;2)' }, B7: { formula: '=sum(a2:a3)' } };
  const values = computeAll(cells, size);
  expect([values.B1, values.B2, values.B3, values.B4, values.B5, values.B6, values.B7]).toEqual([12, 4, 1, 6, 3, 3.33, 6]);
});

test('liefert verständliche Fehlerwerte', () => {
  const cells: Cells = { A1: { value: 'Text' }, B1: { formula: '=A1*2' }, B2: { formula: '=5/A3' }, B3: { formula: '=H1+1' },
    B4: { formula: '=SUMMEN(A1)' }, B5: { formula: '=B5+1' }, B6: { formula: '=B1+1' } };
  const values = computeAll(cells, size);
  expect(['B1', 'B2', 'B3', 'B4', 'B5', 'B6'].map(key => code(values[key]))).toEqual(['#WERT!', '#DIV/0!', '#BEZUG!', '#NAME?', '#ZIRKEL!', '#WERT!']);
});

test('unvollständige Formeln werden mit Erklärung abgelehnt', () => {
  for (const formula of ['=', '=2+', '=SUMME(A1:A3', '=(1+2', '=A1 A2', '=2€']) {
    const entry = parseEntry(formula);
    expect('error' in entry, formula).toBe(true);
  }
  expect(parseEntry('=b2*c2')).toEqual({ cell: { formula: '=b2*c2', locked: undefined, fill: undefined, format: undefined } });
});

test('Eingaben werden als Zahl mit Format oder als Text gespeichert', () => {
  expect(parseEntry('7,50 €')).toMatchObject({ cell: { value: 7.5, format: { kind: 'waehrung' } } });
  expect(parseEntry('10 %')).toMatchObject({ cell: { value: 0.1, format: { kind: 'prozent' } } });
  expect(parseEntry('4 m')).toMatchObject({ cell: { value: 4, format: { kind: 'einheit', unit: 'm' } } });
  expect(parseEntry('Montag')).toMatchObject({ cell: { value: 'Montag' } });
  expect(parseEntry('8b')).toMatchObject({ cell: { value: '8b' } });
  expect(editText({ value: 0.1, format: { kind: 'prozent' } })).toBe('10 %');
  expect(formatValue(7.5, { kind: 'waehrung' }).replace(/\s/g, ' ')).toBe('7,50 €');
  expect(formatValue(new SheetError('#WERT!'))).toBe('#WERT!');
});

test('Kopieren verschiebt relative, absolute und gemischte Bezüge richtig', () => {
  expect(shiftFormula('=D2*(1+$G$2/100)+$B2+C$2', 1, 0, size)).toBe('=D3*(1+$G$2/100)+$B3+C$2');
  expect(shiftFormula('=B2+C2', 0, 1, size)).toBe('=C2+D2');
  expect(shiftFormula('=SUMME(A1:A3)', 0, 2, size)).toBe('=SUMME(C1:C3)');
  expect(shiftFormula('=A8', 1, 0, size)).toBe('=#BEZUG!');
  expect(code(valueAt('A1', { A1: { formula: '=#BEZUG!+1' } }, size))).toBe('#BEZUG!');
});

test('Dollar-Taste wechselt wie F4 durch alle Bezugsarten', () => {
  let state = { formula: '=D2*G2', caret: 6 };
  const seen: string[] = [];
  for (let index = 0; index < 4; index++) { state = toggleAbsolute(state.formula, state.caret); seen.push(state.formula); }
  expect(seen).toEqual(['=D2*$G$2', '=D2*G$2', '=D2*$G2', '=D2*G2']);
  expect(referencesIn('=SUMME(E2:E4)/$G$3').map(ref => ref.text)).toEqual(['E2:E4', '$G$3']);
});

test('Ausfüllen setzt Reihen fort und kopiert Formeln', () => {
  const values = (cells: { value?: unknown }[]) => cells.map(cell => cell?.value);
  expect(values(continueSeries([{ value: 'Montag' }], 3) as never)).toEqual(['Dienstag', 'Mittwoch', 'Donnerstag']);
  expect(values(continueSeries([{ value: 'Jan' }, { value: 'Mär' }], 2) as never)).toEqual(['Mai', 'Jul']);
  expect(values(continueSeries([{ value: 1 }, { value: 2 }], 3) as never)).toEqual([3, 4, 5]);
  expect(values(continueSeries([{ value: 7 }], 2) as never)).toEqual([7, 7]);
  expect(values(continueSeries([{ value: 'Woche 1' }], 2) as never)).toEqual(['Woche 2', 'Woche 3']);
  const cells: Cells = { B2: { value: 2 }, C2: { value: 3 }, B3: { value: 4 }, C3: { value: 5 }, D2: { formula: '=B2*C2' } };
  const filled = fill(cells, { top: 1, bottom: 1, left: 3, right: 3 }, { top: 1, bottom: 2, left: 3, right: 3 }, size);
  expect('cells' in filled && filled.cells.D3.formula).toBe('=B3*C3');
  const blocked = fill({ ...cells, D3: { locked: true } }, { top: 1, bottom: 1, left: 3, right: 3 }, { top: 1, bottom: 2, left: 3, right: 3 }, size);
  expect('error' in blocked).toBe(true);
  const upward = fill({ A3: { value: 'Mittwoch' } }, { top: 2, bottom: 2, left: 0, right: 0 }, { top: 0, bottom: 2, left: 0, right: 0 }, size);
  expect('cells' in upward && [upward.cells.A2.value, upward.cells.A1.value]).toEqual(['Dienstag', 'Montag']);
});

test('Einfügen verschiebt Formeln und respektiert gesperrte Zellen', () => {
  const clipboard = { rect: { top: 1, bottom: 1, left: 3, right: 3 }, cells: { D2: { formula: '=B2*C2' } } };
  const pasted = paste({}, clipboard, { row: 3, col: 3 }, size);
  expect('cells' in pasted && pasted.cells.D4.formula).toBe('=B4*C4');
  expect('error' in paste({ D4: { locked: true } }, clipboard, { row: 3, col: 3 }, size)).toBe(true);
});

test('verdeckte Testwerte ersetzen Eingaben', () => {
  const cells: Cells = { B2: { value: 2 }, C2: { value: 3 }, D2: { formula: '=B2*C2' } };
  expect(valueAt('D2', cells, size, { B2: 10 })).toBe(30);
});

test('Adresslisten mit Farbnamen, Bereichen und Fehlern lesen', async () => {
  const { parseAddressList, rangesFor } = await import('./engine.ts');
  const list = parseAddressList('Rot: B2:D2, F4; Blau: a1\nX9 B2:B', { rows: 8, cols: 8 });
  expect([...list.cells].sort()).toEqual(['A1', 'B2', 'C2', 'D2', 'F4']);
  expect(list.usedRange).toBe(true);
  expect(list.unknown).toEqual(['X9', 'B2:B']);
  expect(rangesFor(['B2', 'C2', 'D2', 'F2', 'A3'])).toEqual(['B2:D2', 'F2', 'A3']);
});
