import { expect, test } from 'vitest';
import lesson from '../../../../content/r8/big-data.json' with { type: 'json' };
import { conclusionsFor, feedFor, largestShare } from './DataLesson.tsx';
import { totalXp } from './progress.ts';
import type { Milestone } from './progress.ts';
import { avatarParts } from '../avatar/avatar.ts';

test('eine Quelle allein verrät nichts, zwei Quellen ergeben Rückschlüsse', () => {
  for (const source of lesson.sources) expect(conclusionsFor(new Set([source.id]))).toEqual([]);
  expect(conclusionsFor(new Set(['standort', 'zeiten'])).map(item => item.id)).toEqual(['wohnort']);
  expect(conclusionsFor(new Set(lesson.sources.map(source => source.id)))).toHaveLength(lesson.conclusions.length);
  for (const conclusion of lesson.conclusions) expect(conclusion.needs).toHaveLength(2);
});

test('Zusatzaufgabe: nur das Abschalten des Standorts verhindert Wohnort und Schule', () => {
  const blocks = lesson.sources.filter(source => {
    const rest = new Set(lesson.sources.map(item => item.id).filter(id => id !== source.id));
    const ids = conclusionsFor(rest).map(item => item.id);
    return !ids.includes('wohnort') && !ids.includes('schule');
  }).map(source => source.id);
  expect(blocks).toEqual([lesson.bonusAnswer]);
  expect(avatarParts.find(part => part.id === 'hat')!.options.find(option => option.id === 'antenne')!.unlock).toEqual({ bonus: 'D4:abschalten' });
});

test('Feed: ohne Personalisierung vielfältig, mit Likes für ein Thema entsteht eine Filterblase', () => {
  const neutral = feedFor({}, true, 1);
  expect(neutral).toHaveLength(6);
  expect(largestShare(neutral)).toBe(1);
  expect(largestShare(feedFor({ Fußball: 1 }, true, 2))).toBe(3);
  expect(largestShare(feedFor({ Fußball: 3 }, true, 3))).toBeGreaterThanOrEqual(4);
  expect(largestShare(feedFor({ Fußball: 9 }, false, 3))).toBe(1);
  const titles = feedFor({ Fußball: 3 }, true, 3).map(item => item.title);
  expect(new Set(titles).size).toBe(titles.length);
});

test('Schutzmaßnahmen eindeutig, 100 XP, Tipps vollständig, keine Buchverweise', () => {
  const answers = lesson.risks.map(risk => risk.answer);
  expect(new Set(answers).size).toBe(answers.length);
  expect(Object.keys(lesson.measures).filter(key => !answers.includes(key))).toEqual(['falle']);
  expect(totalXp(lesson.milestones as Milestone[])).toBe(100);
  for (const ladder of Object.values(lesson.hints)) expect(ladder['de-einfach'].length).toBe(ladder.de.length);
  for (const language of Object.values(lesson.language)) expect(language.options[lesson.correctAnswer]).toMatch(/zusammen|Kombination/);
  expect(JSON.stringify(lesson)).not.toMatch(/\b(Schulbuch|Buch|Kapitel)\b/);
});
