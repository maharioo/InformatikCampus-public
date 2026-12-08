/**
 * Laufzeit des Block-Labors: führt Programme aus Scratch-ähnlichen Anweisungen für Figuren auf einer Bühne aus.
 * Koordinaten wie in Scratch: x von -240 bis 240, y von -180 bis 180, Richtung 90 = rechts, 0 = oben.
 * Rein funktional bis auf den Zustand der Instanz, ohne Abhängigkeit von Blockly oder vom DOM.
 */

export type SpriteState = {
  name: string;
  x: number;
  y: number;
  direction: number;
  size: number;
  costume: string;
  costumes: string[];
  visible: boolean;
  color: number;
  say?: string;
};

export type Stmt = { id?: string } & (
  | { op: 'move'; steps: number }
  | { op: 'turnRight' | 'turnLeft'; degrees: number }
  | { op: 'goto'; x: number; y: number }
  | { op: 'changeX' | 'changeY'; by: number }
  | { op: 'setX' | 'setY'; to: number }
  | { op: 'pointDirection'; direction: number }
  | { op: 'say'; text: string }
  | { op: 'sayFor'; text: string; secs: number }
  | { op: 'switchCostume'; costume: string }
  | { op: 'nextCostume' }
  | { op: 'changeSize'; by: number }
  | { op: 'setSize'; to: number }
  | { op: 'changeColor'; by: number }
  | { op: 'show' }
  | { op: 'hide' }
  | { op: 'wait'; secs: number }
  | { op: 'repeat'; times: number; body: Stmt[] }
);

export type EventName = 'flag' | 'click';
export type Script = { event: EventName; body: Stmt[] };
/** Programm: Skripte je Figur (Objektname). */
export type Program = Record<string, Script[]>;

/** Attribute, die die Objektkarte zeigt, in fester Reihenfolge. */
export const attributes = ['x', 'y', 'direction', 'size', 'costume', 'visible', 'color'] as const;
export type Attribute = typeof attributes[number];
export const attributeLabels: Record<Attribute, string> = {
  x: 'x-Position', y: 'y-Position', direction: 'Richtung', size: 'Größe', costume: 'Kostüm', visible: 'sichtbar', color: 'Farbeffekt',
};

export const stage = { width: 480, height: 360, minX: -240, maxX: 240, minY: -180, maxY: 180 };

const round = (value: number) => Math.round(value * 100) / 100;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Richtung wie in Scratch in den Bereich -179 bis 180 bringen. */
export function normalizeDirection(direction: number) {
  const value = ((direction + 179) % 360 + 360) % 360 - 179;
  return round(value);
}

export function cloneSprite(sprite: SpriteState): SpriteState {
  return { ...sprite, costumes: [...sprite.costumes] };
}

/** Wendet eine einfache Anweisung auf eine Figur an (ohne Warten und Schleifen). */
export function apply(sprite: SpriteState, stmt: Stmt) {
  switch (stmt.op) {
    case 'move': {
      const radians = (90 - sprite.direction) * Math.PI / 180;
      sprite.x = round(clamp(sprite.x + stmt.steps * Math.cos(radians), stage.minX, stage.maxX));
      sprite.y = round(clamp(sprite.y + stmt.steps * Math.sin(radians), stage.minY, stage.maxY));
      break;
    }
    case 'turnRight': sprite.direction = normalizeDirection(sprite.direction + stmt.degrees); break;
    case 'turnLeft': sprite.direction = normalizeDirection(sprite.direction - stmt.degrees); break;
    case 'goto': sprite.x = round(clamp(stmt.x, stage.minX, stage.maxX)); sprite.y = round(clamp(stmt.y, stage.minY, stage.maxY)); break;
    case 'changeX': sprite.x = round(clamp(sprite.x + stmt.by, stage.minX, stage.maxX)); break;
    case 'changeY': sprite.y = round(clamp(sprite.y + stmt.by, stage.minY, stage.maxY)); break;
    case 'setX': sprite.x = round(clamp(stmt.to, stage.minX, stage.maxX)); break;
    case 'setY': sprite.y = round(clamp(stmt.to, stage.minY, stage.maxY)); break;
    case 'pointDirection': sprite.direction = normalizeDirection(stmt.direction); break;
    case 'say': sprite.say = stmt.text || undefined; break;
    case 'sayFor': sprite.say = stmt.text || undefined; break;
    case 'switchCostume': if (sprite.costumes.includes(stmt.costume)) sprite.costume = stmt.costume; break;
    case 'nextCostume': sprite.costume = sprite.costumes[(sprite.costumes.indexOf(sprite.costume) + 1) % sprite.costumes.length]; break;
    case 'changeSize': sprite.size = round(clamp(sprite.size + stmt.by, 5, 300)); break;
    case 'setSize': sprite.size = round(clamp(stmt.to, 5, 300)); break;
    case 'changeColor': sprite.color = ((round(sprite.color + stmt.by) % 200) + 200) % 200; break;
    case 'show': sprite.visible = true; break;
    case 'hide': sprite.visible = false; break;
    case 'wait': case 'repeat': break;
  }
}

/** Ein Schritt der Ausführung: welche Figur welchen Block ausgeführt hat und welche Attribute sich änderten. */
export type StepEvent = { sprite: string; id?: string; op: Stmt['op']; changed: Attribute[]; values: Partial<Record<Attribute, SpriteState[Attribute]>>; say?: string; time: number };

type Yielded = { stmt: Stmt; wait: number };
type Thread = { sprite: string; script: Script; gen: Generator<Yielded, void, void>; wakeAt: number; order: number; clearSay?: boolean };

function* walk(body: Stmt[], depth = 0): Generator<Yielded, void, void> {
  for (const stmt of body) {
    if (stmt.op === 'repeat') {
      const times = Math.max(0, Math.min(1000, Math.round(stmt.times)));
      for (let index = 0; index < times; index++) {
        yield* walk(stmt.body, depth + 1);
        yield { stmt, wait: 0 };
      }
    } else yield { stmt, wait: stmt.op === 'wait' || stmt.op === 'sayFor' ? Math.max(0, stmt.secs) : 0 };
  }
}

/**
 * Führt Skripte aus. Jede Figur kann mehrere Skripte haben, die wie in Scratch nebeneinander laufen.
 * step() führt genau eine Anweisung des nächsten bereiten Skripts aus. Die Zeit ist virtuell (Sekunden).
 */
export class Runtime {
  sprites: Record<string, SpriteState>;
  time = 0;
  private threads: Thread[] = [];
  private counter = 0;

  constructor(setup: SpriteState[], private program: Program) {
    this.sprites = Object.fromEntries(setup.map(sprite => [sprite.name, cloneSprite(sprite)]));
  }

  /** Startet alle Skripte zu einem Ereignis, bei „click“ nur die der angetippten Figur. */
  trigger(event: EventName, sprite?: string) {
    for (const [name, scripts] of Object.entries(this.program)) {
      if (!this.sprites[name] || (sprite && name !== sprite)) continue;
      for (const script of scripts) if (script.event === event && script.body.length) {
        // Scratch startet ein laufendes Skript bei erneutem Auslösen neu.
        this.threads = this.threads.filter(thread => thread.script !== script);
        this.threads.push({ sprite: name, script, gen: walk(script.body), wakeAt: this.time, order: this.counter++ });
      }
    }
  }

  get running() { return this.threads.length > 0; }

  /** Sekunden bis zur nächsten bereiten Anweisung (0, wenn sofort). */
  nextDelay() {
    if (!this.threads.length) return 0;
    return Math.max(0, Math.min(...this.threads.map(thread => thread.wakeAt)) - this.time);
  }

  step(): StepEvent | null {
    while (this.threads.length) {
      const next = this.threads.reduce((best, thread) => thread.wakeAt < best.wakeAt || (thread.wakeAt === best.wakeAt && thread.order < best.order) ? thread : best);
      this.time = Math.max(this.time, next.wakeAt);
      const sprite = this.sprites[next.sprite];
      if (next.clearSay) { sprite.say = undefined; next.clearSay = false; }
      const result = next.gen.next();
      if (result.done) { this.threads = this.threads.filter(thread => thread !== next); continue; }
      const { stmt, wait } = result.value;
      const before = cloneSprite(sprite);
      apply(sprite, stmt);
      next.wakeAt = this.time + wait;
      next.order = this.counter++;
      if (stmt.op === 'sayFor') next.clearSay = true;
      const changed = attributes.filter(key => before[key] !== sprite[key]);
      const values = Object.fromEntries(changed.map(key => [key, sprite[key]]));
      return { sprite: next.sprite, id: stmt.id, op: stmt.op, changed, values, say: sprite.say, time: this.time };
    }
    return null;
  }

  /** Führt bis zum Ende aus, mit Obergrenze gegen Endlosläufe. */
  runAll(limit = 5000) {
    const events: StepEvent[] = [];
    for (let index = 0; index < limit; index++) {
      const event = this.step();
      if (!event) break;
      events.push(event);
    }
    return events;
  }

  snapshot() {
    return Object.fromEntries(Object.entries(this.sprites).map(([name, sprite]) => [name, cloneSprite(sprite)])) as Record<string, SpriteState>;
  }
}

/** Startet das Programm mit der grünen Fahne und liefert Zustände vorher und nachher sowie die Ablaufspur. */
export function runProgram(setup: SpriteState[], program: Program, event: EventName = 'flag', sprite?: string) {
  const runtime = new Runtime(setup, program);
  const before = runtime.snapshot();
  runtime.trigger(event, sprite);
  const trace = runtime.runAll();
  return { before, after: runtime.snapshot(), trace };
}

/** Welche Attribute haben sich je Figur geändert (Sprechblase zählt nicht als Attribut). */
export function changes(before: Record<string, SpriteState>, after: Record<string, SpriteState>) {
  return Object.fromEntries(Object.keys(before).map(name => [name, attributes.filter(key => before[name][key] !== after[name]?.[key])])) as Record<string, Attribute[]>;
}

/** Anzahl der Anweisungen (ohne Startblöcke), Schleifen mit Inhalt. */
export function countStatements(program: Program) {
  const count = (body: Stmt[]): number => body.reduce((sum, stmt) => sum + 1 + (stmt.op === 'repeat' ? count(stmt.body) : 0), 0);
  return Object.values(program).flat().reduce((sum, script) => sum + count(script.body), 0);
}

/** Verwendete Methodenarten (op) im Programm einer Figur. */
export function opsOf(scripts: Script[] = []) {
  const ops = new Set<Stmt['op']>();
  const visit = (body: Stmt[]) => body.forEach(stmt => { ops.add(stmt.op); if (stmt.op === 'repeat') visit(stmt.body); });
  scripts.forEach(script => visit(script.body));
  return ops;
}

export const distance = (sprite: { x: number; y: number }, point: { x: number; y: number }) => Math.hypot(sprite.x - point.x, sprite.y - point.y);
