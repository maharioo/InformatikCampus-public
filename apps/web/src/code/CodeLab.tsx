import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { BlockEditor } from './BlockEditor.tsx';
import { costumeRects } from './sprites.ts';
import { attributeLabels, attributes, cloneSprite, Runtime, stage } from './runtime.ts';
import type { Attribute, EventName, Program, SpriteState, StepEvent } from './runtime.ts';
import { looseBlocks, programFrom, workspaceFor } from './program.ts';
import type { WorkspaceJson } from './program.ts';
import './code.css';

export type Marker = { x: number; y: number; label: string; kind?: 'ziel' | 'nest' };
export type LabResult = { event: EventName; sprite?: string; before: Record<string, SpriteState>; after: Record<string, SpriteState>; trace: StepEvent[]; program: Program };

const directionWords: Record<number, string> = { 90: 'rechts', [-90]: 'links', 0: 'oben', 180: 'unten' };
export function formatAttribute(key: Attribute, value: SpriteState[Attribute]) {
  if (key === 'direction') return String(value) + (directionWords[value as number] ? ' (' + directionWords[value as number] + ')' : '');
  if (key === 'visible') return value ? 'ja' : 'nein';
  if (key === 'size') return String(value) + ' %';
  return String(value);
}

const opWords: Record<string, string> = {
  move: 'gehe … er Schritt', turnRight: 'drehe dich ↻', turnLeft: 'drehe dich ↺', goto: 'gehe zu x: y:', changeX: 'ändere x', setX: 'setze x',
  changeY: 'ändere y', setY: 'setze y', pointDirection: 'setze Richtung', say: 'sage', sayFor: 'sage … für … Sekunden',
  switchCostume: 'wechsle zu Kostüm', nextCostume: 'nächstes Kostüm', changeSize: 'ändere Größe', setSize: 'setze Größe',
  changeColor: 'ändere Effekt Farbe', show: 'zeige dich', hide: 'verstecke dich', wait: 'warte', repeat: 'wiederhole',
};

/** Objektkarte wie im Unterricht: runde Ecken, Objektname : KLASSE, Attribute mit Attributwerten. */
export function ObjectCard({ sprite, changed = [] }: { sprite: SpriteState; changed?: Attribute[] }) {
  return <div className="object-card">
    <p className="object-card-title"><strong>{sprite.name}</strong> : FIGUR</p>
    <dl>{attributes.map(key => <div key={key} className={changed.includes(key) ? 'is-changed' : undefined}>
      <dt>{attributeLabels[key]}</dt><dd>{formatAttribute(key, sprite[key])}</dd>
    </div>)}</dl>
  </div>;
}

function SpriteView({ sprite, onTap }: { sprite: SpriteState; onTap?: (name: string, event: ReactPointerEvent) => void }) {
  const scale = 3 * sprite.size / 100;
  const rects = useMemo(() => costumeRects(sprite.costume), [sprite.costume]);
  if (!sprite.visible) return null;
  return <g className="stage-sprite" transform={`translate(${sprite.x} ${-sprite.y}) rotate(${sprite.direction - 90}) scale(${scale}) translate(-8 -8)`}
    style={sprite.color ? { filter: `hue-rotate(${Math.round(sprite.color * 1.8)}deg)` } : undefined}
    onPointerDown={onTap ? event => onTap(sprite.name, event) : undefined} role="img" aria-label={sprite.name}>
    <rect x={-2} y={-2} width={20} height={20} fill="transparent" />
    {rects.map((rect, index) => <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />)}
  </g>;
}

function Bubble({ sprite }: { sprite: SpriteState }) {
  if (!sprite.say || !sprite.visible) return null;
  const width = Math.min(220, 16 + sprite.say.length * 7.4);
  const height = 30;
  const x = Math.max(stage.minX + 4, Math.min(stage.maxX - width - 4, sprite.x + 14));
  const y = Math.max(stage.minY + 4, -sprite.y - 24 * sprite.size / 100 - height - 8);
  return <g className="stage-bubble" aria-live="polite">
    <rect x={x} y={y} width={width} height={height} />
    <path d={`M${x + 12} ${y + height}l-6 10l14-10`} />
    <text x={x + 8} y={y + 20}>{sprite.say.length > 28 ? sprite.say.slice(0, 27) + '…' : sprite.say}</text>
  </g>;
}

/** Bühne mit Koordinatengitter wie in Scratch (480 × 360). Antippen zeigt die Koordinaten der Stelle. */
export function Stage({ sprites, markers = [], grid = true, onSpriteTap, label }: {
  sprites: SpriteState[]; markers?: Marker[]; grid?: boolean; onSpriteTap?: (name: string) => void; label: string;
}) {
  const [point, setPoint] = useState<{ x: number; y: number }>();
  const svg = useRef<SVGSVGElement>(null);
  function locate(event: ReactPointerEvent) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    setPoint({ x: Math.round(local.x), y: Math.round(-local.y) });
  }
  const lines = [-180, -120, -60, 0, 60, 120, 180];
  return <figure className="stage">
    <svg ref={svg} viewBox="-240 -180 480 360" role="img" aria-label={label} onPointerDown={locate} shapeRendering="crispEdges">
      <rect x={-240} y={-180} width={480} height={360} className="stage-bg" />
      {grid && <g className="stage-grid" aria-hidden="true">
        {[-240, ...lines, 240].map(x => <line key={'x' + x} x1={x} x2={x} y1={-180} y2={180} className={x === 0 ? 'axis' : undefined} />)}
        {lines.map(y => <line key={'y' + y} x1={-240} x2={240} y1={y} y2={y} className={y === 0 ? 'axis' : undefined} />)}
        {lines.filter(x => x !== 0 && Math.abs(x) < 240).map(x => <text key={'tx' + x} x={x + 3} y={14}>{x}</text>)}
        {lines.filter(y => y !== 0 && Math.abs(y) < 180).map(y => <text key={'ty' + y} x={4} y={-y - 4}>{y}</text>)}
        <text x={226} y={14}>x</text><text x={6} y={-166}>y</text>
      </g>}
      {markers.map(marker => <g key={marker.label} className={'stage-marker is-' + (marker.kind ?? 'ziel')} transform={`translate(${marker.x} ${-marker.y})`}>
        <rect x={-18} y={-18} width={36} height={36} />
        <text y={-24} textAnchor="middle">{marker.label}</text>
      </g>)}
      {sprites.map(sprite => <SpriteView key={sprite.name} sprite={sprite} onTap={onSpriteTap ? name => onSpriteTap(name) : undefined} />)}
      {sprites.map(sprite => <Bubble key={sprite.name} sprite={sprite} />)}
      {point && <g className="stage-point" transform={`translate(${point.x} ${-point.y})`} aria-hidden="true"><path d="M-6 0h12M0 -6v12" /></g>}
    </svg>
    <figcaption>{point ? `Angetippt: x: ${point.x}  y: ${point.y}` : 'Tippe auf die Bühne, um Koordinaten zu sehen.'}</figcaption>
  </figure>;
}

/**
 * Block-Labor: Bühne, Objektkarten, Figurenauswahl und Blockly-Arbeitsfläche.
 * Mit der grünen Fahne starten die Figuren wieder an ihrem Startplatz, damit Ergebnisse vergleichbar sind.
 */
export function CodeLab({ id, label, sprites: setup, start, toolbox, codeFor, readOnly, markers, grid = true, cards = true, onResult, onProgram, slowByDefault = true }: {
  id: string;
  label: string;
  sprites: SpriteState[];
  start: Program;
  toolbox: string[];
  /** Figuren, deren Skripte sichtbar sind (Standard: alle). */
  codeFor?: string[];
  readOnly?: boolean;
  markers?: Marker[];
  grid?: boolean;
  /** Objektkarten unter der Bühne zeigen. */
  cards?: boolean;
  onResult?: (result: LabResult) => void;
  onProgram?: (program: Program) => void;
  slowByDefault?: boolean;
}) {
  const editable = codeFor ?? setup.map(sprite => sprite.name);
  const initial = useMemo(() => Object.fromEntries(setup.map(sprite => [sprite.name, workspaceFor(start[sprite.name] ?? [], { locked: readOnly })])), [setup, start, readOnly]);
  const [workspaces, setWorkspaces] = useState<Record<string, WorkspaceJson>>(initial);
  const [revision, setRevision] = useState(0);
  const [current, setCurrent] = useState(editable[0]);
  const [view, setView] = useState<Record<string, SpriteState>>(() => Object.fromEntries(setup.map(sprite => [sprite.name, cloneSprite(sprite)])));
  const [changed, setChanged] = useState<Record<string, Attribute[]>>({});
  const [running, setRunning] = useState(false);
  const [slow, setSlow] = useState(slowByDefault);
  const [highlight, setHighlight] = useState<string>();
  const [trace, setTrace] = useState<StepEvent[]>([]);
  const runtime = useRef<Runtime | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const run = useRef<{ event: EventName; sprite?: string; before: Record<string, SpriteState>; trace: StepEvent[] } | null>(null);
  const program = useMemo(() => programFrom(workspaces), [workspaces]);
  const latest = useRef({ program, onResult, slow });
  latest.current = { program, onResult, slow };

  useEffect(() => { onProgram?.(program); }, [program, onProgram]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** Übernimmt ausgeführte Schritte in Ablaufspur und Anzeige, hervorgehoben wird der letzte. */
  const sync = useCallback((events: (StepEvent | null)[]) => {
    const engine = runtime.current;
    if (!engine) return;
    setView(engine.snapshot());
    const done = events.filter((event): event is StepEvent => Boolean(event));
    const last = done[done.length - 1];
    if (!last) return;
    setChanged({ [last.sprite]: last.changed });
    setHighlight(last.id);
    run.current?.trace.push(...done);
    setTrace(run.current ? [...run.current.trace] : []);
  }, []);

  const finish = useCallback(() => {
    const engine = runtime.current;
    window.clearTimeout(timer.current);
    setRunning(false);
    setHighlight(undefined);
    if (!engine || !run.current) return;
    const result: LabResult = { ...run.current, after: engine.snapshot(), program: latest.current.program };
    run.current = null;
    latest.current.onResult?.(result);
  }, []);

  const pump = useCallback(() => {
    const engine = runtime.current;
    if (!engine) return;
    if (latest.current.slow) sync([engine.step()]);
    else {
      const events: (StepEvent | null)[] = [];
      for (let index = 0; index < 500 && engine.running && engine.nextDelay() === 0; index++) events.push(engine.step());
      // Nach einer Wartezeit ist die nächste Anweisung erst jetzt bereit.
      if (!events.length && engine.running) events.push(engine.step());
      sync(events);
    }
    if (!engine.running) { finish(); return; }
    const wait = engine.nextDelay() * 1000;
    timer.current = window.setTimeout(pump, latest.current.slow ? Math.max(450, wait) : Math.max(16, wait));
  }, [finish, sync]);

  function begin(event: EventName, sprite?: string, paused = false) {
    window.clearTimeout(timer.current);
    const fresh = event === 'flag';
    const base = fresh ? setup.map(cloneSprite) : Object.values(view).map(entry => ({ ...cloneSprite(entry), say: undefined }));
    const engine = runtime.current && !fresh && running ? runtime.current : new Runtime(base, latest.current.program);
    if (engine !== runtime.current) {
      runtime.current = engine;
      run.current = { event, sprite, before: engine.snapshot(), trace: [] };
      setTrace([]);
    }
    engine.trigger(event, sprite);
    setView(engine.snapshot());
    setChanged({});
    setRunning(true);
    if (!paused) timer.current = window.setTimeout(pump, latest.current.slow ? 250 : 0);
  }

  function stepOnce() {
    window.clearTimeout(timer.current);
    if (!runtime.current?.running) begin('flag', undefined, true);
    const engine = runtime.current;
    if (!engine) return;
    sync([engine.step()]);
    if (!engine.running) finish();
  }

  function stop() {
    window.clearTimeout(timer.current);
    runtime.current = null;
    run.current = null;
    setRunning(false);
    setHighlight(undefined);
  }

  function resetStage() {
    stop();
    setView(Object.fromEntries(setup.map(sprite => [sprite.name, cloneSprite(sprite)])));
    setChanged({});
    setTrace([]);
  }

  function resetCode() {
    stop();
    setWorkspaces(initial);
    setRevision(value => value + 1);
  }

  const onChange = useCallback((sprite: string, json: WorkspaceJson) => setWorkspaces(previous => ({ ...previous, [sprite]: json })), []);
  const hasClick = Object.values(program).some(scripts => scripts.some(script => script.event === 'click'));
  const loose = looseBlocks(workspaces[current]);
  const sprite = setup.find(entry => entry.name === current) ?? setup[0];

  return <div className="code-lab" id={id}>
    <div className="code-lab-stage">
      <div className="code-lab-controls" role="group" aria-label="Programm steuern">
        <button type="button" className="code-flag" onClick={() => begin('flag')} aria-label="Grüne Fahne: Programm starten">
          <svg viewBox="0 0 12 12" width="24" height="24" aria-hidden="true" shapeRendering="crispEdges"><path fill="#2b7a2e" d="M2 1h1v10H2z" /><path fill="#4cbf56" d="M3 1h6v1h1v4H9v1H3z" /></svg>
          Start
        </button>
        <button type="button" onClick={stepOnce}>Einzelschritt</button>
        <button type="button" onClick={stop} disabled={!running} aria-label="Stopp">■ Stopp</button>
        <button type="button" onClick={resetStage}>Bühne zurücksetzen</button>
        <label className="code-speed"><input type="checkbox" checked={slow} onChange={event => setSlow(event.target.checked)} /> Zeitlupe</label>
      </div>
      <Stage sprites={Object.values(view)} markers={markers} grid={grid} label={label + ': Bühne'}
        onSpriteTap={hasClick ? name => begin('click', name) : undefined} />
      {hasClick && <p className="code-note">Tippe eine Figur auf der Bühne an, um „Wenn diese Figur angeklickt wird“ auszulösen.</p>}
      {cards && <div className="object-cards">{Object.values(view).map(entry => <ObjectCard key={entry.name} sprite={entry} changed={changed[entry.name]} />)}</div>}
      <details className="code-trace">
        <summary>Ablaufspur ({trace.length} Schritte)</summary>
        {trace.length ? <ol>{trace.slice(-40).map((event, index) => <li key={index}>
          <strong>{event.sprite}</strong>: {opWords[event.op]}{event.changed.length ? ' → ' + event.changed.map(key => attributeLabels[key] + ' ' + formatAttribute(key, event.values[key] ?? '')).join(', ') : ''}{(event.op === 'say' || event.op === 'sayFor') && event.say ? ' → „' + event.say + '“' : ''}
        </li>)}</ol> : <p>Noch nichts ausgeführt.</p>}
      </details>
    </div>
    <div className="code-lab-editor">
      {editable.length > 1 && <div className="code-sprites" role="tablist" aria-label="Figur wählen">
        {editable.map(name => <button key={name} type="button" role="tab" aria-selected={current === name} onClick={() => setCurrent(name)}>
          <svg viewBox="0 0 16 16" width="32" height="32" aria-hidden="true" shapeRendering="crispEdges">
            {costumeRects(setup.find(entry => entry.name === name)?.costume ?? '').map((rect, index) => <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />)}
          </svg>{name}
        </button>)}
      </div>}
      <p className="code-editing">{readOnly ? 'Programm von' : 'Skripte von'} <strong>{current}</strong></p>
      <BlockEditor sprite={current} workspace={workspaces[current] ?? { blocks: { languageVersion: 0, blocks: [] } }} onChange={onChange}
        toolbox={toolbox} costumes={sprite.costumes} readOnly={readOnly} highlight={highlight} label={label + ': Blöcke von ' + current} revision={revision} />
      {!readOnly && loose > 0 && <p className="code-note">Blöcke ohne gelben Startblock oben laufen nicht. Hänge sie unter „Wenn … angeklickt wird“.</p>}
      {!readOnly && <button type="button" className="code-reset" onClick={resetCode}>Blöcke neu anfangen</button>}
    </div>
  </div>;
}
