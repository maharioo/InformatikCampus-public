/**
 * Blöcke im Scratch-Stil für Blockly: gleiche Kategorien, Farben, deutsche Texte und Namen (opcode) wie in Scratch 3.
 * Wird erst geladen, wenn ein Block-Labor sichtbar wird.
 */
import * as Blockly from 'blockly/core';
import * as De from 'blockly/msg/de';

Blockly.setLocale(De as unknown as Record<string, string>);

export const categories = [
  { name: 'Bewegung', colour: '#4c97ff', prefix: 'motion_' },
  { name: 'Aussehen', colour: '#9966ff', prefix: 'looks_' },
  { name: 'Ereignisse', colour: '#ffbf00', prefix: 'event_' },
  { name: 'Steuerung', colour: '#ffab19', prefix: 'control_' },
] as const;

const colourFor = (type: string) => categories.find(category => type.startsWith(category.prefix))?.colour ?? '#4c97ff';

const flag = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#45993d" d="M2 1h1v10H2z"/><path fill="#4cbf56" d="M3 1h6v1h1v4H9v1H3z"/></svg>');
const turnRight = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" fill="none" stroke="#fff" stroke-width="1.6"><path d="M3 9a4 4 0 1 1 6-3"/><path d="M7 5l2 1.5 1.5-2"/></svg>');
const turnLeft = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" fill="none" stroke="#fff" stroke-width="1.6"><path d="M9 9a4 4 0 1 0-6-3"/><path d="M5 5L3 6.5 1.5 4.5"/></svg>');

/** Kostüme der gerade bearbeiteten Figur, für die Auswahlliste „wechsle zu Kostüm“. */
let activeCostumes: string[] = ['Kostüm 1'];
export function setActiveCostumes(costumes: string[]) { activeCostumes = costumes.length ? costumes : ['Kostüm 1']; }

const num = (name: string, value: number) => ({ type: 'field_number', name, value });
const text = (name: string, value: string) => ({ type: 'field_input', name, text: value });

type Def = { message0: string; args0?: object[]; hat?: boolean; c?: boolean };
const defs: Record<string, Def> = {
  event_whenflagclicked: { message0: 'Wenn %1 angeklickt wird', args0: [{ type: 'field_image', src: flag, width: 24, height: 24, alt: 'grüne Fahne' }], hat: true },
  event_whenthisspriteclicked: { message0: 'Wenn diese Figur angeklickt wird', hat: true },
  motion_movesteps: { message0: 'gehe %1 er Schritt', args0: [num('STEPS', 10)] },
  motion_turnright: { message0: 'drehe dich %1 um %2 Grad', args0: [{ type: 'field_image', src: turnRight, width: 22, height: 22, alt: 'nach rechts' }, num('DEGREES', 15)] },
  motion_turnleft: { message0: 'drehe dich %1 um %2 Grad', args0: [{ type: 'field_image', src: turnLeft, width: 22, height: 22, alt: 'nach links' }, num('DEGREES', 15)] },
  motion_gotoxy: { message0: 'gehe zu x: %1 y: %2', args0: [num('X', 0), num('Y', 0)] },
  motion_changexby: { message0: 'ändere x um %1', args0: [num('DX', 10)] },
  motion_setx: { message0: 'setze x auf %1', args0: [num('X', 0)] },
  motion_changeyby: { message0: 'ändere y um %1', args0: [num('DY', 10)] },
  motion_sety: { message0: 'setze y auf %1', args0: [num('Y', 0)] },
  motion_pointindirection: { message0: 'setze Richtung auf %1 Grad', args0: [num('DIRECTION', 90)] },
  looks_sayforsecs: { message0: 'sage %1 für %2 Sekunden', args0: [text('MESSAGE', 'Hallo!'), num('SECS', 2)] },
  looks_say: { message0: 'sage %1', args0: [text('MESSAGE', 'Hallo!')] },
  looks_nextcostume: { message0: 'wechsle zum nächsten Kostüm' },
  looks_changesizeby: { message0: 'ändere Größe um %1', args0: [num('CHANGE', 10)] },
  looks_setsizeto: { message0: 'setze Größe auf %1 %%', args0: [num('SIZE', 100)] },
  looks_changeeffectby: { message0: 'ändere Effekt Farbe um %1', args0: [num('CHANGE', 25)] },
  looks_show: { message0: 'zeige dich' },
  looks_hide: { message0: 'verstecke dich' },
  control_wait: { message0: 'warte %1 Sekunden', args0: [num('DURATION', 1)] },
  control_repeat: { message0: 'wiederhole %1 mal %2', args0: [num('TIMES', 10), { type: 'input_statement', name: 'SUBSTACK' }], c: true },
};

for (const [type, def] of Object.entries(defs)) {
  Blockly.Blocks[type] = {
    init(this: Blockly.Block) {
      this.jsonInit({
        message0: def.message0, args0: def.args0 ?? [], colour: colourFor(type), inputsInline: true,
        ...(def.hat ? { nextStatement: null } : { previousStatement: null, nextStatement: null }),
      });
      if (def.hat) this.hat = 'cap';
    },
  };
}

Blockly.Blocks.looks_switchcostumeto = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField('wechsle zu Kostüm')
      .appendField(new Blockly.FieldDropdown(() => activeCostumes.map(costume => [costume, costume] as [string, string])), 'COSTUME');
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour(colourFor('looks_'));
  },
};

export const allBlockTypes = [...Object.keys(defs), 'looks_switchcostumeto'];

/** Werkzeugkasten mit den Kategorien von Scratch, nur die freigegebenen Blöcke, leere Kategorien entfallen. */
export function toolboxFor(types: string[]) {
  const order = [...Object.keys(defs), 'looks_switchcostumeto'];
  const allowed = order.filter(type => types.includes(type));
  return {
    kind: 'categoryToolbox',
    contents: categories.flatMap(category => {
      const blocks = allowed.filter(type => type.startsWith(category.prefix));
      return blocks.length ? [{ kind: 'category', name: category.name, colour: category.colour, contents: blocks.map(type => ({ kind: 'block', type })) }] : [];
    }),
  };
}

const theme = Blockly.Theme.defineTheme('campus-scratch', {
  name: 'campus-scratch',
  base: Blockly.Themes.Classic,
  fontStyle: { family: '"Helvetica Neue", Helvetica, Arial, sans-serif', weight: '600', size: 12 },
  componentStyles: { flyoutOpacity: 0.96, scrollbarOpacity: 0.5 },
  startHats: true,
});

export function inject(host: HTMLElement, options: { toolbox: string[]; readOnly?: boolean; scale?: number }) {
  return Blockly.inject(host, {
    renderer: 'zelos',
    theme,
    readOnly: options.readOnly ?? false,
    toolbox: options.readOnly ? undefined : toolboxFor(options.toolbox),
    // Keine Grafiken oder Töne von fremden Servern: Zoom und Löschen über eigene Tasten bzw. Zurückziehen in die Blockliste.
    trashcan: false,
    sounds: false,
    media: './blockly-media/',
    // Zahlen und Texte direkt im Block bearbeiten statt im Systemdialog, den Blockly auf Tablets sonst öffnet.
    modalInputs: false,
    move: { scrollbars: true, drag: true, wheel: false },
    zoom: { controls: false, wheel: false, startScale: options.scale ?? 0.8, maxScale: 1.6, minScale: 0.4, pinch: true },
    grid: { spacing: 24, length: 2, colour: '#d4d9e2', snap: false },
  });
}

export { Blockly };
