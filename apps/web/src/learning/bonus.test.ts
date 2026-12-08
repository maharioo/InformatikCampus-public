import { expect, test } from 'vitest';
import trip from '../../../../content/r8/klassenausflug.json' with { type: 'json' };
import information from '../../../../content/r8/informationssystem.json' with { type: 'json' };
import career from '../../../../content/r8/berufe-entscheiden.json' with { type: 'json' };
import privacy from '../../../../content/r8/datenschutz.json' with { type: 'json' };
import { avatarParts } from '../avatar/avatar.ts';
import { bonusJob } from './CareerLesson.tsx';
import { budgetCells, budgetSize, withInputs } from './budget.ts';
import { earnedBonuses } from './progress.ts';
import type { Unit } from './progress.ts';
import { valueAt } from '../sheet/engine.ts';

const units = [trip, information, career, privacy];

test('jede Zusatzaufgabe belohnt einen Hut mit passendem Freischaltschlüssel und hat beide Sprachfassungen', () => {
  const hats = avatarParts.find(part => part.id === 'hat')!.options;
  for (const unit of units) for (const bonus of unit.bonus) {
    const hat = hats.find(option => option.id === bonus.reward);
    expect(hat?.unlock?.bonus, unit.id + ':' + bonus.id).toBe(unit.id + ':' + bonus.id);
    expect(bonus.task.de && bonus.task['de-einfach'] && bonus.title['de-einfach']).toBeTruthy();
    expect(unit.milestones.some(milestone => milestone.id === bonus.id)).toBe(false);
  }
});

test('Zusatzaufgaben geben keine XP, schalten aber frei', () => {
  const unit = { id: trip.id, title: trip.title, icon: 'sheet', badge: trip.badge, milestones: trip.milestones, bonus: trip.bonus } as Unit;
  expect([...earnedBonuses([unit], { [trip.id]: ['absage'] })]).toEqual(['T2-T3:absage']);
});

test('alle Zusatzaufgaben sind eindeutig lösbar', () => {
  // Klassenausflug: mit Absage gibt es einen Plan unter 15 €
  let cells = budgetCells(trip.scenario);
  const formulas: Record<string, string> = { D2: '=B2*C2', D3: '=B3*C3', D4: '=B4*C4', E2: '=D2*(1+$G$2/100)', E3: '=D3*(1+$G$2/100)', E4: '=D4*(1+$G$2/100)', E5: '=SUMME(E2:E4)', E6: '=E5/G3' };
  for (const [key, formula] of Object.entries(formulas)) cells = { ...cells, [key]: { ...cells[key], formula } };
  const options = trip.planOptions as unknown as { id: string; set: Record<string, number> }[];
  const cancel = options.find(option => option.id === 'cancel')!;
  const choices = options.filter(option => option.id !== 'cancel');
  const solvable = choices.some((first, index) => choices.slice(index + 1).some(second =>
    (valueAt('E6', withInputs(cells, { ...first.set, ...second.set, ...cancel.set }), budgetSize) as number) <= trip.scenario.limit));
  expect(solvable).toBe(true);
  // D1: mindestens vier Einstellungen mit genau einem Treffer
  const topics = ['', ...new Set(information.catalog.map(item => item.topic))];
  const singles = topics.flatMap(topic => [5, 10, 15].filter(minutes => information.catalog.filter(item => (!topic || item.topic === topic) && item.minutes <= minutes).length === 1));
  expect(singles.length).toBeGreaterThanOrEqual(4);
  // D2 und D3
  expect(bonusJob).toBe('kfz');
  expect(privacy.bonusOptions[privacy.bonusAnswer]).toBe('KartoPlus');
  expect(privacy.bonusPolicy.de.filter(sentence => sentence.includes('Standort'))).toHaveLength(1);
});
