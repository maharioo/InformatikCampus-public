import { useEffect, useRef, useState } from 'react';
import type { WorkspaceJson } from './program.ts';

type BlocksModule = typeof import('./blocks.ts');
type Workspace = ReturnType<BlocksModule['inject']>;

/** Wie in Scratch: Skripte beginnen oben links in der Arbeitsfläche. */
function toTopLeft(workspace: Workspace) {
  const box = workspace.getBlocksBoundingBox();
  const scale = workspace.scale;
  workspace.scroll(-(box.left * scale) + 16, -(box.top * scale) + 16);
}

/**
 * Blockly-Arbeitsfläche im Scratch-Stil. Lädt Blockly erst, wenn die Fläche sichtbar ist,
 * und lädt beim Wechsel der Figur (sprite) deren Blöcke.
 */
export function BlockEditor({ sprite, workspace, onChange, toolbox, costumes, readOnly, highlight, label, revision = 0 }: {
  sprite: string;
  workspace: WorkspaceJson;
  onChange: (sprite: string, json: WorkspaceJson) => void;
  toolbox: string[];
  costumes: string[];
  readOnly?: boolean;
  highlight?: string;
  label: string;
  /** Erhöhen, um den Inhalt von außen neu zu laden (etwa „Neu anfangen“). */
  revision?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const ws = useRef<Workspace | null>(null);
  const mod = useRef<BlocksModule | null>(null);
  const loading = useRef(false);
  const shown = useRef<string | null>(null);
  const latest = useRef({ sprite, workspace, onChange, costumes });
  latest.current = { sprite, workspace, onChange, costumes };
  const [status, setStatus] = useState<'waiting' | 'ready' | 'error'>('waiting');

  // Erst einbetten, wenn die Fläche eine Größe hat (Aufgaben im Schrittwähler sind anfangs ausgeblendet).
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    const observer = new ResizeObserver(() => {
      if (!element.offsetWidth || !element.offsetHeight) return;
      if (ws.current && mod.current) { mod.current.Blockly.svgResize(ws.current); return; }
      if (loading.current) return;
      loading.current = true;
      import('./blocks.ts').then(blocks => {
        if (disposed) return;
        mod.current = blocks;
        blocks.setActiveCostumes(latest.current.costumes);
        const workspaceSvg = blocks.inject(element, { toolbox, readOnly, scale: element.offsetWidth < 520 ? 0.7 : 0.85 });
        ws.current = workspaceSvg;
        load(latest.current.sprite, latest.current.workspace);
        workspaceSvg.addChangeListener(event => {
          if (loading.current || event.isUiEvent || readOnly) return;
          const json = blocks.Blockly.serialization.workspaces.save(workspaceSvg) as WorkspaceJson;
          latest.current.onChange(shown.current ?? latest.current.sprite, json);
        });
        setStatus('ready');
      }).catch(() => setStatus('error'));
    });
    observer.observe(element);
    return () => { disposed = true; observer.disconnect(); ws.current?.dispose(); ws.current = null; loading.current = false; };
    // Toolbox und Lesemodus gelten für die ganze Lebensdauer der Fläche.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function load(name: string, json: WorkspaceJson) {
    const workspaceSvg = ws.current;
    const blocks = mod.current;
    if (!workspaceSvg || !blocks) return;
    loading.current = true;
    blocks.setActiveCostumes(latest.current.costumes);
    blocks.Blockly.Events.disable();
    try {
      workspaceSvg.clear();
      blocks.Blockly.serialization.workspaces.load(json as object, workspaceSvg);
      toTopLeft(workspaceSvg);
    } finally {
      blocks.Blockly.Events.enable();
      loading.current = false;
    }
    shown.current = name;
    // IDs der geladenen Blöcke zurückmelden, damit die Ausführung sie hervorheben kann.
    if (!readOnly) latest.current.onChange(name, blocks.Blockly.serialization.workspaces.save(workspaceSvg) as WorkspaceJson);
  }

  // Figur gewechselt oder Inhalt von außen ersetzt (etwa „Neu anfangen“).
  const loaded = useRef({ sprite: '', revision: -1 });
  useEffect(() => {
    if (status !== 'ready') return;
    if (loaded.current.sprite === sprite && loaded.current.revision === revision) return;
    loaded.current = { sprite, revision };
    // Direkt nach dem Einbetten ist die Figur schon geladen.
    if (shown.current === sprite && revision === 0) return;
    load(sprite, latest.current.workspace);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprite, status, revision]);

  useEffect(() => {
    const workspaceSvg = ws.current;
    if (!workspaceSvg) return;
    workspaceSvg.highlightBlock(highlight && workspaceSvg.getBlockById(highlight) ? highlight : null);
  }, [highlight, status]);

  return <div className="block-editor" role="region" aria-label={label}>
    <div ref={host} className="block-editor-host" />
    {status === 'ready' && <div className="block-editor-zoom" role="group" aria-label="Ansicht der Blöcke">
      <button type="button" aria-label="Blöcke größer" onClick={() => ws.current?.zoomCenter(1)}>+</button>
      <button type="button" aria-label="Blöcke kleiner" onClick={() => ws.current?.zoomCenter(-1)}>−</button>
      <button type="button" aria-label="Blöcke nach oben links holen" onClick={() => ws.current && toTopLeft(ws.current)}>◎</button>
    </div>}
    {status === 'waiting' && <p className="block-editor-status">Blöcke werden geladen …</p>}
    {status === 'error' && <p className="block-editor-status">Die Blöcke konnten nicht geladen werden. Lade die Seite neu.</p>}
  </div>;
}
