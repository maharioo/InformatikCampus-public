import { useState } from 'react';
import { Icon } from '../design/Icon.tsx';
import { Avatar } from '../avatar/Avatar.tsx';
import { AvatarEditor } from '../avatar/AvatarEditor.tsx';
import { resolveAvatar } from '../avatar/avatar.ts';
import type { AvatarConfig } from '../avatar/avatar.ts';
import { XpMeter } from './Course.tsx';
import { bonusKey, earnedBonuses, earnedXp, levelFor, totalXp, xpPerLevel } from './progress.ts';
import type { Unit } from './progress.ts';

/** Persönlicher Fortschritt: Stufe, XP und Abzeichen. Bewusst ohne Vergleich mit anderen. */
export function CampusProgress({ units, progress, avatar, onAvatar }: {
  units: Unit[]; progress: Record<string, string[]>; avatar: Partial<AvatarConfig>; onAvatar: (config: AvatarConfig) => void;
}) {
  const [editing, setEditing] = useState(false);
  const xp = units.reduce((sum, unit) => sum + earnedXp(unit.milestones, progress[unit.id] ?? []), 0);
  const { level, name, progress: into, toNext } = levelFor(xp);
  const badges = new Set(units.filter(unit => earnedXp(unit.milestones, progress[unit.id] ?? []) === totalXp(unit.milestones)).map(unit => unit.id));
  const unlocks = { level, badges, bonuses: earnedBonuses(units, progress) };
  const bonusNames = Object.fromEntries(units.flatMap(unit => (unit.bonus ?? []).map(bonus => [bonusKey(unit, bonus), bonus.title.de + ' (' + unit.title + ')'])));
  const current = resolveAvatar(avatar, unlocks);
  const badgeNames = Object.fromEntries(units.map(unit => [unit.id, unit.badge.de]));
  return <section className="campus-progress panel" aria-label="Dein Fortschritt">
    <div className="campus-level">
      <div className="campus-avatar">
        <Avatar config={current} size={96} />
        <span className="level-medal" aria-hidden="true">{level}</span>
      </div>
      <div>
        <p className="eyebrow">Stufe {level}</p>
        <h1>{name}</h1>
        <button type="button" className="course-toggle avatar-edit" onClick={() => setEditing(true)}>
          <Icon name="task" size={18} />Avatar gestalten
        </button>
      </div>
    </div>
    <AvatarEditor open={editing} value={current} unlocks={unlocks} badgeNames={badgeNames} bonusNames={bonusNames}
      onSave={config => { onAvatar(config); setEditing(false); }} onClose={() => setEditing(false)} />
    <div className="campus-xp">
      <XpMeter value={into} max={xpPerLevel} label={xp + ' XP gesamt · noch ' + toNext + ' bis Stufe ' + (level + 1)} />
      <ul className="badge-shelf" aria-label="Abzeichen">
        {units.map(unit => {
          const earned = earnedXp(unit.milestones, progress[unit.id] ?? []) === totalXp(unit.milestones);
          return <li key={unit.id} className={earned ? 'is-earned' : ''}>
            <Icon name={earned ? 'badge' : 'lock'} size={20} />{unit.badge.de}
            <span className="visually-hidden">{earned ? ', erhalten' : ', noch gesperrt'}</span>
          </li>;
        })}
      </ul>
    </div>
  </section>;
}

export function UnitCard({ unit, done, active, onSelect }: { unit: Unit; done: string[]; active: boolean; onSelect: () => void }) {
  const xp = earnedXp(unit.milestones, done);
  const max = totalXp(unit.milestones);
  const missions = unit.milestones.filter(item => done.includes(item.id)).length;
  return <button type="button" className="unit-card" aria-pressed={active} onClick={onSelect}>
    <span className="unit-card-icon"><Icon name={unit.icon} /></span>
    <span className="unit-card-text">
      <strong>{unit.title}</strong>
      <span>{missions} von {unit.milestones.length} Missionen · {xp}/{max} XP</span>
      <progress className="xp-bar" value={xp} max={max} aria-hidden="true" />
    </span>
    {xp === max && <span className="unit-card-badge" title="Abzeichen erhalten"><Icon name="badge" size={22} /></span>}
  </button>;
}
