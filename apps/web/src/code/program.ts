/**
 * Übersetzung zwischen dem JSON-Speicherformat von Blockly und den Skripten der Laufzeit.
 * Blocktypen tragen die Namen der entsprechenden Scratch-Blöcke (opcode), damit Programme übertragbar bleiben.
 * Bewusst ohne Import von Blockly, damit es ohne Browser getestet werden kann.
 */
import type { EventName, Program, Script, Stmt } from './runtime.ts';

export type BlockJson = {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, string | number>;
  inputs?: Record<string, { block?: BlockJson }>;
  next?: { block?: BlockJson };
  deletable?: boolean;
  movable?: boolean;
  editable?: boolean;
};
export type WorkspaceJson = { blocks?: { languageVersion: number; blocks: BlockJson[] } };

export const hats: Record<string, EventName> = { event_whenflagclicked: 'flag', event_whenthisspriteclicked: 'click' };
export const hatFor: Record<EventName, string> = { flag: 'event_whenflagclicked', click: 'event_whenthisspriteclicked' };

type Spec = { op: Stmt['op']; fields: [string, string][]; text?: string[] };
/** Blocktyp → Anweisung, Feldname → Eigenschaft. Felder in text sind Texte, alle anderen Zahlen. */
export const blockSpecs: Record<string, Spec> = {
  motion_movesteps: { op: 'move', fields: [['STEPS', 'steps']] },
  motion_turnright: { op: 'turnRight', fields: [['DEGREES', 'degrees']] },
  motion_turnleft: { op: 'turnLeft', fields: [['DEGREES', 'degrees']] },
  motion_gotoxy: { op: 'goto', fields: [['X', 'x'], ['Y', 'y']] },
  motion_changexby: { op: 'changeX', fields: [['DX', 'by']] },
  motion_setx: { op: 'setX', fields: [['X', 'to']] },
  motion_changeyby: { op: 'changeY', fields: [['DY', 'by']] },
  motion_sety: { op: 'setY', fields: [['Y', 'to']] },
  motion_pointindirection: { op: 'pointDirection', fields: [['DIRECTION', 'direction']] },
  looks_say: { op: 'say', fields: [['MESSAGE', 'text']], text: ['MESSAGE'] },
  looks_sayforsecs: { op: 'sayFor', fields: [['MESSAGE', 'text'], ['SECS', 'secs']], text: ['MESSAGE'] },
  looks_switchcostumeto: { op: 'switchCostume', fields: [['COSTUME', 'costume']], text: ['COSTUME'] },
  looks_nextcostume: { op: 'nextCostume', fields: [] },
  looks_changesizeby: { op: 'changeSize', fields: [['CHANGE', 'by']] },
  looks_setsizeto: { op: 'setSize', fields: [['SIZE', 'to']] },
  looks_changeeffectby: { op: 'changeColor', fields: [['CHANGE', 'by']] },
  looks_show: { op: 'show', fields: [] },
  looks_hide: { op: 'hide', fields: [] },
  control_wait: { op: 'wait', fields: [['DURATION', 'secs']] },
  control_repeat: { op: 'repeat', fields: [['TIMES', 'times']] },
};
const typeFor = Object.fromEntries(Object.entries(blockSpecs).map(([type, spec]) => [spec.op, type])) as Record<Stmt['op'], string>;

const toNumber = (value: unknown) => {
  const number = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(number) ? number : 0;
};

function stmtFrom(block: BlockJson): Stmt | null {
  const spec = blockSpecs[block.type];
  if (!spec) return null;
  const stmt: Record<string, unknown> = { op: spec.op, id: block.id };
  for (const [field, key] of spec.fields) stmt[key] = spec.text?.includes(field) ? String(block.fields?.[field] ?? '') : toNumber(block.fields?.[field]);
  if (spec.op === 'repeat') stmt.body = bodyFrom(block.inputs?.SUBSTACK?.block);
  return stmt as Stmt;
}

/** Folgt der Kette von Blöcken ab einem Block. */
export function bodyFrom(first?: BlockJson): Stmt[] {
  const body: Stmt[] = [];
  for (let block = first; block; block = block.next?.block) {
    const stmt = stmtFrom(block);
    if (stmt) body.push(stmt);
  }
  return body;
}

/** Skripte einer Figur: nur Ketten unter einem Startblock laufen, lose Blöcke werden wie in Scratch ignoriert. */
export function scriptsFrom(workspace: WorkspaceJson | undefined): Script[] {
  return (workspace?.blocks?.blocks ?? []).flatMap(block => hats[block.type] ? [{ event: hats[block.type], body: bodyFrom(block.next?.block) }] : []);
}

/** Anzahl loser Blöcke ohne Startblock (für einen Hinweis an die Lernenden). */
export function looseBlocks(workspace: WorkspaceJson | undefined) {
  return (workspace?.blocks?.blocks ?? []).filter(block => !hats[block.type]).length;
}

export function programFrom(workspaces: Record<string, WorkspaceJson | undefined>): Program {
  return Object.fromEntries(Object.entries(workspaces).map(([name, workspace]) => [name, scriptsFrom(workspace)]));
}

function blockFor(stmt: Stmt, locked: boolean): BlockJson {
  const type = typeFor[stmt.op];
  const spec = blockSpecs[type];
  const fields: Record<string, string | number> = {};
  for (const [field, key] of spec.fields) fields[field] = (stmt as Record<string, unknown>)[key] as string | number;
  const block: BlockJson = { type, ...(spec.fields.length ? { fields } : {}) };
  if (stmt.op === 'repeat') block.inputs = { SUBSTACK: { block: chain(stmt.body, locked) } };
  if (locked) Object.assign(block, { deletable: false, movable: false, editable: false });
  return block;
}

function chain(body: Stmt[], locked: boolean): BlockJson | undefined {
  let first: BlockJson | undefined;
  let last: BlockJson | undefined;
  for (const stmt of body) {
    const block = blockFor(stmt, locked);
    if (last) last.next = { block }; else first = block;
    last = block;
  }
  return first;
}

/** Erzeugt Blockly-JSON aus Skripten, untereinander angeordnet. locked sperrt alle Blöcke (zum Lesen). */
export function workspaceFor(scripts: Script[], options: { locked?: boolean } = {}): WorkspaceJson {
  let y = 24;
  const blocks = scripts.map(script => {
    const block: BlockJson = { type: hatFor[script.event], x: 24, y };
    const body = chain(script.body, Boolean(options.locked));
    if (body) block.next = { block: body };
    if (options.locked) Object.assign(block, { deletable: false, movable: false, editable: false });
    y += 80 + 56 * script.body.length;
    return block;
  });
  return { blocks: { languageVersion: 0, blocks } };
}
