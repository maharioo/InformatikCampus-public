/**
 * Eigene Pixelfiguren für das Block-Labor (16×16, Blick nach rechts = Richtung 90).
 * Buchstaben stehen für Farben, '.' ist durchsichtig.
 */
export const spriteColors: Record<string, string> = {
  k: '#1d2433', g: '#8d9ab3', l: '#d7deea', c: '#35c4e8', r: '#e0453a',
  y: '#f2b233', o: '#e8772e', w: '#ffffff', b: '#3d7bd9', p: '#b05ad9',
};

export const costumes: Record<string, string[]> = {
  'Bit winkt nicht': [
    '.......rr.......',
    '........k.......',
    '...kkkkkkkkk....',
    '..kllllllllk....',
    '..kllllllckk....',
    '..kllllllcck....',
    '..kllllllllk....',
    '...kkkkkkkkk....',
    '.....kggggk.....',
    '...kkggggggkk...',
    '...kgkggggkgk...',
    '...kgkggggkgk...',
    '.....kggggk.....',
    '.....kk..kk.....',
    '.....kk..kk.....',
    '....kkk..kkk....',
  ],
  'Bit winkt': [
    '.......rr.......',
    '........k.......',
    '...kkkkkkkkk.kk.',
    '..kllllllllk.kgk',
    '..kllllllckk.kgk',
    '..kllllllcck.kgk',
    '..kllllllllk.kgk',
    '...kkkkkkkkk.kk.',
    '.....kggggk.kk..',
    '...kkggggggkk...',
    '...kgkggggk.....',
    '...kgkggggk.....',
    '.....kggggk.....',
    '.....kk..kk.....',
    '.....kk..kk.....',
    '....kkk..kkk....',
  ],
  'Kiki sitzt': [
    '................',
    '................',
    '......kkkk......',
    '.....kyyyyk.....',
    '....kyyywkkk....',
    '....kyyykkkooo..',
    '....kyyyyyyko...',
    '...kkyyyyyyk....',
    '..kyyykyyyyk....',
    '..kyyyykyyyk....',
    '...kyyyyyyk.....',
    '....kkyyyk......',
    '......kk........',
    '......o.o.......',
    '.....oo.oo......',
    '................',
  ],
  'Kiki fliegt': [
    '................',
    '..kk............',
    '..kyk.kkkk......',
    '..kyykyyyyk.....',
    '...kyyyywkkk....',
    '...kyyykkkkooo..',
    '....kyyyyyyko...',
    '...kkyyyyyyk....',
    '...kyyyyyyyk....',
    '...kyyyyyyyk....',
    '....kyyyyyk.....',
    '.....kkyyk......',
    '.......kk.......',
    '................',
    '................',
    '................',
  ],
};

/** Rechtecke je Farbe, zusammengefasst wie bei den Symbolen. */
export function costumeRects(name: string) {
  const rows = costumes[name] ?? [];
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  rows.forEach((row, y) => {
    for (const match of row.matchAll(/([a-z])\1*/g)) rects.push({ x: match.index ?? 0, y, w: match[0].length, fill: spriteColors[match[1]] ?? '#000' });
  });
  return rects;
}
