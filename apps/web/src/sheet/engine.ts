/**
 * Rechenkern der Tabellenkalkulation (ohne Oberfläche).
 * Deutsche Schreibweise: Dezimalkomma, Argumenttrenner „;“, Funktionsnamen wie SUMME. Siehe docs/TABELLENKALKULATION.md.
 */
export type Format =
  | { kind: 'standard' }
  | { kind: 'zahl'; decimals: number }
  | { kind: 'waehrung' }
  | { kind: 'prozent'; decimals?: number }
  | { kind: 'einheit'; unit: string; decimals?: number };
export type Cell = { value?: number | string; formula?: string; format?: Format; locked?: boolean; fill?: string };
export type Cells = Record<string, Cell>;
export type ErrorCode = '#WERT!' | '#DIV/0!' | '#BEZUG!' | '#NAME?' | '#ZIRKEL!';
export class SheetError { constructor(readonly code: ErrorCode) {} }
export type Value = number | string | SheetError | null;
export type Size = { rows: number; cols: number };
export type Position = { row: number; col: number };
export type Rect = { top: number; left: number; bottom: number; right: number };

export const errorHelp: Record<ErrorCode, string> = {
  '#WERT!': 'In der Rechnung steht ein Text statt einer Zahl. Prüfe, ob die Formel auf die richtigen Zellen zeigt.',
  '#DIV/0!': 'Hier wird durch null oder durch eine leere Zelle geteilt.',
  '#BEZUG!': 'Die Formel zeigt auf eine Zelle außerhalb der Tabelle. Das passiert oft beim Kopieren. Prüfe die Zelladressen.',
  '#NAME?': 'Die Formel enthält einen unbekannten Namen. Prüfe die Schreibweise der Funktion, zum Beispiel SUMME.',
  '#ZIRKEL!': 'Die Formel bezieht sich auf ihre eigene Zelle. Eine Zelle kann sich nicht selbst berechnen.',
};

// Adressen
export const columnName = (col: number) => String.fromCharCode(65 + col);
export const address = (row: number, col: number) => columnName(col) + (row + 1);
export function parseAddress(text: string): Position & { colAbs: boolean; rowAbs: boolean } | undefined {
  const match = /^(\$?)([A-Z])(\$?)([1-9]\d{0,2})$/.exec(text.toUpperCase());
  if (!match) return undefined;
  return { col: match[2].charCodeAt(0) - 65, row: Number(match[4]) - 1, colAbs: !!match[1], rowAbs: !!match[3] };
}
export const rectOf = (a: Position, b: Position): Rect => ({
  top: Math.min(a.row, b.row), bottom: Math.max(a.row, b.row), left: Math.min(a.col, b.col), right: Math.max(a.col, b.col),
});
export function rectAddresses(rect: Rect) {
  const list: string[] = [];
  for (let row = rect.top; row <= rect.bottom; row++) for (let col = rect.left; col <= rect.right; col++) list.push(address(row, col));
  return list;
}
export const rectLabel = (rect: Rect) => rect.top === rect.bottom && rect.left === rect.right
  ? address(rect.top, rect.left) : address(rect.top, rect.left) + ':' + address(rect.bottom, rect.right);

// Zerlegen
type Token = { type: 'num' | 'ref' | 'name' | 'op' | 'err'; text: string; start: number; end: number };
const tokenPattern = /\s+|(#BEZUG!)|(\$?[A-Za-z]\$?\d+)(?![A-Za-z(])|(\d+(?:[.,]\d+)?)|([A-Za-zÄÖÜäöü][A-Za-zÄÖÜäöü.0-9]*)|([-+*/^%():;,])|(\S)/gy;
export class FormulaSyntaxError extends Error {}

export function tokenize(formula: string): Token[] {
  const source = formula.startsWith('=') ? formula.slice(1) : formula;
  const offset = formula.length - source.length;
  const tokens: Token[] = [];
  tokenPattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(source))) {
    const [text, error, ref, number, name, op, other] = match;
    const start = match.index + offset;
    const end = start + text.length;
    if (error) tokens.push({ type: 'err', text, start, end });
    else if (ref) tokens.push({ type: 'ref', text: ref.toUpperCase(), start, end });
    else if (number) tokens.push({ type: 'num', text: number, start, end });
    else if (name) tokens.push({ type: 'name', text: name.toUpperCase(), start, end });
    else if (op) tokens.push({ type: 'op', text: op === ',' ? ';' : op, start, end });
    else if (other) throw new FormulaSyntaxError('Das Zeichen „' + other + '“ kann in einer Formel nicht stehen.');
  }
  return tokens;
}

type Node =
  | { t: 'num'; v: number } | { t: 'ref'; text: string } | { t: 'range'; from: string; to: string } | { t: 'err'; code: ErrorCode }
  | { t: 'fn'; name: string; args: Node[] } | { t: 'neg'; a: Node } | { t: 'pct'; a: Node } | { t: 'bin'; op: string; a: Node; b: Node };

export function parseFormula(formula: string): Node {
  if (!formula.startsWith('=')) throw new FormulaSyntaxError('Eine Formel beginnt mit =.');
  const tokens = tokenize(formula);
  if (!tokens.length) throw new FormulaSyntaxError('Nach dem = fehlt noch die Rechnung.');
  let index = 0;
  const peek = () => tokens[index];
  const isOp = (text: string) => peek()?.type === 'op' && peek()!.text === text;
  function expect(text: string, message: string) {
    if (!isOp(text)) throw new FormulaSyntaxError(message);
    index++;
  }
  function primary(): Node {
    const token = tokens[index++];
    if (!token) throw new FormulaSyntaxError('Die Formel endet zu früh. Es fehlt eine Zahl oder Zelladresse.');
    if (token.type === 'num') return { t: 'num', v: Number(token.text.replace(',', '.')) };
    if (token.type === 'err') return { t: 'err', code: '#BEZUG!' };
    if (token.type === 'ref') {
      if (!parseAddress(token.text)) throw new FormulaSyntaxError('Die Zelladresse ' + token.text + ' gibt es nicht.');
      if (isOp(':')) {
        index++;
        const end = tokens[index++];
        if (end?.type !== 'ref' || !parseAddress(end.text)) throw new FormulaSyntaxError('Nach dem Doppelpunkt fehlt die zweite Zelladresse.');
        return { t: 'range', from: token.text, to: end.text };
      }
      return { t: 'ref', text: token.text };
    }
    if (token.type === 'name') {
      if (!isOp('(')) return { t: 'err', code: '#NAME?' };
      index++;
      const args: Node[] = [];
      if (!isOp(')')) {
        args.push(expression());
        while (isOp(';')) { index++; args.push(expression()); }
      }
      expect(')', 'Bei der Funktion ' + token.text + ' fehlt die schließende Klammer.');
      return { t: 'fn', name: token.text, args };
    }
    if (token.text === '(') {
      const inner = expression();
      expect(')', 'Es fehlt eine schließende Klammer.');
      return inner;
    }
    throw new FormulaSyntaxError('An der Stelle „' + token.text + '“ fehlt eine Zahl oder Zelladresse.');
  }
  function postfix(): Node {
    let node = primary();
    while (isOp('%')) { index++; node = { t: 'pct', a: node }; }
    return node;
  }
  function unary(): Node {
    if (isOp('-')) { index++; return { t: 'neg', a: unary() }; }
    if (isOp('+')) { index++; return unary(); }
    return postfix();
  }
  function power(): Node {
    let node = unary();
    while (isOp('^')) { index++; node = { t: 'bin', op: '^', a: node, b: unary() }; }
    return node;
  }
  function term(): Node {
    let node = power();
    while (isOp('*') || isOp('/')) { const op = tokens[index++].text; node = { t: 'bin', op, a: node, b: power() }; }
    return node;
  }
  function expression(): Node {
    let node = term();
    while (isOp('+') || isOp('-')) { const op = tokens[index++].text; node = { t: 'bin', op, a: node, b: term() }; }
    return node;
  }
  const node = expression();
  if (index < tokens.length) throw new FormulaSyntaxError('Nach „' + tokens[index - 1].text + '“ fehlt ein Rechenzeichen.');
  return node;
}

// Rechnen
type Context = { cells: Cells; size: Size; overrides?: Record<string, number>; cache: Map<string, Value>; stack: Set<string> };
const isError = (value: unknown): value is SheetError => value instanceof SheetError;
const functionNames: Record<string, string> = { SUM: 'SUMME', AVERAGE: 'MITTELWERT', COUNT: 'ANZAHL', ROUND: 'RUNDEN' };

function cellValue(key: string, context: Context): Value {
  if (context.overrides && Object.hasOwn(context.overrides, key)) return context.overrides[key];
  if (context.cache.has(key)) return context.cache.get(key)!;
  if (context.stack.has(key)) return new SheetError('#ZIRKEL!');
  const cell = context.cells[key];
  let value: Value = null;
  if (cell?.formula) {
    context.stack.add(key);
    try { value = evaluateNode(parseFormula(cell.formula), context); }
    catch (error) { value = error instanceof FormulaSyntaxError ? new SheetError('#NAME?') : new SheetError('#WERT!'); }
    context.stack.delete(key);
  } else if (cell?.value !== undefined && cell.value !== '') value = cell.value;
  context.cache.set(key, value);
  return value;
}

function referenceValue(text: string, context: Context): Value {
  const position = parseAddress(text)!;
  if (position.row >= context.size.rows || position.col >= context.size.cols) return new SheetError('#BEZUG!');
  return cellValue(address(position.row, position.col), context);
}

function toNumber(value: Value): number | SheetError {
  if (isError(value)) return value;
  if (value === null) return 0;
  if (typeof value === 'number') return value;
  return new SheetError('#WERT!');
}

function collect(nodes: Node[], context: Context): number[] | SheetError {
  const numbers: number[] = [];
  for (const node of nodes) {
    if (node.t === 'range') {
      const from = parseAddress(node.from)!; const to = parseAddress(node.to)!;
      const rect = rectOf(from, to);
      if (rect.bottom >= context.size.rows || rect.right >= context.size.cols) return new SheetError('#BEZUG!');
      for (const key of rectAddresses(rect)) {
        const value = cellValue(key, context);
        if (isError(value)) return value;
        if (typeof value === 'number') numbers.push(value);
      }
    } else {
      const value = node.t === 'ref' ? referenceValue(node.text, context) : evaluateNode(node, context);
      if (isError(value)) return value;
      if (typeof value === 'number') numbers.push(value);
      else if (node.t !== 'ref' && value !== null) return new SheetError('#WERT!');
    }
  }
  return numbers;
}

function evaluateNode(node: Node, context: Context): Value {
  switch (node.t) {
    case 'num': return node.v;
    case 'err': return new SheetError(node.code);
    case 'ref': return referenceValue(node.text, context);
    case 'range': return new SheetError('#WERT!');
    case 'neg': { const a = toNumber(evaluateNode(node.a, context)); return isError(a) ? a : -a; }
    case 'pct': { const a = toNumber(evaluateNode(node.a, context)); return isError(a) ? a : a / 100; }
    case 'bin': {
      const a = toNumber(evaluateNode(node.a, context));
      if (isError(a)) return a;
      const b = toNumber(evaluateNode(node.b, context));
      if (isError(b)) return b;
      if (node.op === '/' && b === 0) return new SheetError('#DIV/0!');
      const result = node.op === '+' ? a + b : node.op === '-' ? a - b : node.op === '*' ? a * b : node.op === '/' ? a / b : a ** b;
      return Number.isFinite(result) ? result : new SheetError('#WERT!');
    }
    case 'fn': {
      const name = functionNames[node.name] ?? node.name;
      if (name === 'RUNDEN') {
        const numbers = collect(node.args, context);
        if (isError(numbers)) return numbers;
        if (node.args.length !== 2) return new SheetError('#WERT!');
        const factor = 10 ** Math.trunc(numbers[1] ?? 0);
        return Math.round((numbers[0] ?? 0) * factor) / factor;
      }
      if (!['SUMME', 'MITTELWERT', 'MIN', 'MAX', 'ANZAHL'].includes(name)) return new SheetError('#NAME?');
      const numbers = collect(node.args, context);
      if (isError(numbers)) return numbers;
      if (name === 'SUMME') return numbers.reduce((sum, item) => sum + item, 0);
      if (name === 'ANZAHL') return numbers.length;
      if (!numbers.length) return name === 'MITTELWERT' ? new SheetError('#DIV/0!') : 0;
      if (name === 'MITTELWERT') return numbers.reduce((sum, item) => sum + item, 0) / numbers.length;
      return name === 'MIN' ? Math.min(...numbers) : Math.max(...numbers);
    }
  }
}

/** Wert einer Zelle; overrides ersetzen Eingabewerte, etwa für verdeckte Testfälle. */
export function valueAt(key: string, cells: Cells, size: Size, overrides?: Record<string, number>) {
  return cellValue(key, { cells, size, overrides, cache: new Map(), stack: new Set() });
}
export function computeAll(cells: Cells, size: Size) {
  const context: Context = { cells, size, cache: new Map(), stack: new Set() };
  const result: Record<string, Value> = {};
  for (let row = 0; row < size.rows; row++) for (let col = 0; col < size.cols; col++) {
    const key = address(row, col);
    result[key] = cellValue(key, context);
  }
  return result;
}

// Bearbeiten von Formeln
/** Verschiebt relative Bezüge um die Kopierdistanz; Bezüge außerhalb der Tabelle werden zu #BEZUG!. */
export function shiftFormula(formula: string, rows: number, cols: number, size: Size) {
  let result = '';
  let last = 0;
  for (const token of tokenize(formula)) {
    if (token.type !== 'ref') continue;
    const ref = parseAddress(token.text);
    if (!ref) continue;
    const row = ref.rowAbs ? ref.row : ref.row + rows;
    const col = ref.colAbs ? ref.col : ref.col + cols;
    const replacement = row < 0 || col < 0 || row >= size.rows || col >= size.cols
      ? '#BEZUG!' : (ref.colAbs ? '$' : '') + columnName(col) + (ref.rowAbs ? '$' : '') + (row + 1);
    result += formula.slice(last, token.start) + replacement;
    last = token.end;
  }
  return result + formula.slice(last);
}

/** Wechselt den Bezug an der Schreibmarke: B2 → $B$2 → B$2 → $B2 → B2 (wie F4). */
export function toggleAbsolute(formula: string, caret: number) {
  let tokens: Token[];
  try { tokens = tokenize(formula); } catch { return { formula, caret }; }
  const token = tokens.find(item => item.type === 'ref' && caret >= item.start && caret <= item.end);
  if (!token) return { formula, caret };
  const ref = parseAddress(token.text)!;
  const [colAbs, rowAbs] = !ref.colAbs && !ref.rowAbs ? [true, true] : ref.colAbs && ref.rowAbs ? [false, true] : !ref.colAbs && ref.rowAbs ? [true, false] : [false, false];
  const text = (colAbs ? '$' : '') + columnName(ref.col) + (rowAbs ? '$' : '') + (ref.row + 1);
  return { formula: formula.slice(0, token.start) + text + formula.slice(token.end), caret: token.start + text.length };
}

/** Bezüge und Bereiche einer Formel mit Lage im Text, für die farbige Hervorhebung. */
export function referencesIn(formula: string) {
  let tokens: Token[];
  try { tokens = tokenize(formula); } catch { return []; }
  const refs: { text: string; start: number; end: number; rect: Rect }[] = [];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== 'ref') continue;
    const from = parseAddress(token.text);
    if (!from) continue;
    const next = tokens[index + 1]; const end = tokens[index + 2];
    if (next?.text === ':' && end?.type === 'ref' && parseAddress(end.text)) {
      refs.push({ text: token.text + ':' + end.text, start: token.start, end: end.end, rect: rectOf(from, parseAddress(end.text)!) });
      index += 2;
    } else refs.push({ text: token.text, start: token.start, end: token.end, rect: rectOf(from, from) });
  }
  return refs;
}

// Eingaben
const units = ['€', '%', 'm', 'cm', 'mm', 'km', 'kg', 'g', 'l', 'h', 'min'];
export type Entry = { cell: Cell } | { error: string };
/** Wandelt eine Eingabe in Zellinhalt um: Formel, Zahl mit Format oder Text. */
export function parseEntry(text: string, previous?: Cell): Entry {
  const trimmed = text.trim();
  const keep = { locked: previous?.locked, fill: previous?.fill };
  if (!trimmed) return { cell: { ...keep, format: previous?.format } };
  if (trimmed.startsWith('=')) {
    try { parseFormula(trimmed); } catch (error) { return { error: (error as Error).message }; }
    return { cell: { ...keep, formula: trimmed.replace(/\s+/g, ''), format: previous?.format } };
  }
  const match = /^([-+]?\d+(?:[.,]\d+)?)\s*([^\d\s]+)?$/.exec(trimmed);
  if (match && (!match[2] || units.includes(match[2]))) {
    const number = Number(match[1].replace(',', '.'));
    const decimals = match[1].split(/[.,]/)[1]?.length ?? 0;
    if (match[2] === '€') return { cell: { ...keep, value: number, format: { kind: 'waehrung' } } };
    if (match[2] === '%') return { cell: { ...keep, value: number / 100, format: { kind: 'prozent', decimals } } };
    if (match[2]) return { cell: { ...keep, value: number, format: { kind: 'einheit', unit: match[2], decimals } } };
    return { cell: { ...keep, value: number, format: previous?.format } };
  }
  return { cell: { ...keep, value: trimmed, format: previous?.format } };
}

/** Text, den die Bearbeitungsleiste für eine Zelle zeigt. */
export function editText(cell: Cell | undefined) {
  if (!cell) return '';
  if (cell.formula) return cell.formula;
  if (typeof cell.value === 'number') {
    const format = cell.format;
    const plain = (value: number) => String(Math.round(value * 1e10) / 1e10).replace('.', ',');
    if (format?.kind === 'prozent') return plain(cell.value * 100) + ' %';
    if (format?.kind === 'waehrung') return plain(cell.value) + ' €';
    if (format?.kind === 'einheit') return plain(cell.value) + ' ' + format.unit;
    return plain(cell.value);
  }
  return cell.value ?? '';
}

export function formatValue(value: Value, format?: Format) {
  if (value === null) return '';
  if (isError(value)) return value.code;
  if (typeof value === 'string') return value;
  const number = (digits: { min?: number; max: number }) => new Intl.NumberFormat('de-DE', { minimumFractionDigits: digits.min ?? 0, maximumFractionDigits: digits.max }).format(value);
  switch (format?.kind) {
    case 'waehrung': return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(value);
    case 'prozent': return new Intl.NumberFormat('de-DE', { style: 'percent', minimumFractionDigits: format.decimals ?? 0, maximumFractionDigits: format.decimals ?? 0 }).format(value);
    case 'zahl': return number({ min: format.decimals, max: format.decimals });
    case 'einheit': return number({ min: format.decimals ?? 0, max: format.decimals ?? 2 }) + ' ' + format.unit;
    default: return number({ max: 6 });
  }
}

// Ausfüllen und Kopieren
const series = [
  ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
  ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
];

/** Setzt eine Folge von Zellinhalten um count Schritte fort (Zahlen, Wochentage, Monate, Text mit Endziffer). */
export function continueSeries(source: Cell[], count: number, direction: 1 | -1 = 1): (Cell | undefined)[] {
  const values = source.map(cell => cell.value);
  const result: (Cell | undefined)[] = [];
  const numbers = values.every(value => typeof value === 'number') ? values as number[] : undefined;
  const step = numbers && numbers.length >= 2 ? numbers[1] - numbers[0] : undefined;
  const constant = step !== undefined && numbers!.every((value, index) => index === 0 || Math.abs(value - numbers![index - 1] - step) < 1e-9);
  const list = series.find(names => values.every(value => typeof value === 'string' && names.includes(value)));
  const textNumber = values.length && values.every(value => typeof value === 'string' && /\d+$/.test(value)) ? values as string[] : undefined;
  for (let index = 0; index < count; index++) {
    const base = source[index % source.length];
    const offset = source.length + index;
    if (numbers && constant) result.push({ ...base, value: numbers[0] + step! * offset });
    else if (list) {
      const first = list.indexOf(values[0] as string);
      const second = values.length > 1 ? list.indexOf(values[1] as string) : first + direction;
      const delta = (second - first + list.length) % list.length || list.length + direction;
      result.push({ ...base, value: list[(first + delta * offset) % list.length] });
    } else if (textNumber) {
      const parts = textNumber.map(text => /^(.*?)(\d+)$/.exec(text)!);
      const last = parts[parts.length - 1];
      const textStep = parts.length > 1 ? Number(last[2]) - Number(parts[parts.length - 2][2]) : direction;
      result.push({ ...base, value: last[1] + Math.max(0, Number(last[2]) + textStep * (index + 1)) });
    } else result.push(base ? { ...base } : undefined);
  }
  return result;
}

/** Füllt target aus source; target muss source entlang einer Achse verlängern. Gibt neue Zellen oder einen Hinweis zurück. */
export function fill(cells: Cells, source: Rect, target: Rect, size: Size): { cells: Cells } | { error: string } {
  const vertical = target.left === source.left && target.right === source.right;
  const next = { ...cells };
  const lines = vertical ? source.right - source.left + 1 : source.bottom - source.top + 1;
  for (let line = 0; line < lines; line++) {
    const sourcePositions: Position[] = [];
    const targetPositions: Position[] = [];
    if (vertical) {
      const col = source.left + line;
      for (let row = source.top; row <= source.bottom; row++) sourcePositions.push({ row, col });
      for (let row = target.top; row <= target.bottom; row++) if (row < source.top || row > source.bottom) targetPositions.push({ row, col });
    } else {
      const row = source.top + line;
      for (let col = source.left; col <= source.right; col++) sourcePositions.push({ row, col });
      for (let col = target.left; col <= target.right; col++) if (col < source.left || col > source.right) targetPositions.push({ row, col });
    }
    const upward = targetPositions.length > 0 && (vertical ? targetPositions[0].row < source.top : targetPositions[0].col < source.left);
    const ordered = upward ? [...targetPositions].reverse() : targetPositions;
    const sources = upward ? [...sourcePositions].reverse() : sourcePositions;
    const sourceCells = sources.map(position => cells[address(position.row, position.col)] ?? {});
    const values = sourceCells.some(cell => cell.formula) ? undefined : continueSeries(sourceCells.map(cell => ({ ...cell, locked: undefined })), ordered.length, upward ? -1 : 1);
    for (const [index, position] of ordered.entries()) {
      const key = address(position.row, position.col);
      if (cells[key]?.locked) return { error: 'Die Zelle ' + key + ' ist gesperrt. Fülle nur in die freien Zellen aus.' };
      const from = sources[index % sources.length];
      const original = cells[address(from.row, from.col)] ?? {};
      if (original.formula) {
        next[key] = { ...cells[key], formula: shiftFormula(original.formula, position.row - from.row, position.col - from.col, size), value: undefined, format: original.format };
      } else {
        const value = values ? values[index] : original;
        next[key] = { ...cells[key], value: value?.value, formula: undefined, format: value?.format ?? original.format };
      }
    }
  }
  return { cells: next };
}

/** Fügt kopierte Zellen an einer Zielposition ein; Formeln werden relativ verschoben. */
export function paste(cells: Cells, clipboard: { rect: Rect; cells: Cells }, at: Position, size: Size): { cells: Cells } | { error: string } {
  const next = { ...cells };
  const rows = at.row - clipboard.rect.top; const cols = at.col - clipboard.rect.left;
  for (const key of rectAddresses(clipboard.rect)) {
    const from = parseAddress(key)!;
    const row = from.row + rows; const col = from.col + cols;
    if (row >= size.rows || col >= size.cols) return { error: 'Der kopierte Bereich passt hier nicht in die Tabelle.' };
    const target = address(row, col);
    if (cells[target]?.locked) return { error: 'Die Zelle ' + target + ' ist gesperrt.' };
    const source = clipboard.cells[key] ?? {};
    next[target] = { ...cells[target], value: source.value, format: source.format,
      formula: source.formula ? shiftFormula(source.formula, rows, cols, size) : undefined };
  }
  return { cells: next };
}

/**
 * Liest eine Adressliste wie „Rot: B2:D2, F4; Blau: A1“. Farbnamen vor einem Doppelpunkt am Anfang
 * eines Abschnitts werden ignoriert. Liefert die Zellen, ob Bereiche verwendet wurden und unbekannte Teile.
 */
export function parseAddressList(text: string, size: Size) {
  const cellsInList = new Set<string>();
  const unknown: string[] = [];
  let usedRange = false;
  const parts = text.replace(/[A-Za-zÄÖÜäöüß]{2,}\s*:/g, ' ').split(/[\s,;]+/).filter(Boolean);
  for (const part of parts) {
    const [from, to, extra] = part.toUpperCase().split(':');
    const start = parseAddress(from);
    const end = to === undefined ? start : parseAddress(to);
    if (!start || !end || extra !== undefined || start.row >= size.rows || start.col >= size.cols || end.row >= size.rows || end.col >= size.cols) {
      unknown.push(part);
      continue;
    }
    if (to !== undefined) usedRange = true;
    for (const key of rectAddresses(rectOf(start, end))) cellsInList.add(key);
  }
  return { cells: cellsInList, usedRange, unknown };
}

/** Kürzeste Zeilenbereiche für eine Menge von Zellen, z. B. „B2:I2, A3:B3“. */
export function rangesFor(keys: Iterable<string>) {
  const set = new Set(keys);
  const byRow = new Map<number, number[]>();
  for (const key of set) { const position = parseAddress(key)!; byRow.set(position.row, [...(byRow.get(position.row) ?? []), position.col]); }
  const ranges: string[] = [];
  for (const row of [...byRow.keys()].sort((a, b) => a - b)) {
    const cols = byRow.get(row)!.sort((a, b) => a - b);
    let start = cols[0];
    for (let index = 1; index <= cols.length; index++) {
      if (cols[index] === cols[index - 1] + 1) continue;
      const end = cols[index - 1];
      ranges.push(start === end ? address(row, start) : address(row, start) + ':' + address(row, end));
      start = cols[index];
    }
  }
  return ranges;
}
