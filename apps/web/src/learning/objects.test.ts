import { describe, expect, it } from 'vitest';
import { explanationOk, isSquareWalk, predictExpected, showCriteria } from './ObjectsLesson.tsx';
import { distance, runProgram } from '../code/runtime.ts';
import type { Program, SpriteState, Stmt } from '../code/runtime.ts';
import { blockSpecs } from '../code/program.ts';
import { avatarParts } from '../avatar/avatar.ts';
import lesson from '../../../../content/r8/objekte-buehne.json' with { type: 'json' };

const bit = lesson.sprites.bit as SpriteState;
const kiki = lesson.sprites.kiki as SpriteState;
const flag = (body: Stmt[]): Program[string] => [{ event: 'flag', body }];

describe('P1 Bit und Kiki auf der Bühne', () => {
  it('hat 100 XP und Kompetenzen aus der Lehrplanmatrix', () => {
    expect(lesson.milestones.reduce((sum, milestone) => sum + milestone.xp, 0)).toBe(100);
    expect(lesson.competencies).toEqual(['R8-3-K1']);
    expect(lesson.topics).toEqual(['R8-3-I1']);
  });

  it('Einstieg: nur Programm A erreicht das Tor, B nicht', () => {
    const start = { ...bit, ...lesson.discover.start };
    const ends = (lesson.discover.programs as Stmt[][]).map(body => runProgram([start], { Bit: flag(body) }).after.Bit);
    expect(distance(ends[0], lesson.discover.target)).toBeLessThanOrEqual(12);
    expect(distance(ends[1], lesson.discover.target)).toBeGreaterThan(12);
  });

  it('Vorhersage: erwartete Werte nach der Sequenz', () => {
    expect(predictExpected).toMatchObject({ x: 60, y: -60, direction: 180, size: 150 });
  });

  it('Ziel ist mit den freigegebenen Blöcken erreichbar, ohne „gehe zu“', () => {
    expect(lesson.toolboxes.goal).not.toContain('motion_gotoxy');
    const { after } = runProgram([bit], { Bit: flag([{ op: 'move', steps: 240 }, { op: 'turnLeft', degrees: 90 }, { op: 'move', steps: 180 }]) });
    expect(distance(after.Bit, lesson.goal.target)).toBeLessThanOrEqual(lesson.goal.tolerance);
  });

  it('Fehlersuche: das vorgegebene Programm verfehlt das Nest, mit einer verbesserten Drehung klappt es', () => {
    const start = { ...kiki, ...lesson.debug.start };
    const program = lesson.debug.program as Stmt[];
    expect(distance(runProgram([start], { Kiki: flag(program) }).after.Kiki, lesson.debug.nest)).toBeGreaterThan(lesson.debug.tolerance);
    const fixed = program.map(stmt => stmt.op === 'turnRight' ? { op: 'turnLeft' as const, degrees: stmt.degrees } : stmt);
    expect(distance(runProgram([start], { Kiki: flag(fixed) }).after.Kiki, lesson.debug.nest)).toBeLessThanOrEqual(lesson.debug.tolerance);
  });

  it('Zusatzaufgabe erkennt ein Quadrat und lehnt Hin und Zurück ab', () => {
    const start = { ...bit, x: 0, y: 0 };
    const side: Stmt[] = [{ op: 'move', steps: 50 }, { op: 'turnRight', degrees: 90 }];
    const square = runProgram([start], { Bit: flag([...side, ...side, ...side, ...side]) });
    expect(isSquareWalk(square)).toBe(true);
    const split = runProgram([start], { Bit: flag([{ op: 'move', steps: 25 }, { op: 'move', steps: 25 }, { op: 'turnLeft', degrees: 90 }, ...[0, 1, 2].flatMap(() => [{ op: 'move' as const, steps: 50 }, { op: 'turnLeft' as const, degrees: 90 }])]) });
    expect(isSquareWalk(split)).toBe(true);
    const back = runProgram([start], { Bit: flag([{ op: 'move', steps: 50 }, { op: 'turnRight', degrees: 180 }, { op: 'move', steps: 50 }, { op: 'turnRight', degrees: 180 }]) });
    expect(isSquareWalk(back)).toBe(false);
    const rectangle = runProgram([start], { Bit: flag([{ op: 'move', steps: 80 }, { op: 'turnRight', degrees: 90 }, { op: 'move', steps: 40 }, { op: 'turnRight', degrees: 90 }, { op: 'move', steps: 80 }, { op: 'turnRight', degrees: 90 }, { op: 'move', steps: 40 }, { op: 'turnRight', degrees: 90 }]) });
    expect(isSquareWalk(rectangle)).toBe(false);
  });

  it('Lernprodukt: Kriterien aus dem Lauf und Erklärung', () => {
    const program: Program = { Bit: flag([{ op: 'move', steps: 60 }, { op: 'turnLeft', degrees: 90 }]), Kiki: flag([{ op: 'nextCostume' }, { op: 'changeSize', by: 50 }]) };
    const result = { event: 'flag' as const, ...runProgram([bit, kiki], program), program };
    expect(showCriteria(result)).toEqual([true, true, true]);
    const onlyBit: Program = { Bit: flag([{ op: 'move', steps: 60 }, { op: 'move', steps: 10 }, { op: 'move', steps: 10 }, { op: 'move', steps: 10 }]), Kiki: [] };
    expect(showCriteria({ event: 'flag', ...runProgram([bit, kiki], onlyBit), program: onlyBit })).toEqual([false, true, false]);
    expect(explanationOk('Der Block gehe 60er Schritt hat bei Bit die x-Position von -120 auf -60 geändert.')).toBe(true);
    expect(explanationOk('Das war toll und hat Spaß gemacht, wirklich.')).toBe(false);
  });

  it('nutzt nur bekannte Blöcke, Belohnungen existieren, keine Buchverweise', () => {
    const known = new Set([...Object.keys(blockSpecs), 'event_whenflagclicked', 'event_whenthisspriteclicked']);
    Object.values(lesson.toolboxes).flat().forEach(type => expect(known.has(type)).toBe(true));
    const hats = avatarParts.find(part => part.id === 'hat')!.options;
    expect(hats.find(option => option.id === lesson.bonus[0].reward)?.unlock).toEqual({ bonus: 'P1:quadrat' });
    expect(JSON.stringify(lesson)).not.toMatch(/Schulbuch|Buchseite|Seite \d|\bS\. \d/);
  });
});
