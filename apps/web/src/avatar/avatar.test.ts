import { expect, test } from 'vitest';
import { avatarParts, defaultAvatar, isUnlocked, resolveAvatar, unlockHint } from './avatar.ts';

const start = { level: 1, badges: new Set<string>() };

test('Identitätsmerkmale und natürliche Haarfarben sind nie gesperrt', () => {
  for (const part of avatarParts.filter(item => item.identity)) {
    for (const option of part.options.filter(item => item.id !== 'iro')) expect(isUnlocked(option, start), part.id + ':' + option.id).toBe(true);
  }
  const natural = ['schwarz', 'dunkelbraun', 'braun', 'blond', 'rot', 'grau'];
  const colors = avatarParts.find(item => item.id === 'hairColor')!.options;
  for (const id of natural) expect(isUnlocked(colors.find(item => item.id === id)!, start)).toBe(true);
  expect(avatarParts.find(item => item.id === 'hair')!.options.some(item => item.id === 'kopftuch' && !item.unlock)).toBe(true);
});

test('Grundeinstellung ist freigeschaltet, IDs sind je Baustein eindeutig', () => {
  for (const part of avatarParts) {
    const ids = part.options.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const fallback = part.options.find(item => item.id === defaultAvatar[part.id]);
    expect(fallback && isUnlocked(fallback, start)).toBe(true);
  }
});

test('Extras werden über Stufe oder Abzeichen freigeschaltet', () => {
  const frames = avatarParts.find(item => item.id === 'frame')!.options;
  const budget = frames.find(item => item.id === 'budget')!;
  expect(isUnlocked(budget, start)).toBe(false);
  expect(isUnlocked(budget, { level: 1, badges: new Set(['T2-T3']) })).toBe(true);
  expect(unlockHint(budget.unlock, { 'T2-T3': 'Budgetprofi' })).toBe('Mit Abzeichen „Budgetprofi“');
  expect(unlockHint({ level: 3 }, {})).toBe('Ab Stufe 3');
});

test('gesperrte oder unbekannte Auswahl fällt auf die Grundeinstellung zurück', () => {
  const resolved = resolveAvatar({ hat: 'krone', hair: 'kopftuch', skin: 'erfunden' }, start);
  expect(resolved.hat).toBe('ohne');
  expect(resolved.hair).toBe('kopftuch');
  expect(resolved.skin).toBe(defaultAvatar.skin);
  expect(resolveAvatar({ hat: 'krone' }, { level: 5, badges: new Set() }).hat).toBe('krone');
});

test('frühere Auswahl wird übernommen: Ausdruck wird zu Mund und Augen, Krone zur Kopfbedeckung', () => {
  const migrated = resolveAvatar({ face: 'zwinkern', accessory: 'krone' } as never, { level: 5, badges: new Set() });
  expect(migrated).toMatchObject({ eyes: 'zwinkern', mouth: 'laecheln', hat: 'krone', accessory: 'ohne' });
  expect(resolveAvatar({ face: 'staunen' } as never, start).mouth).toBe('staunen');
});

test('Gesichtsteile sind vollständig frei, Hüte aus Zusatzaufgaben brauchen den passenden Schlüssel', () => {
  for (const id of ['eyes', 'eyeColor', 'brows', 'mouth', 'details']) {
    const part = avatarParts.find(item => item.id === id)!;
    expect(part.identity, id).toBe(true);
    expect(part.options.every(option => isUnlocked(option, start)), id).toBe(true);
    expect(part.options.length, id).toBeGreaterThanOrEqual(5);
  }
  const helmet = avatarParts.find(item => item.id === 'hat')!.options.find(item => item.id === 'kletterhelm')!;
  expect(isUnlocked(helmet, start)).toBe(false);
  expect(isUnlocked(helmet, { ...start, bonuses: new Set(['T2-T3:absage']) })).toBe(true);
  expect(unlockHint(helmet.unlock, {}, { 'T2-T3:absage': 'Plan trotz zweier Absagen' })).toBe('Zusatzaufgabe: Plan trotz zweier Absagen');
});
