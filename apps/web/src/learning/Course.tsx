import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from '../design/Icon.tsx';
import type { IconName } from '../design/Icon.tsx';
import { earnedXp, newlyReached, sections, totalXp } from './progress.ts';
import type { Language, Milestone, Section, Unit } from './progress.ts';

export type { Language } from './progress.ts';

const sectionMeta: Record<Section, { title: string; icon: IconName }> = {
  discover: { title: 'Entdecken', icon: 'discover' },
  understand: { title: 'Verstehen', icon: 'understand' },
  practice: { title: 'Ausprobieren und üben', icon: 'practice' },
  apply: { title: 'Anwenden', icon: 'apply' },
  check: { title: 'Kompetenzcheck', icon: 'check' },
  summary: { title: 'Zusammenfassung', icon: 'summary' },
};

type SectionProps = { kind: Section; open: boolean; onToggle: () => void; missions: Milestone[]; done: ReadonlySet<string> };

export function CourseSection({ kind, open, onToggle, missions, done, children }: SectionProps & { children: ReactNode }) {
  const panelId = useId();
  const { title, icon } = sectionMeta[kind];
  const open_ = missions.filter(item => !done.has(item.id));
  const complete = missions.length > 0 && open_.length === 0;
  return <section className={'course-section kind-' + kind + (complete ? ' is-complete' : '')}>
    <h3>
      <button type="button" className="course-trigger" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <span className="kind-icon"><Icon name={icon} /></span>
        <span className="course-trigger-title">{title}</span>
        {complete
          ? <span className="chip chip--done"><Icon name="done" size={16} />Erledigt</span>
          : open_.length > 0 && <span className="chip chip--xp"><Icon name="xp" size={16} />+{totalXp(open_)} XP</span>}
        <span className="course-chevron" aria-hidden="true" />
      </button>
    </h3>
    <div className="course-content" id={panelId} hidden={!open}>{children}</div>
  </section>;
}

export function XpMeter({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="xp-meter">
    <div className="xp-meter-label"><Icon name="xp" size={18} /><span>{label}</span></div>
    <progress className="xp-bar" value={value} max={max}>{value} von {max}</progress>
  </div>;
}

export function Course({ unit, intro, duration, subject, classLabel, language, done, settings, children }: {
  unit: Unit; intro: string; duration: string; subject: string; classLabel?: string; language: Language;
  done: ReadonlySet<string>; settings: ReactNode;
  children: (section: (id: Section) => SectionProps) => ReactNode;
}) {
  const preferencesId = useId();
  const [expanded, setExpanded] = useState<readonly Section[]>(['discover']);
  const [toast, setToast] = useState<{ id: string; xp?: number; text: string }[]>([]);
  // Auf schmalen Bildschirmen startet die Missionsliste eingeklappt, damit die Lernabschnitte sichtbar bleiben.
  const [missionsOpen, setMissionsOpen] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 1001px)').matches);
  const previous = useRef(done);
  useEffect(() => {
    const before = previous.current;
    previous.current = done;
    const reached = [
      ...newlyReached(unit.milestones, before, done).map(item => ({ id: item.id, xp: item.xp, text: item[language] })),
      ...(unit.bonus ?? []).filter(bonus => done.has(bonus.id) && !before.has(bonus.id))
        .map(bonus => ({ id: bonus.id, text: 'Neu für deinen Avatar: ' + bonus.rewardLabel[language] })),
    ];
    if (!reached.length) return;
    setToast(reached);
    const timer = setTimeout(() => setToast([]), 4000);
    return () => clearTimeout(timer);
  }, [done, unit.milestones, unit.bonus, language]);

  const allExpanded = expanded.length === sections.length;
  const xp = earnedXp(unit.milestones, done);
  const max = totalXp(unit.milestones);
  const finished = xp === max;
  function section(id: Section): SectionProps {
    return {
      kind: id,
      open: expanded.includes(id),
      missions: unit.milestones.filter(item => item.section === id),
      done,
      onToggle: () => setExpanded(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]),
    };
  }
  return <article className="trip">
    <div className="course-hero">
      <div className="course-context">
        <span className="hero-unit-icon"><Icon name={unit.icon} /></span>
        <span>Informatik · {subject}</span>
        {classLabel && <span>{classLabel}</span>}
      </div>
      <h1>{unit.title}</h1>
      <p>{intro}</p>
      <div className="course-hero-meta">
        <span className="course-duration"><Icon name="time" size={18} />{duration}</span>
        <span className={'hero-badge' + (finished ? ' is-earned' : '')}>
          <Icon name={finished ? 'badge' : 'lock'} size={18} />Abzeichen „{unit.badge[language]}“
        </span>
      </div>
      <XpMeter value={xp} max={max} label={xp + ' von ' + max + ' XP'} />
    </div>
    <div className="course-layout">
      <aside className="course-aside">
        <div className="course-preferences panel" role="group" aria-labelledby={preferencesId}>
          <h2 id={preferencesId}>Lerneinstellungen</h2>
          {settings}
        </div>
        <details className="course-missions panel" open={missionsOpen}
          onToggle={event => setMissionsOpen(event.currentTarget.open)}>
          <summary><h2><Icon name="goal" size={20} />Missionen <span className="chip chip--xp">{xp}/{max} XP</span></h2></summary>
          <ol>{unit.milestones.map(item => <li key={item.id} className={done.has(item.id) ? 'is-done' : ''}>
            <span className="mission-state"><Icon name={done.has(item.id) ? 'done' : sectionMeta[item.section].icon} size={16} /></span>
            <span>{item[language]}</span>
            <span className="mission-xp">{item.xp} XP</span>
            <span className="visually-hidden">{done.has(item.id) ? ', erledigt' : ', offen'}</span>
          </li>)}</ol>
          {unit.bonus?.length ? <>
            <h3><Icon name="badge" size={16} />Zusatzaufgaben</h3>
            <ol>{unit.bonus.map(bonus => <li key={bonus.id} className={'mission-bonus' + (done.has(bonus.id) ? ' is-done' : '')}>
              <span className="mission-state"><Icon name={done.has(bonus.id) ? 'done' : 'badge'} size={16} /></span>
              <span>{bonus.title[language]}</span>
              <span className="mission-xp">{bonus.rewardLabel[language]}</span>
              <span className="visually-hidden">{done.has(bonus.id) ? ', erledigt' : ', offen'}</span>
            </li>)}</ol>
          </> : null}
          <p className="course-note">Fehlversuche kosten keine XP. Zusatzaufgaben sind freiwillig und schalten Ausstattung frei. Dein Fortschritt gilt bisher nur für diese Sitzung.</p>
        </details>
      </aside>
      <div className="course-body">
        <div className="course-toolbar">
          <h2>Lernabschnitte</h2>
          <button type="button" className="course-toggle" onClick={() => setExpanded(allExpanded ? [] : sections)}>
            {allExpanded ? 'Alle einklappen' : 'Alle ausklappen'}
          </button>
        </div>
        {children(section)}
        {finished && <div className="course-finish"><Icon name="badge" size={40} />
          <div><strong>Abzeichen „{unit.badge[language]}“ erhalten</strong><p>Du hast alle Missionen dieser Einheit geschafft.</p></div>
        </div>}
      </div>
    </div>
    <div className="xp-toast" role="status" aria-live="polite">
      {toast.map(item => <p key={item.id}><Icon name={item.xp ? 'xp' : 'badge'} size={20} />{item.xp ? <strong>+{item.xp} XP</strong> : null} {item.text}</p>)}
    </div>
  </article>;
}

export type Level = 'basis' | 'standard' | 'profi';
export const levels: Record<Level, string> = { basis: 'Basis', standard: 'Standard', profi: 'Profi' };

export const languages: Record<Language, string> = { de: 'Deutsch', 'de-einfach': 'Einfaches Deutsch' };

/** Zeigt die von der Lehrkraft festgelegten Lerneinstellungen. Schülerkonten können sie nicht ändern. */
export function LearningProfile({ language, level }: { language: Language; level: Level }) {
  return <div className="learning-profile">
    <dl>
      <div><dt>Sprachfassung</dt><dd>{languages[language]}</dd></div>
      <div><dt>Niveau</dt><dd>{levels[level]}</dd></div>
    </dl>
    <p className="course-note"><Icon name="info" size={16} />Eingestellt von deiner Lehrkraft.</p>
  </div>;
}

/** Meldet erreichte Missionen an die Campusübersicht, sobald sich der Stand ändert. */
export function useReportProgress(done: ReadonlySet<string>, onProgress?: (done: string[]) => void) {
  const key = [...done].sort().join('|');
  useEffect(() => { onProgress?.(key ? key.split('|') : []); }, [key, onProgress]);
}
