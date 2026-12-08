import { expect, test } from 'vitest';
import lesson from '../../../../content/r8/datenschutz.json' with { type: 'json' };
import { dataFlow, onlyRequired } from './PrivacyLesson.tsx';
import { totalXp } from './progress.ts';
import type { Milestone } from './progress.ts';

test('Datenfluss folgt Formular und Cookie-Auswahl', () => {
  const minimal = dataFlow({ name: true, mail: true }, {});
  expect(minimal.server).toEqual(['Spielername', 'E-Mail-Adresse']);
  expect(minimal.recipients.every(recipient => !recipient.active)).toBe(true);
  expect(minimal.ads || minimal.mails).toBe(false);
  const all = dataFlow({ name: true, mail: true, birthday: true }, { statistik: true, marketing: true, partner: true });
  expect(all.recipients.filter(recipient => recipient.active).map(recipient => recipient.id)).toEqual(['zaehlmal', 'adnet', 'partner']);
  expect(all.recipients.find(recipient => recipient.id === 'adnet')!.data).toContain('Alter');
  expect(all.ads && all.mails).toBe(true);
  expect(onlyRequired({ name: true, mail: true })).toBe(true);
  expect(onlyRequired({ name: true, mail: true, phone: true })).toBe(false);
});

test('Datenschutzerklärung, Adressen und Quiz sind eindeutig', () => {
  const categories = new Set(lesson.policy.map(part => part.category));
  expect([...categories].sort()).toEqual(Object.keys(lesson.categories).sort());
  expect(lesson.addresses.map(address => address.verdict)).toEqual(['ok', 'unverschluesselt', 'falsch']);
  for (const address of lesson.addresses) expect(new URL(address.url).hostname.endsWith('.example')).toBe(true);
  for (const language of Object.values(lesson.language)) expect(language.options[lesson.correctAnswer]).toMatch(/verschlüsselt/);
  expect(totalXp(lesson.milestones as Milestone[])).toBe(100);
});

test('Übung arbeitet nur mit ausgedachten Daten, Tipps vollständig, keine Buchverweise', () => {
  expect(lesson.fields.find(field => field.id === 'mail')!.value.endsWith('.example')).toBe(true);
  for (const ladder of Object.values(lesson.hints)) expect(ladder['de-einfach'].length).toBe(ladder.de.length);
  expect(JSON.stringify(lesson)).not.toMatch(/\b(Schulbuch|Buch|Kapitel)\b/);
});
