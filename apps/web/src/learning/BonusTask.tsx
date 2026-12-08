import type { ReactNode } from 'react';
import { Callout } from '../design/Callout.tsx';
import { Icon } from '../design/Icon.tsx';
import type { Language } from './progress.ts';

type BonusContent = { title: Record<Language, string>; rewardLabel: Record<Language, string>; task: Record<Language, string> };

/** Freiwillige Knobelaufgabe: keine XP, Belohnung ist Ausstattung für den Avatar. */
export function BonusTask({ bonus, language, done, progress, children }: {
  bonus: BonusContent; language: Language; done: boolean; progress?: string; children?: ReactNode;
}) {
  return <Callout kind="bonus" title={'Zusatzaufgabe · ' + bonus.title[language]}>
    <p>{bonus.task[language]}</p>
    {children}
    {progress && !done && <p className="course-note">{progress}</p>}
    {done
      ? <p className="bonus-done" role="status"><Icon name="badge" size={24} />Geschafft! „{bonus.rewardLabel[language]}“ ist jetzt im Avatar-Editor freigeschaltet.</p>
      : <p className="course-note">Belohnung: {bonus.rewardLabel[language]} für deinen Avatar. Freiwillig, ohne XP.</p>}
  </Callout>;
}
