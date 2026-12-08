import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import {
  SheetError, address, computeAll, editText, errorHelp, fill, formatValue, parseEntry, paste, rectAddresses,
  rectLabel, rectOf, referencesIn, toggleAbsolute,
} from './engine.ts';
import type { Cells, Position, Rect, Size } from './engine.ts';
import './sheet.css';

/**
 * Tabellenkalkulation für Finger, Stift, Maus und Tastatur (docs/TABELLENKALKULATION.md).
 * Finger scrollen außerhalb der Griffe, der Stift markiert, Formeln nehmen Bezüge per Antippen auf.
 */
const defaultRowHeight = 44;
const headerHeight = 32;
const headerWidth = 44;
const longPress = 550;
const referenceColors = ['--kind-understand', '--kind-practice', '--kind-apply', '--kind-discover', '--accent', '--kind-check'];
const keys = ['=', '+', '-', '*', '/', '(', ')', ':', ';'];
const functions = ['SUMME', 'MITTELWERT', 'MIN', 'MAX'];
let clipboard: { rect: Rect; cells: Cells } | undefined;

type Drag = { kind: 'select' | 'pick' | 'fill' | 'handle'; pointerId: number; anchor: Position; moved: boolean; startX: number; startY: number };

export function Sheet({ size, cells, onChange, widths, label, marks, notes, renderHelp, palette, onSelectionChange, rowSize }: {
  size: Size; cells: Cells; onChange: (cells: Cells) => void; widths?: number[]; label: string;
  marks?: Record<string, 'ok' | 'wrong'>; notes?: Record<string, string>;
  /** Hilfe zur gewählten Zelle, z. B. gestufte Tipps der Lerneinheit. */
  renderHelp?: (key: string) => ReactNode;
  /** Füllfarben für das Farbwerkzeug; ohne Angabe gibt es kein Farbwerkzeug. */
  palette?: { name: string; color: string }[];
  /** Meldet die gewählte Zelle oder den Bereich, z. B. „C4“ oder „B2:D3“. */
  onSelectionChange?: (label: string) => void;
  /** Zeilenhöhe in Pixeln (Standard 44); quadratische Zellen für Pixelbilder. */
  rowSize?: number;
}) {
  const rowHeight = rowSize ?? defaultRowHeight;
  const columnWidths = useMemo(() => Array.from({ length: size.cols }, (_, index) => widths?.[index] ?? 96), [widths, size.cols]);
  const offsets = useMemo(() => columnWidths.reduce<number[]>((list, width) => [...list, list[list.length - 1] + width], [headerWidth]), [columnWidths]);
  const values = useMemo(() => computeAll(cells, size), [cells, size]);
  const [anchor, setAnchor] = useState<Position>({ row: 1, col: 0 });
  const [focus, setFocus] = useState<Position>({ row: 1, col: 0 });
  const [edit, setEdit] = useState<{ key: string; text: string } | null>(null);
  const [message, setMessage] = useState('');
  const [fillTarget, setFillTarget] = useState<Rect>();
  const [menu, setMenu] = useState<{ x: number; y: number }>();
  const history = useRef<Cells[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef<Drag | undefined>(undefined);
  const pick = useRef<{ start: number; end: number } | null>(null);
  const pickLabel = useRef('');
  const lastTap = useRef<{ key: string; time: number } | undefined>(undefined);
  const pressTimer = useRef<number | undefined>(undefined);
  const id = useId();
  const selection = rectOf(anchor, focus);
  const activeKey = address(focus.row, focus.col);
  const formulaMode = !!edit && edit.text.startsWith('=');
  const references = formulaMode ? referencesIn(edit!.text) : [];
  const selectionLabel = rectLabel(selection);
  useEffect(() => { onSelectionChange?.(selectionLabel); }, [selectionLabel, onSelectionChange]);

  // Stift: Scrollen unterdrücken, damit er präzise markieren kann (Safari meldet touchType „stylus“).
  useEffect(() => {
    const element = grid.current;
    if (!element) return;
    const stop = (event: TouchEvent) => {
      if (Array.from(event.touches).some(touch => (touch as Touch & { touchType?: string }).touchType === 'stylus')) event.preventDefault();
    };
    element.addEventListener('touchstart', stop, { passive: false });
    return () => element.removeEventListener('touchstart', stop);
  }, []);

  function commitCells(next: Cells) {
    history.current = [...history.current.slice(-49), cells];
    onChange(next);
  }
  function undo() {
    const previous = history.current.pop();
    if (previous) { onChange(previous); say('Rückgängig gemacht.'); } else say('Es gibt nichts zum Rückgängigmachen.');
  }
  function say(text: string) { setMessage(text); }
  function select(position: Position, extend = false) {
    setFocus(position);
    if (!extend) setAnchor(position);
    setMenu(undefined);
    const key = address(position.row, position.col);
    const value = values[key];
    setMessage(value instanceof SheetError ? value.code + ': ' + errorHelp[value.code] : notes?.[key] ?? '');
  }
  function startEdit(initial?: string) {
    if (cells[activeKey]?.locked) { say('Die Zelle ' + activeKey + ' ist eine Vorgabe und gesperrt. Du kannst sie in Formeln verwenden.'); return; }
    const text = initial ?? editText(cells[activeKey]);
    setEdit({ key: activeKey, text });
    pick.current = null;
    setMenu(undefined);
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(text.length, text.length); });
  }
  function commitEdit(move?: Position) {
    if (!edit) return true;
    const entry = parseEntry(edit.text, cells[edit.key]);
    if ('error' in entry) { say(entry.error); input.current?.focus(); return false; }
    const before = cells[edit.key];
    const changed = JSON.stringify(before ?? {}) !== JSON.stringify(entry.cell);
    if (changed) commitCells({ ...cells, [edit.key]: entry.cell });
    setEdit(null);
    pick.current = null;
    if (move) select(move);
    grid.current?.focus();
    return true;
  }
  function cancelEdit() { setEdit(null); pick.current = null; setMessage(''); grid.current?.focus(); }

  function setText(text: string, caret: number) {
    setEdit(current => current && { ...current, text });
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(caret, caret); });
  }
  function insertAtCaret(insert: string) {
    if (!edit) { startEdit(insert); return; }
    const element = input.current;
    const start = element?.selectionStart ?? edit.text.length;
    const end = element?.selectionEnd ?? start;
    pick.current = null;
    setText(edit.text.slice(0, start) + insert + edit.text.slice(end), start + insert.length);
  }
  function toggleDollar() {
    if (!edit) return;
    const caret = input.current?.selectionStart ?? edit.text.length;
    const result = toggleAbsolute(edit.text, caret);
    if (result.formula === edit.text) { say('Setze die Schreibmarke in eine Zelladresse, dann wechselt $ zwischen B2, $B$2, B$2 und $B2.'); return; }
    pick.current = null;
    setText(result.formula, result.caret);
  }
  function insertReference(rect: Rect) {
    if (!edit) return;
    const text = rectLabel(rect);
    // Funktionale Updates: schnelle Zugbewegungen bauen nacheinander auf dem jeweils neuesten Text auf.
    const replace = (start: number, end: number) => {
      pick.current = { start, end: start + text.length };
      setEdit(current => current && { ...current, text: current.text.slice(0, start) + text + current.text.slice(end) });
      requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(start + text.length, start + text.length); });
    };
    if (pick.current) {
      if (pick.current.end - pick.current.start === text.length && pickLabel.current === text) return;
      pickLabel.current = text;
      replace(pick.current.start, pick.current.end);
      return;
    }
    const caret = input.current?.selectionStart ?? edit.text.length;
    const before = edit.text.slice(0, caret).trimEnd().slice(-1);
    if (!'=+-*/^(;:'.includes(before) || before === '') {
      say('Setze zuerst ein Rechenzeichen, dann tippe die Zelle an.');
      return;
    }
    pickLabel.current = text;
    replace(caret, caret);
  }

  function positionAt(clientX: number, clientY: number): Position {
    const box = grid.current!.getBoundingClientRect();
    const x = clientX - box.left + grid.current!.scrollLeft;
    const y = clientY - box.top + grid.current!.scrollTop;
    const row = Math.min(size.rows - 1, Math.max(0, Math.floor((y - headerHeight) / rowHeight)));
    let col = offsets.findIndex((offset, index) => index > 0 && x < offset) - 1;
    if (col < 0) col = x < headerWidth ? 0 : size.cols - 1;
    return { row, col: Math.min(size.cols - 1, col) };
  }

  function onGridPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const position = positionAt(event.clientX, event.clientY);
    const key = address(position.row, position.col);
    setMenu(undefined);
    if (formulaMode) {
      event.preventDefault();
      if (key === edit!.key) { say('Eine Formel kann ihre eigene Zelle nicht verwenden.'); return; }
      insertReference(rectOf(position, position));
      drag.current = { kind: 'pick', pointerId: event.pointerId, anchor: position, moved: false, startX: event.clientX, startY: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (edit && !commitEdit()) return;
    const now = Date.now();
    const doubleTap = lastTap.current?.key === key && now - lastTap.current.time < 400;
    lastTap.current = { key, time: now };
    select(position, event.shiftKey);
    if (doubleTap) { requestAnimationFrame(() => startEdit()); return; }
    drag.current = { kind: 'select', pointerId: event.pointerId, anchor: event.shiftKey ? anchor : position, moved: false, startX: event.clientX, startY: event.clientY };
    if (event.pointerType !== 'touch') event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      if (drag.current && !drag.current.moved) { setMenu({ x: event.clientX, y: event.clientY }); drag.current = undefined; }
    }, longPress);
  }
  function onGridPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 8) { current.moved = true; window.clearTimeout(pressTimer.current); }
    if (!current.moved) return;
    const position = positionAt(event.clientX, event.clientY);
    if (current.kind === 'pick') insertReference(rectOf(current.anchor, position));
    else if (current.kind === 'select' && event.pointerType !== 'touch') { setAnchor(current.anchor); setFocus(position); }
    else if (current.kind === 'handle') { setAnchor(current.anchor); setFocus(position); }
    else if (current.kind === 'fill') setFillTarget(fillRect(position));
  }
  function onGridPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    window.clearTimeout(pressTimer.current);
    const current = drag.current;
    drag.current = undefined;
    setFillTarget(undefined);
    if (!current || current.pointerId !== event.pointerId) return;
    // Die Endposition zählt: Browser fassen die letzte Bewegung vor dem Loslassen teils zusammen.
    const position = positionAt(event.clientX, event.clientY);
    const moved = current.moved || Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 8;
    if (!moved) return;
    if (current.kind === 'pick') insertReference(rectOf(current.anchor, position));
    else if (current.kind === 'handle' || (current.kind === 'select' && event.pointerType !== 'touch')) { setAnchor(current.anchor); setFocus(position); }
    else if (current.kind === 'fill') { const target = fillRect(position); if (target) applyFill(target); }
  }
  function onGridPointerCancel() { window.clearTimeout(pressTimer.current); drag.current = undefined; setFillTarget(undefined); }

  function fillRect(position: Position): Rect | undefined {
    const below = position.row - selection.bottom; const above = selection.top - position.row;
    const right = position.col - selection.right; const left = selection.left - position.col;
    const vertical = Math.max(below, above); const horizontal = Math.max(right, left);
    if (vertical <= 0 && horizontal <= 0) return undefined;
    if (vertical >= horizontal) return below > 0 ? { ...selection, bottom: position.row } : { ...selection, top: position.row };
    return right > 0 ? { ...selection, right: position.col } : { ...selection, left: position.col };
  }
  function applyFill(target: Rect) {
    const result = fill(cells, selection, target, size);
    if ('error' in result) { say(result.error); return; }
    commitCells(result.cells);
    setAnchor({ row: target.top, col: target.left });
    setFocus({ row: target.bottom, col: target.right });
    say(rectLabel(selection) + ' wurde nach ' + rectLabel(target) + ' ausgefüllt.');
  }
  function fillDirection(direction: 'down' | 'right') {
    const source = direction === 'down' ? { ...selection, bottom: selection.top } : { ...selection, right: selection.left };
    if (selection.top === selection.bottom && direction === 'down') { say('Markiere zuerst die Startzelle und die Zellen darunter, zum Beispiel D2:D4.'); return; }
    if (selection.left === selection.right && direction === 'right') { say('Markiere zuerst die Startzelle und die Zellen rechts daneben.'); return; }
    const result = fill(cells, source, selection, size);
    if ('error' in result) { say(result.error); return; }
    commitCells(result.cells);
    say(rectLabel(source) + ' wurde nach ' + rectLabel(selection) + ' ausgefüllt.');
  }
  function startHandle(event: ReactPointerEvent, kind: 'fill' | 'handle') {
    event.stopPropagation();
    event.preventDefault();
    if (edit && !commitEdit()) return;
    grid.current?.setPointerCapture(event.pointerId);
    const fixed = kind === 'handle' ? { row: selection.top, col: selection.right } : focus;
    drag.current = { kind, pointerId: event.pointerId, anchor: fixed, moved: false, startX: event.clientX, startY: event.clientY };
  }

  function copy() {
    clipboard = { rect: selection, cells: Object.fromEntries(rectAddresses(selection).map(key => [key, cells[key] ?? {}])) };
    say(rectLabel(selection) + ' wurde kopiert. Wähle das Ziel und tippe auf Einfügen.');
    setMenu(undefined);
  }
  function insertClipboard() {
    setMenu(undefined);
    if (!clipboard) { say('Kopiere zuerst eine Zelle.'); return; }
    const result = paste(cells, clipboard, { row: selection.top, col: selection.left }, size);
    if ('error' in result) { say(result.error); return; }
    commitCells(result.cells);
    say('Eingefügt in ' + address(selection.top, selection.left) + '.');
  }
  function clear() {
    setMenu(undefined);
    const keysToClear = rectAddresses(selection);
    if (keysToClear.some(key => cells[key]?.locked)) { say('Gesperrte Vorgaben lassen sich nicht löschen.'); return; }
    commitCells({ ...cells, ...Object.fromEntries(keysToClear.map(key => [key, { format: cells[key]?.format, fill: cells[key]?.fill }])) });
    say(rectLabel(selection) + ' wurde geleert.');
  }
  function paint(color: string | undefined, name: string) {
    const keysToPaint = rectAddresses(selection).filter(key => !cells[key]?.locked);
    if (!keysToPaint.length) { say('Gesperrte Vorgaben lassen sich nicht einfärben.'); return; }
    commitCells({ ...cells, ...Object.fromEntries(keysToPaint.map(key => [key, { ...cells[key], fill: color }])) });
    say(rectLabel(selection) + (color ? ' ist jetzt ' + name + '.' : ' hat keine Füllfarbe mehr.'));
  }

  function onGridKeyDown(event: ReactKeyboardEvent) {
    const command = event.ctrlKey || event.metaKey;
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (moves[event.key]) {
      event.preventDefault();
      const [dr, dc] = moves[event.key];
      select({ row: Math.min(size.rows - 1, Math.max(0, focus.row + dr)), col: Math.min(size.cols - 1, Math.max(0, focus.col + dc)) }, event.shiftKey);
    } else if (event.key === 'Enter' || event.key === 'F2') { event.preventDefault(); startEdit(); }
    else if (event.key === 'Tab') { event.preventDefault(); select({ row: focus.row, col: Math.min(size.cols - 1, focus.col + 1) }); }
    else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); clear(); }
    else if (command && event.key.toLowerCase() === 'c') { event.preventDefault(); copy(); }
    else if (command && event.key.toLowerCase() === 'v') { event.preventDefault(); insertClipboard(); }
    else if (command && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); }
    else if (command && event.key.toLowerCase() === 'd') { event.preventDefault(); fillDirection('down'); }
    else if (event.key.length === 1 && !command && !event.altKey) { event.preventDefault(); startEdit(event.key); }
    else if (event.key === 'Escape') setMenu(undefined);
  }
  function onInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') { event.preventDefault(); commitEdit({ row: Math.min(size.rows - 1, focus.row + 1), col: focus.col }); }
    else if (event.key === 'Tab') { event.preventDefault(); commitEdit({ row: focus.row, col: Math.min(size.cols - 1, focus.col + 1) }); }
    else if (event.key === 'Escape') { event.preventDefault(); cancelEdit(); }
    else if (event.key === 'F4') { event.preventDefault(); toggleDollar(); }
  }

  const box = (rect: Rect) => ({
    left: offsets[rect.left], top: headerHeight + rect.top * rowHeight,
    width: offsets[rect.right + 1] - offsets[rect.left], height: (rect.bottom - rect.top + 1) * rowHeight,
  });
  const keep = (event: ReactPointerEvent) => event.preventDefault();
  const totalWidth = offsets[offsets.length - 1];
  const selectedValue = values[activeKey];

  return <div className="sheet" aria-label={label} role="group">
    <div className="sheet-bar">
      <output className="sheet-name" aria-label="Namenfeld">{edit ? edit.key : rectLabel(selection)}</output>
      <label className="visually-hidden" htmlFor={id + '-input'}>Bearbeitungsleiste für {edit?.key ?? activeKey}</label>
      <input id={id + '-input'} ref={input} className="sheet-input" value={edit ? edit.text : editText(cells[activeKey])}
        readOnly={!edit && !!cells[activeKey]?.locked} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={160}
        onFocus={() => { if (!edit) startEdit(); }}
        onChange={event => { pick.current = null; setEdit(current => current && { ...current, text: event.target.value }); }}
        onKeyDown={onInputKeyDown} />
      {edit && <>
        <button type="button" className="sheet-confirm" aria-label="Eingabe abbrechen" onPointerDown={keep} onClick={cancelEdit}>✗</button>
        <button type="button" className="sheet-confirm primary" aria-label="Eingabe übernehmen" onPointerDown={keep}
          onClick={() => commitEdit({ row: Math.min(size.rows - 1, focus.row + 1), col: focus.col })}>✓</button>
      </>}
    </div>
    {edit ? <div className="sheet-keys" role="toolbar" aria-label="Formel-Tasten">
      {keys.map(key => <button key={key} type="button" onPointerDown={keep} onClick={() => insertAtCaret(key)}>{key === '*' ? '×' : key === '/' ? '÷' : key}</button>)}
      <button type="button" className="sheet-dollar" onPointerDown={keep} onClick={toggleDollar} aria-label="Bezug fixieren mit Dollarzeichen">$</button>
      {functions.map(name => <button key={name} type="button" className="sheet-function" onPointerDown={keep} onClick={() => insertAtCaret(name + '(')}>{name}</button>)}
    </div> : <div className="sheet-tools" role="toolbar" aria-label="Tabellenwerkzeuge">
      <button type="button" onClick={() => startEdit()}>Bearbeiten</button>
      <button type="button" onClick={() => fillDirection('down')}>Ausfüllen ↓</button>
      <button type="button" onClick={() => fillDirection('right')}>Ausfüllen →</button>
      <button type="button" onClick={copy}>Kopieren</button>
      <button type="button" onClick={insertClipboard}>Einfügen</button>
      <button type="button" onClick={clear}>Leeren</button>
      <button type="button" onClick={undo} aria-label="Rückgängig">↶</button>
      {palette && <span className="sheet-palette" role="group" aria-label="Füllfarbe">
        {palette.map(entry => <button key={entry.color} type="button" className="sheet-swatch" style={{ ['--swatch' as string]: entry.color }}
          aria-label={'Füllfarbe ' + entry.name} title={entry.name} onClick={() => paint(entry.color, entry.name)} />)}
        <button type="button" className="sheet-swatch is-none" aria-label="Keine Füllfarbe" title="Keine Farbe" onClick={() => paint(undefined, 'ohne Farbe')}>⌫</button>
      </span>}
    </div>}
    {/* Feste Höhe während der Bearbeitung: Die Tabelle darf unter Finger oder Stift nicht verrutschen. */}
    {edit && <p className="sheet-references" aria-label="Bezüge in der Formel">
      {formulaMode && references.length
        ? references.map((ref, index) => <span key={ref.start} style={{ ['--ref' as string]: 'var(' + referenceColors[index % referenceColors.length] + ')' }}>{ref.text}</span>)
        : <span className="sheet-references-hint">{formulaMode ? 'Tippe Zellen an oder ziehe über einen Bereich.' : 'Text oder Zahl eingeben, dann ✓.'}</span>}
    </p>}
    <p className={'sheet-message' + (selectedValue instanceof SheetError && !edit ? ' is-error' : '')} role="status">{message}</p>
    {renderHelp && <div className="sheet-help">{renderHelp(edit?.key ?? activeKey)}</div>}
    <div ref={grid} className={'sheet-scroll' + (formulaMode ? ' is-picking' : '')} tabIndex={0} role="grid"
      aria-rowcount={size.rows + 1} aria-colcount={size.cols + 1} aria-activedescendant={id + '-' + activeKey}
      aria-label={label + '. Pfeiltasten wählen Zellen, Eingabe bearbeitet.'}
      onPointerDown={onGridPointerDown} onPointerMove={onGridPointerMove} onPointerUp={onGridPointerUp}
      onPointerCancel={onGridPointerCancel} onKeyDown={onGridKeyDown}
      onContextMenu={event => { event.preventDefault(); setMenu({ x: event.clientX, y: event.clientY }); }}>
      <div className="sheet-grid" style={{ width: totalWidth, height: headerHeight + size.rows * rowHeight,
        gridTemplateColumns: headerWidth + 'px ' + columnWidths.map(width => width + 'px').join(' '),
        gridTemplateRows: headerHeight + 'px repeat(' + size.rows + ', ' + rowHeight + 'px)' }}>
        <div role="row" style={{ display: 'contents' }}>
          <div className="sheet-corner" role="columnheader" aria-label="Zeilen und Spalten" style={{ gridColumn: 1, gridRow: 1 }} />
          {columnWidths.map((_, col) => <div key={'h' + col} role="columnheader" className={'sheet-head' + (col >= selection.left && col <= selection.right ? ' is-active' : '')}
            style={{ gridColumn: col + 2, gridRow: 1 }}>{String.fromCharCode(65 + col)}</div>)}
        </div>
        {Array.from({ length: size.rows }, (_, row) => <div key={'r' + row} className="sheet-row" role="row" style={{ display: 'contents' }}>
          <div role="rowheader" className={'sheet-head' + (row >= selection.top && row <= selection.bottom ? ' is-active' : '')}
            style={{ gridColumn: 1, gridRow: row + 2 }}>{row + 1}</div>
          {columnWidths.map((_, col) => {
            const key = address(row, col);
            const cell = cells[key];
            const value = values[key];
            const text = edit?.key === key ? edit.text : formatValue(value, cell?.format);
            const error = value instanceof SheetError;
            const description = key + (cell?.formula ? ', Formel ' + cell.formula : '') + (text ? ', ' + text : ', leer') + (cell?.locked ? ', gesperrt' : '') + (marks?.[key] === 'wrong' ? ', bitte prüfen' : marks?.[key] === 'ok' ? ', richtig' : '');
            return <div key={key} id={id + '-' + key} role="gridcell" aria-label={description}
              aria-selected={row >= selection.top && row <= selection.bottom && col >= selection.left && col <= selection.right}
              className={'sheet-cell' + (typeof value === 'number' ? ' is-number' : '') + (cell?.locked ? ' is-locked' : '') + (error ? ' is-error' : '')
                + (cell?.formula ? ' has-formula' : '') + (marks?.[key] ? ' mark-' + marks[key] : '')}
              style={{ gridColumn: col + 2, gridRow: row + 2, background: cell?.fill }}>{text}</div>;
          })}
        </div>)}
        {references.map((ref, index) => <div key={'ref' + ref.start} className="sheet-ref" aria-hidden="true"
          style={{ ...box(ref.rect), ['--ref' as string]: 'var(' + referenceColors[index % referenceColors.length] + ')' }} />)}
        {fillTarget && <div className="sheet-fill-preview" aria-hidden="true" style={box(fillTarget)} />}
        <div className="sheet-selection" aria-hidden="true" style={box(selection)}>
          {!edit && <>
            <span className="sheet-handle" title="Markierung vergrößern" onPointerDown={event => startHandle(event, 'handle')} />
            <span className="sheet-fill" title="Ausfüllkästchen" onPointerDown={event => startHandle(event, 'fill')} />
          </>}
        </div>
      </div>
    </div>
    {menu && <div className="sheet-menu" role="menu" style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y + 8, window.innerHeight - 280) }}>
      <button role="menuitem" type="button" onClick={copy}>Kopieren</button>
      <button role="menuitem" type="button" onClick={insertClipboard}>Einfügen</button>
      <button role="menuitem" type="button" onClick={() => { setMenu(undefined); fillDirection('down'); }}>Nach unten ausfüllen</button>
      <button role="menuitem" type="button" onClick={() => { setMenu(undefined); fillDirection('right'); }}>Nach rechts ausfüllen</button>
      <button role="menuitem" type="button" onClick={clear}>Leeren</button>
      <button role="menuitem" type="button" onClick={() => setMenu(undefined)}>Schließen</button>
    </div>}
  </div>;
}

