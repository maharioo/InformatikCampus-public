import { describe, expect, it } from 'vitest';
import { changes, countStatements, normalizeDirection, Runtime, runProgram } from './runtime.ts';
import type { SpriteState } from './runtime.ts';
import { programFrom, scriptsFrom, workspaceFor } from './program.ts';

const bit: SpriteState = { name: 'Bit', x: 0, y: 0, direction: 90, size: 100, costume: 'A', costumes: ['A', 'B'], visible: true, color: 0 };

describe('Laufzeit', () => {
  it('bewegt in Blickrichtung wie Scratch', () => {
    const { after } = runProgram([bit], { Bit: [{ event: 'flag', body: [
      { op: 'move', steps: 60 }, { op: 'turnRight', degrees: 90 }, { op: 'move', steps: 60 }, { op: 'changeSize', by: 50 },
    ] }] });
    expect(after.Bit).toMatchObject({ x: 60, y: -60, direction: 180, size: 150 });
  });

  it('Reihenfolge der Sequenz entscheidet', () => {
    const start = { ...bit, x: -150, y: -60 };
    const a = runProgram([start], { Bit: [{ event: 'flag', body: [{ op: 'move', steps: 150 }, { op: 'turnLeft', degrees: 90 }, { op: 'move', steps: 150 }] }] });
    const c = runProgram([start], { Bit: [{ event: 'flag', body: [{ op: 'move', steps: 150 }, { op: 'move', steps: 150 }, { op: 'turnLeft', degrees: 90 }] }] });
    expect(a.after.Bit).toMatchObject({ x: 0, y: 90, direction: 0 });
    expect(c.after.Bit).toMatchObject({ x: 150, y: -60, direction: 0 });
  });

  it('hält Richtung im Bereich -179 bis 180 und Figuren auf der Bühne', () => {
    expect(normalizeDirection(270)).toBe(-90);
    expect(normalizeDirection(-180)).toBe(180);
    const { after } = runProgram([bit], { Bit: [{ event: 'flag', body: [{ op: 'move', steps: 1000 }] }] });
    expect(after.Bit.x).toBe(240);
  });

  it('wechselt Kostüme reihum, Farbeffekt läuft im Kreis', () => {
    const { after } = runProgram([bit], { Bit: [{ event: 'flag', body: [{ op: 'nextCostume' }, { op: 'nextCostume' }, { op: 'nextCostume' }, { op: 'changeColor', by: 150 }, { op: 'changeColor', by: 100 }] }] });
    expect(after.Bit.costume).toBe('B');
    expect(after.Bit.color).toBe(50);
  });

  it('lässt Skripte zweier Figuren nebeneinander laufen und wartet virtuell', () => {
    const kiki = { ...bit, name: 'Kiki' };
    const runtime = new Runtime([bit, kiki], {
      Bit: [{ event: 'flag', body: [{ op: 'wait', secs: 1 }, { op: 'move', steps: 10 }] }],
      Kiki: [{ event: 'flag', body: [{ op: 'move', steps: 5 }] }],
    });
    runtime.trigger('flag');
    const order = runtime.runAll().map(event => event.sprite + ':' + event.op);
    expect(order).toEqual(['Bit:wait', 'Kiki:move', 'Bit:move']);
    expect(runtime.time).toBe(1);
  });

  it('Sprechblase mit Dauer verschwindet, ohne Dauer bleibt sie', () => {
    expect(runProgram([bit], { Bit: [{ event: 'flag', body: [{ op: 'sayFor', text: 'Hallo', secs: 2 }] }] }).after.Bit.say).toBeUndefined();
    expect(runProgram([bit], { Bit: [{ event: 'flag', body: [{ op: 'say', text: 'Hallo' }] }] }).after.Bit.say).toBe('Hallo');
  });

  it('Klick startet nur die Skripte der angetippten Figur', () => {
    const kiki = { ...bit, name: 'Kiki' };
    const program = { Bit: [{ event: 'click' as const, body: [{ op: 'move' as const, steps: 10 }] }], Kiki: [{ event: 'click' as const, body: [{ op: 'nextCostume' as const }] }] };
    const { before, after } = runProgram([bit, kiki], program, 'click', 'Kiki');
    expect(changes(before, after)).toEqual({ Bit: [], Kiki: ['costume'] });
  });

  it('Wiederholung führt den Inhalt mehrfach aus', () => {
    const { after } = runProgram([bit], { Bit: [{ event: 'flag', body: [{ op: 'repeat', times: 4, body: [{ op: 'move', steps: 50 }, { op: 'turnRight', degrees: 90 }] }] }] });
    expect(after.Bit).toMatchObject({ x: 0, y: 0, direction: 90 });
  });
});

describe('Blockly-Format', () => {
  it('übersetzt hin und zurück, lose Blöcke laufen nicht', () => {
    const scripts = [{ event: 'flag' as const, body: [{ op: 'move' as const, steps: 30 }, { op: 'repeat' as const, times: 2, body: [{ op: 'say' as const, text: 'Hi' }] }] }];
    const json = workspaceFor(scripts);
    json.blocks!.blocks.push({ type: 'motion_movesteps', fields: { STEPS: 99 } });
    const back = scriptsFrom(json);
    expect(back).toEqual([{ event: 'flag', body: [{ op: 'move', steps: 30, id: undefined }, { op: 'repeat', times: 2, id: undefined, body: [{ op: 'say', text: 'Hi', id: undefined }] }] }]);
    expect(countStatements(programFrom({ Bit: json }))).toBe(3);
  });

  it('liest Zahlen mit Komma und gesperrte Blöcke', () => {
    const json = workspaceFor([{ event: 'flag', body: [{ op: 'wait', secs: 1 }] }], { locked: true });
    expect(json.blocks!.blocks[0].movable).toBe(false);
    json.blocks!.blocks[0].next!.block!.fields = { DURATION: '0,5' };
    expect(scriptsFrom(json)[0].body[0]).toMatchObject({ op: 'wait', secs: 0.5 });
  });
});
