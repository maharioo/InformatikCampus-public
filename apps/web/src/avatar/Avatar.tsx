import { optionOf } from './avatar.ts';
import type { AvatarConfig } from './avatar.ts';

/**
 * Pixel-Avatar: Die Bausteine werden auf ein 32×32-Raster gerastert, mit Sprite-Umriss und Schattierung.
 * Ausgabe als SVG mit crispEdges in Vielfachen von 32 px.
 */
export const grid = 32;
const ink = '#1a1220';
type Canvas = (string | null)[][];

function shade(hex: string, factor: number) {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, Math.round(((value >> shift) & 255) * factor)));
  return '#' + [16, 8, 0].map(shift => channel(shift).toString(16).padStart(2, '0')).join('');
}
const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
  ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1;

export function rasterize(config: AvatarConfig): Canvas {
  const background = optionOf(config, 'background').color!;
  const skin = optionOf(config, 'skin').color!;
  const hair = optionOf(config, 'hairColor').color!;
  const shirt = optionOf(config, 'shirt').color!;
  const frame = optionOf(config, 'frame').color;
  const canvas: Canvas = Array.from({ length: grid }, () => Array<string | null>(grid).fill(null));
  const figure: boolean[][] = Array.from({ length: grid }, () => Array<boolean>(grid).fill(false));
  const paint = (test: (x: number, y: number) => boolean, color: string | ((x: number, y: number) => string), body = true) => {
    for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) if (test(x, y)) {
      canvas[y][x] = typeof color === 'string' ? color : color(x, y);
      if (body) figure[y][x] = true;
    }
  };
  const covered = config.hair === 'kopftuch';
  const head = covered ? { cx: 16, cy: 15.5, rx: 6.2, ry: 7.2 } : { cx: 16, cy: 14, rx: 7.6, ry: 8.6 };
  const inHead = (x: number, y: number) => inEllipse(x, y, head.cx, head.cy, head.rx, head.ry);
  const hairShade = (x: number, y: number) => (x + y) % 7 === 0 ? shade(hair, 1.25) : x > 20 ? shade(hair, .82) : hair;
  const cap = (x: number, y: number) => inEllipse(x, y, 16, 13, 8.8, 9.4) && (y < 9 || (y < 13 && (x < 10 || x > 21)));

  // Hintergrund und Muster
  paint(() => true, background, false);
  const dot = 'rgb(255 255 255 / .5)';
  if (config.pattern === 'punkte') paint((x, y) => x % 6 === 2 && y % 6 === (Math.floor(x / 6) % 2 ? 5 : 2), dot, false);
  if (config.pattern === 'pixel') paint((x, y) => [[2, 3], [3, 3], [2, 4], [27, 5], [28, 5], [28, 6], [4, 24], [26, 22], [27, 22], [29, 12]].some(([px, py]) => px === x && py === y), dot, false);
  if (config.pattern === 'schaltkreis') paint((x, y) => (y === 6 && x < 6) || (x === 5 && y >= 6 && y < 12) || (y === 20 && x > 26) || (x === 27 && y > 13 && y <= 20) || (y === 14 && x >= 27), dot, false);

  // Haare hinten
  if (config.hair === 'lang') paint((x, y) => x >= 7 && x <= 24 && y >= 10 && y <= 26, hairShade);
  if (config.hair === 'zoepfe') paint((x, y) => (x >= 6 && x <= 8 || x >= 23 && x <= 25) && y >= 13 && y <= 25, (x, y) => y % 3 === 0 ? shade(hair, .75) : hair);
  if (covered) paint((x, y) => inEllipse(x, y, 16, 15, 10.2, 11.5) || (y >= 22 && Math.abs(x + .5 - 16) <= 9), (x, y) => x > 21 ? shade(hair, .85) : hair);

  // Oberkörper, Hals, Ohren, Kopf
  paint((x, y) => y >= 25 && Math.abs(x + .5 - 16) <= Math.min(15, 7 + (y - 25) * 1.6), (x, y) => x > 20 ? shade(shirt, .85) : shirt);
  if (!covered) paint((x, y) => x >= 13 && x <= 18 && y >= 21 && y <= 25, (_, y) => y <= 22 ? shade(skin, .82) : skin);
  if (!covered) paint((x, y) => (x === 7 || x === 24) && y >= 13 && y <= 15, skin);
  paint(inHead, (x, y) => x > 20 && y > 10 ? shade(skin, .9) : skin);

  // Gesicht: Formen als kleine Raster. k = Umriss, w = Weiß, i = Augenfarbe, b = Braue, r = Mundinneres, p = Pflaster
  const eyeY = covered ? 15 : 14;
  const set = (x: number, y: number, color: string) => { if (y >= 0 && y < grid && x >= 0 && x < grid) canvas[y][x] = color; };
  const iris = optionOf(config, 'eyeColor').color!;
  const brow = covered ? '#3a2a20' : shade(hair, .55);
  const palette: Record<string, string> = { k: ink, w: '#ffffff', i: iris, b: brow, r: '#b5303f', p: '#f0cf9a', q: '#d8ad6e' };
  const stamp = (rows: string[], left: number, bottom: number, mirror = false) => rows.forEach((row, index) => {
    const y = bottom - (rows.length - 1 - index);
    [...(mirror ? [...row].reverse().join('') : row)].forEach((char, dx) => { if (palette[char]) set(left + dx, y, palette[char]); });
  });
  const eyeShapes: Record<string, string[]> = {
    rund: ['wi', 'ik'], gross: ['kk', 'wi', 'ik'], mandel: ['kkk', 'wik'], froh: ['.kk.', 'k..k'],
    wimpern: ['k.k', 'wi.', 'ik.'], zu: ['kkk'],
  };
  // Spiegelachse zwischen den Spalten 15 und 16: links x ↔ rechts 31 − x. Beim Kopftuch rückt alles 1 Pixel zur Mitte.
  const inset = covered ? 1 : 0;
  const leftOf = (w: number) => (w === 2 ? 11 : 10) + inset;
  const rightOf = (w: number) => 31 - (leftOf(w) + w - 1);
  const eyeLeft = config.eyes === 'zwinkern' ? eyeShapes.rund : eyeShapes[config.eyes] ?? eyeShapes.rund;
  const eyeRight = config.eyes === 'zwinkern' ? eyeShapes.zu : eyeShapes[config.eyes] ?? eyeShapes.rund;
  const width = (rows: string[]) => rows[0].length;
  stamp(eyeLeft, leftOf(width(eyeLeft)), eyeY);
  stamp(eyeRight, rightOf(width(eyeRight)), eyeY, config.eyes === 'wimpern');
  const browTop = eyeY - Math.max(eyeLeft.length, eyeRight.length);
  const browShapes: Record<string, [string[], string[], number, number]> = {
    gerade: [['bbb'], ['bbb'], 0, 0], hoch: [['bbb'], ['bbb'], 1, 1], buschig: [['bbb', 'bbb'], ['bbb', 'bbb'], 0, 0],
    entschlossen: [['bb.', '..b'], ['.bb', 'b..'], 0, 0], frech: [['bbb'], ['bbb'], 0, 1],
  };
  const browShape = browShapes[config.brows];
  if (browShape) {
    stamp(browShape[0], 10 + inset, browTop - 1 - browShape[2]);
    stamp(browShape[1], 19 - inset, browTop - 1 - browShape[3]);
  }
  set(16, eyeY + 2, shade(skin, .82));
  const mouthY = eyeY + 4;
  const mouths: Record<string, string[]> = {
    laecheln: ['k....k', '.kkkk.'], grinsen: ['kkkkkk', 'kwwwwk', '.kkkk.'], lachen: ['kkkkkk', 'krrrrk', '.kkkk.'],
    zahnluecke: ['kkkkkk', 'kwkwwk', '.kkkk.'], ruhig: ['.kkkk.'], staunen: ['..kk..', '.krrk.', '..kk..'],
    zunge: ['k....k', '.kkkk.', '..rr..'], schief: ['.....k', 'kkkkk.'],
  };
  const mouth = mouths[config.mouth] ?? mouths.laecheln;
  stamp(mouth, 13, mouthY - 1 + Math.min(1, mouth.length - 1));
  const cheek = eyeY + 2;
  if (config.details === 'sommersprossen') for (const [x, y] of [[10, cheek], [12, cheek + 1], [11, cheek + 2], [21, cheek], [19, cheek + 1], [20, cheek + 2]]) set(x, y, shade(skin, .72));
  if (config.details === 'rouge') for (const x of [10, 11, 20, 21]) set(x, cheek + 1, shade(skin, .86));
  if (config.details === 'pflaster') stamp(['pqp', 'pqp'], 19, cheek + 2);
  if (config.details === 'muttermal') set(21, cheek + 2, shade(skin, .55));

  // Haare vorne
  if (config.hair === 'kurz' || config.hair === 'zoepfe') paint(cap, hairShade);
  if (config.hair === 'dutt') { paint(cap, hairShade); paint((x, y) => inEllipse(x, y, 16, 3.5, 3.2, 3), hairShade); }
  if (config.hair === 'lang') paint((x, y) => inEllipse(x, y, 16, 13, 8.8, 9.4) && (y < 9 || (y < 21 && (x < 10 || x > 21))), hairShade);
  if (config.hair === 'locken') paint((x, y) => y <= 12 && [[10, 9, 3.4], [13, 6, 3.6], [17, 5.4, 3.6], [21, 7, 3.4], [23.5, 10, 3], [8, 12, 2.6], [24.5, 12.5, 2.4]]
    .some(([cx, cy, r]) => inEllipse(x, y, cx, cy, r, r)), (x, y) => (x * 3 + y) % 5 === 0 ? shade(hair, 1.3) : hair);
  if (config.hair === 'rasiert' || config.hair === 'iro') paint((x, y) => inEllipse(x, y, 16, 13.5, 7.8, 8.8) && y < 8, shade(hair, .9));
  if (config.hair === 'iro') paint((x, y) => x >= 15 && x <= 16 && y >= 0 && y <= 7, hairShade);
  if (covered) paint((x, y) => inEllipse(x, y, 16, 15, 10.2, 11.5) && y < 10, (x, y) => (x + y) % 9 === 0 ? shade(hair, 1.2) : hair);

  // Accessoires
  const frameColor = ink;
  if (config.accessory === 'brille-rund' || config.accessory === 'brille-eckig') {
    for (const left of [10, 17]) for (let x = left; x <= left + 4; x++) for (let y = eyeY - 2; y <= eyeY + 1; y++) {
      const edge = x === left || x === left + 4 || y === eyeY - 2 || y === eyeY + 1;
      const corner = (x === left || x === left + 4) && (y === eyeY - 2 || y === eyeY + 1);
      if (edge && !(corner && config.accessory === 'brille-rund')) set(x, y, frameColor);
    }
    set(15, eyeY - 1, frameColor); set(16, eyeY - 1, frameColor);
  }
  if (config.accessory === 'kopfhoerer') {
    paint((x, y) => y < 12 && inEllipse(x, y, 16, 13, 10, 10.5) && !inEllipse(x, y, 16, 13, 8.6, 9.2), '#2b3448');
    paint((x, y) => (x >= 5 && x <= 7 || x >= 24 && x <= 26) && y >= 11 && y <= 17, (x) => x === 5 || x === 26 ? '#b8860b' : '#e3aa22');
  }
  // Kopfbedeckungen
  const hat = config.hat;
  if (hat === 'muetze') {
    paint((x, y) => inEllipse(x, y, 16, 10, 9, 7.5) && y <= 9, (x, y) => y >= 8 ? '#a33a2c' : (x + y) % 4 === 0 ? '#e25a46' : '#c9483a');
    paint((x, y) => inEllipse(x, y, 16, 2.5, 2.2, 2), '#f5f0e6');
  }
  if (hat === 'cap') {
    paint((x, y) => inEllipse(x, y, 16, 10, 8.8, 6.5) && y <= 9, (x) => x > 20 ? '#b44e1f' : '#d9622b');
    paint((x, y) => y >= 9 && y <= 10 && x >= 16 && x <= 27, '#9c3f16');
  }
  if (hat === 'krone') {
    paint((x, y) => (y >= 3 && y <= 5 && x >= 10 && x <= 21) || (y >= 1 && y < 3 && [10, 13, 16, 18, 21].some(px => Math.abs(x - px) < 1)), '#f2b233');
    set(15, 4, '#2448be'); set(16, 4, '#2448be');
  }
  if (hat === 'kletterhelm') {
    paint((x, y) => inEllipse(x, y, 16, 10, 9.4, 7.5) && y <= 9, (x, y) => (x === 13 || x === 19) && y < 7 ? '#1d2433' : x > 21 ? '#c2362a' : '#e0453a');
    paint((x, y) => (x === 8 || x === 23) && y >= 10 && y <= 15, '#1d2433');
    paint((x, y) => y === 16 && (x === 9 || x === 22), '#1d2433');
  }
  if (hat === 'detektiv') {
    paint((x, y) => inEllipse(x, y, 16, 10, 9, 7) && y <= 9, (x, y) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? '#8a6a3f' : '#a9844f');
    paint((x, y) => y === 9 && ((x >= 5 && x <= 8) || (x >= 23 && x <= 26)), '#6e5330');
    paint((x, y) => (x === 8 || x === 23) && y >= 10 && y <= 14, '#8a6a3f');
  }
  if (hat === 'bauhelm') {
    paint((x, y) => inEllipse(x, y, 16, 9.5, 8.8, 6.5) && y <= 9, (x) => x >= 15 && x <= 16 ? '#d99a00' : x > 21 ? '#e8ad10' : '#f5c518');
    paint((x, y) => y === 9 && x >= 5 && x <= 26, '#d99a00');
  }
  if (hat === 'barett') {
    paint((x, y) => inEllipse(x, y, 15, 7.5, 10, 3.6) && y <= 9, (x, y) => (x + y) % 6 === 0 ? '#c8463a' : '#b0392f');
    paint((x, y) => x === 15 && y >= 2 && y <= 3, '#7c241c');
  }
  if (hat === 'propeller') {
    paint((x, y) => inEllipse(x, y, 16, 9.5, 8.8, 6.5) && y <= 9, (x) => x <= 12 ? '#e0453a' : x <= 19 ? '#f2b233' : '#3d7bd9');
    paint((x, y) => y === 9 && x >= 6 && x <= 25, '#2448be');
    paint((x, y) => (x === 15 || x === 16) && y >= 1 && y <= 3, '#5b6577');
    paint((x, y) => y === 1 && ((x >= 9 && x <= 14) || (x >= 17 && x <= 22)), (x) => x < 16 ? '#2e9e78' : '#1f7a5c');
  }
  if (hat === 'antenne') {
    paint((x, y) => y < 12 && inEllipse(x, y, 16, 13, 9.8, 10.2) && !inEllipse(x, y, 16, 13, 8.4, 8.8), '#5b6577');
    paint((x, y) => (x === 11 || x === 20) && y >= 2 && y <= 5, '#5b6577');
    paint((x, y) => inEllipse(x, y, 11.5, 1.8, 1.6, 1.6) || inEllipse(x, y, 20.5, 1.8, 1.6, 1.6), (x) => x < 16 ? '#e0453a' : '#2e9e78');
  }
  if (hat === 'tarnkappe') {
    paint((x, y) => inEllipse(x, y, 16, 12, 10.6, 10) && y < 10, (x, y) => (x * 7 + y * 3) % 11 === 0 ? '#4b4e74' : '#34365a');
    paint((x, y) => (x <= 8 || x >= 23) && y >= 10 && y <= 20 && inEllipse(x, y, 16, 15, 10.6, 12), '#34365a');
  }

  // Sprite-Umriss um die Figur
  const outline: [number, number][] = [];
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
    if (figure[y][x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => figure[y + dy]?.[x + dx])) outline.push([x, y]);
  }
  for (const [x, y] of outline) canvas[y][x] = ink;

  // Rahmen
  if (frame) paint((x, y) => x < 2 || y < 2 || x >= grid - 2 || y >= grid - 2, (x, y) => (x + y) % 2 ? frame : shade(frame, .8), false);
  return canvas;
}

/** Fasst gleichfarbige Pixel einer Zeile zu Rechtecken zusammen. */
export function toRects(canvas: Canvas) {
  const rects: { x: number; y: number; w: number; color: string }[] = [];
  canvas.forEach((row, y) => {
    let x = 0;
    while (x < grid) {
      const color = row[x];
      let end = x + 1;
      while (end < grid && row[end] === color) end++;
      if (color) rects.push({ x, y, w: end - x, color });
      x = end;
    }
  });
  return rects;
}

/** Rundet auf ein Vielfaches von 32 px, damit jeder Avatar-Pixel scharf bleibt. */
export function avatarSize(size: number) {
  return Math.max(grid, Math.round(size / grid) * grid);
}

export function Avatar({ config, size = 96, label, view = 'full' }: { config: AvatarConfig; size?: number; label?: string; view?: 'full' | 'face' }) {
  const pixels = avatarSize(size);
  // Gesichtsausschnitt: 16 × 16 Pixel um Augen und Mund, für Vorschauen von Augen, Brauen, Mund und Details.
  const viewBox = view === 'face' ? '8 7 16 16' : '0 0 ' + grid + ' ' + grid;
  return <svg className="avatar" width={pixels} height={pixels} viewBox={viewBox} shapeRendering="crispEdges"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {toRects(rasterize(config)).map(rect => <rect key={rect.x + '-' + rect.y} x={rect.x} y={rect.y} width={rect.w} height="1" fill={rect.color} />)}
  </svg>;
}
