/**
 * Gamification-Regeln (docs/PROJEKTKONZEPT.md, A08): XP nur für belegte Lernschritte,
 * jede Mission zählt einmal, Fehler kosten nichts, keine Ranglisten, keine Zeitboni.
 */
export const sections = ['discover', 'understand', 'practice', 'apply', 'check', 'summary'] as const;
export type Section = typeof sections[number];
export type Language = 'de' | 'de-einfach';

export type Milestone = { id: string; section: Section; xp: number } & Record<Language, string>;

/** Freiwillige Zusatzaufgabe: keine XP, schaltet Ausstattung für den Avatar frei (Schlüssel „Einheit:Aufgabe“). */
export type Bonus = { id: string; section: Section; reward: string; title: Record<Language, string>; rewardLabel: Record<Language, string> };

export type Unit = {
  id: string;
  title: string;
  icon: 'sheet' | 'search' | 'job' | 'key' | 'data' | 'brush' | 'code';
  badge: Record<Language, string>;
  milestones: Milestone[];
  bonus?: Bonus[];
};

export const bonusKey = (unit: Unit, bonus: Bonus) => unit.id + ':' + bonus.id;

/** Erledigte Zusatzaufgaben aller Einheiten als Freischalt-Schlüssel. */
export function earnedBonuses(units: Unit[], progress: Record<string, string[]>) {
  return new Set(units.flatMap(unit => (unit.bonus ?? []).filter(bonus => progress[unit.id]?.includes(bonus.id)).map(bonus => bonusKey(unit, bonus))));
}

export const xpPerLevel = 100;
export const levelNames = ['Startklar', 'Spurensuche', 'Werkstatt', 'Durchblick', 'Meisterklasse'];

export function earnedXp(milestones: readonly Milestone[], done: Iterable<string>) {
  const reached = new Set(done);
  return milestones.reduce((sum, milestone) => sum + (reached.has(milestone.id) ? milestone.xp : 0), 0);
}

export function totalXp(milestones: readonly Milestone[]) {
  return milestones.reduce((sum, milestone) => sum + milestone.xp, 0);
}

export function levelFor(xp: number) {
  const index = Math.floor(Math.max(0, xp) / xpPerLevel);
  return {
    level: index + 1,
    name: levelNames[Math.min(index, levelNames.length - 1)],
    progress: xp % xpPerLevel,
    toNext: xpPerLevel - (xp % xpPerLevel),
  };
}

/** Liefert die Missionen, die gegenüber dem vorherigen Stand neu erreicht wurden. */
export function newlyReached(milestones: readonly Milestone[], before: ReadonlySet<string>, after: ReadonlySet<string>) {
  return milestones.filter(milestone => after.has(milestone.id) && !before.has(milestone.id));
}
