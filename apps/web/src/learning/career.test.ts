import { expect, test } from 'vitest';
import lesson from '../../../../content/r8/berufe-entscheiden.json' with { type: 'json' };
import { expectedJobs, filterJobs } from './CareerLesson.tsx';
import { totalXp } from './progress.ts';
import type { Milestone } from './progress.ts';

test('Kims drei Wünsche ergeben genau zwei Berufe', () => {
  expect(expectedJobs).toEqual(['elektroniker', 'anlagenmechaniker']);
  expect(filterJobs(lesson.catalog, { area: 'Technik', place: '', start: 7 }).map(job => job.id)).toEqual(['elektroniker', 'anlagenmechaniker', 'kfz']);
  expect(filterJobs(lesson.catalog, { area: '', place: '', start: 7 }).some(job => job.id === 'baecker')).toBe(false);
});

test('Quellen, Mediathek und Quiz sind eindeutig lösbar', () => {
  expect(lesson.sources.filter(source => source.trust).map(source => source.id)).toEqual(['steckbrief']);
  const target = lesson.media.filter(item => item.subject === 'Berufsorientierung' && item.kind === 'Erklärvideo' && item.minutes <= 5);
  expect(target.map(item => item.id)).toEqual(['gespraech']);
  for (const language of Object.values(lesson.language)) {
    expect(language.options[lesson.correctAnswer]).toMatch(/früher|vor 7 Uhr/);
    expect(language.mediaQuestions).toHaveLength(2);
    expect(language.criteria).toHaveLength(4);
  }
  expect(totalXp(lesson.milestones as Milestone[])).toBe(100);
});

test('Hilfeketten in beiden Sprachen, keine Buchverweise', () => {
  for (const ladder of Object.values(lesson.hints)) expect(ladder['de-einfach'].length).toBe(ladder.de.length);
  const strings = JSON.stringify(lesson);
  expect(strings).not.toMatch(/\b(Schulbuch|Buch|Kapitel)\b/);
});
