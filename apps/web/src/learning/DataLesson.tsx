import { useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { Icon } from '../design/Icon.tsx';
import { HintLadder } from './HintLadder.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { BonusTask } from './BonusTask.tsx';
import lesson from '../../../../content/r8/big-data.json' with { type: 'json' };

export const dataUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'data', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

type Conclusion = typeof lesson.conclusions[number];
const sourceLabel = Object.fromEntries(lesson.sources.map(source => [source.id, source.label]));

/** Rückschlüsse, die mit den eingeschalteten Quellen möglich sind: alle benötigten Quellen müssen an sein. */
export function conclusionsFor(active: ReadonlySet<string>): Conclusion[] {
  return lesson.conclusions.filter(conclusion => conclusion.needs.every(need => active.has(need)));
}

/**
 * Feed-Algorithmus: Jedes Thema hat 1 Punkt plus 3 Punkte je Like. Die Plätze werden nach Punkten verteilt
 * (größter Rest). Ohne Personalisierung bekommt jedes Thema gleich viele Plätze.
 */
export function feedFor(likes: Record<string, number>, personal: boolean, day: number) {
  const { topics, perDay } = lesson.feed;
  const items = lesson.feed.items as Record<string, string[]>;
  const score = (topic: string) => personal ? 1 + 3 * (likes[topic] ?? 0) : 1;
  const total = topics.reduce((sum, topic) => sum + score(topic), 0);
  const exact = topics.map(topic => ({ topic, value: perDay * score(topic) / total }));
  const slots = Object.fromEntries(exact.map(entry => [entry.topic, Math.floor(entry.value)]));
  let rest = perDay - Object.values(slots).reduce((sum, value) => sum + value, 0);
  const remainder = (value: number) => Math.round((value % 1) * 1e6);
  for (const entry of [...exact].sort((a, b) => remainder(b.value) - remainder(a.value) || topics.indexOf(a.topic) - topics.indexOf(b.topic))) {
    if (rest-- <= 0) break;
    slots[entry.topic] += 1;
  }
  return topics.flatMap(topic => Array.from({ length: slots[topic] }, (_, index) => ({ topic, title: items[topic][(day + index) % items[topic].length] })));
}

export function largestShare(feed: { topic: string }[]) {
  const counts = feed.reduce<Record<string, number>>((all, item) => ({ ...all, [item.topic]: (all[item.topic] ?? 0) + 1 }), {});
  return Math.max(0, ...Object.values(counts));
}

const pairs = lesson.sources.flatMap((first, index) => lesson.sources.slice(index + 1).map(second => [first.id, second.id]));

export function DataLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const text = lesson.language[language];
  const labels = text.labels;
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const measures = lesson.measures as Record<string, Record<Language, string>>;
  const proactive = level !== 'profi';
  const [estimate, setEstimate] = useState<number>();
  const [active, setActive] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [pair, setPair] = useState('');
  const [pairChecked, setPairChecked] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [likedToday, setLikedToday] = useState<string[]>([]);
  const [day, setDay] = useState(1);
  const [personal, setPersonal] = useState(true);
  const [bubbleSeen, setBubbleSeen] = useState(false);
  const [bubbleLeft, setBubbleLeft] = useState(false);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [riskChecked, setRiskChecked] = useState(false);
  const [bonusChoice, setBonusChoice] = useState('');
  const [bonusChecked, setBonusChecked] = useState(false);
  const [draft, setDraft] = useState('');
  const [criteria, setCriteria] = useState<Record<number, boolean>>({});
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);

  const visible = conclusionsFor(new Set(active));
  const feed = feedFor(likes, personal, day);
  const share = largestShare(feed);
  const target = lesson.conclusions.find(conclusion => conclusion.id === lesson.profileQuestion.target)!;
  const pairCorrect = pairChecked && pair === [...target.needs].sort().join('+');
  const riskCorrect = lesson.risks.filter(risk => choice[risk.id] === risk.answer).length;
  const bonusDone = bonusChecked && bonusChoice === lesson.bonusAnswer;
  const reached = [
    estimate !== undefined && 'vermutung',
    found.length >= 4 && pairCorrect && 'profil',
    bubbleSeen && bubbleLeft && 'filterblase',
    riskChecked && riskCorrect === lesson.risks.length && 'schutz',
    draft.trim() && text.criteria.every((_, index) => criteria[index]) && 'produkt',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    bonusDone && 'abschalten',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  function toggleSource(id: string) {
    const next = active.includes(id) ? active.filter(item => item !== id) : [...active, id];
    setActive(next);
    const ids = conclusionsFor(new Set(next)).map(conclusion => conclusion.id);
    setFound(current => [...current, ...ids.filter(item => !current.includes(item))]);
  }
  function like(topic: string, title: string) {
    const key = day + ':' + title;
    const liked = likedToday.includes(key);
    setLikedToday(liked ? likedToday.filter(item => item !== key) : [...likedToday, key]);
    setLikes({ ...likes, [topic]: Math.max(0, (likes[topic] ?? 0) + (liked ? -1 : 1)) });
  }
  function nextDay() {
    const next = day + 1;
    setDay(next);
    if (personal && largestShare(feedFor(likes, true, next)) >= 4) setBubbleSeen(true);
  }
  function togglePersonal(on: boolean) {
    setPersonal(on);
    if (!on && bubbleSeen) setBubbleLeft(true);
  }
  const counts = lesson.feed.topics.map(topic => ({ topic, count: feed.filter(item => item.topic === topic).length }));

  return <Course unit={dataUnit} subject="Digitaler Informationsaustausch" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <div className="trip-scroll" tabIndex={0} role="region" aria-label="Noas Datenspuren">
          <table className="trace-table"><caption>Noas Datenspuren (ausgedacht)</caption>
            <thead><tr><th scope="col">Quelle</th><th scope="col">Spur</th></tr></thead>
            <tbody>{lesson.traces.map(trace => <tr key={trace.text}><th scope="row">{sourceLabel[trace.source]}</th><td>{trace.text}</td></tr>)}</tbody>
          </table>
        </div>
        <fieldset><legend>{text.estimate}</legend>
          {text.estimateOptions.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="data-estimate" checked={estimate === index} onChange={() => setEstimate(index)} />{option}
          </label>)}
        </fieldset>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'profil', title: 'Profil-Labor', done: done.has('profil'), content: <>
<Callout kind="task" title="Aufgabe · Profil-Labor"><p>{text.profileTask}</p></Callout>
        <div className="portal">
          <div className="portal-bar"><Icon name="data" size={24} /><strong>Profil-Labor</strong><span>Sicht einer Werbefirma</span></div>
          <fieldset className="source-switches"><legend>{labels.sources}</legend>
            {lesson.sources.map(source => <label key={source.id} className="trip-option">
              <input type="checkbox" checked={active.includes(source.id)} onChange={() => toggleSource(source.id)} />{source.label}
            </label>)}
          </fieldset>
          <div className="profile-result" role="status">
            <strong>{labels.conclusions}</strong>
            {active.length < 2 ? <p>{active.length === 1 ? text.single : text.none}</p>
              : visible.length ? <ul>{visible.map(conclusion => <li key={conclusion.id}>{conclusion[language]}
                <span className="profile-sources">{conclusion.needs.map(need => sourceLabel[need]).join(' + ')}</span></li>)}</ul>
                : <p>{text.single}</p>}
          </div>
          {visible.length > 0 && <div className="profile-ads"><strong>{labels.ads}</strong>
            <ul>{visible.map(conclusion => <li key={conclusion.id}>{conclusion.ad[language]}</li>)}</ul></div>}
          <p className="course-note">{labels.found}: {found.length} von {lesson.conclusions.length}</p>
        </div>
        <label>{text.profileQuestion}<select value={pair} onChange={event => { setPair(event.target.value); setPairChecked(false); }}>
          <option value="">Bitte auswählen</option>
          {pairs.map(([first, second]) => { const key = [first, second].sort().join('+'); return <option key={key} value={key}>{sourceLabel[first]} + {sourceLabel[second]}</option>; })}
        </select></label>
        <button type="button" disabled={!pair} onClick={() => setPairChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{pairChecked && (pairCorrect
          ? 'Richtig. Der Ort zeigt, wo Noa ist, die Uhrzeiten zeigen, dass Noa abends und nachts dort ist.'
          : 'Noch nicht. Schalte genau diese beiden Quellen ein und prüfe, ob der Wohnort erscheint.')}</div>
        <HintLadder id="profil" steps={hints.profil[language]} attempt={JSON.stringify([active, pair])}
          offer={proactive && pairChecked && !pairCorrect} />
                  </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: bonusDone, content: <>
<BonusTask bonus={lesson.bonus[0]} language={language} done={bonusDone}>
          <fieldset><legend>Diese Quelle schaltet Noa ab</legend>
            {lesson.sources.map(source => <label className="trip-option" key={source.id}>
              <input type="radio" name="data-bonus" checked={bonusChoice === source.id} onChange={() => { setBonusChoice(source.id); setBonusChecked(false); }} />{source.label}
            </label>)}
          </fieldset>
          <button type="button" disabled={!bonusChoice} onClick={() => setBonusChecked(true)}>Prüfen</button>
          {bonusChecked && !bonusDone && <p className="information-feedback" role="status">Noch nicht. Schau, welche Quelle sowohl beim Wohnort als auch bei der Schule gebraucht wird.</p>}
        </BonusTask>

                  </> },
          { id: 'feed', title: 'Filterblase', done: done.has('filterblase'), content: <>
<Callout kind="task" title="Aufgabe · Filterblase"><p>{text.feedTask}</p></Callout>
        <div className="portal feed">
          <div className="portal-bar"><Icon name="data" size={24} /><strong>ClipWelt</strong><span>{labels.day} {day}</span>
            <label className="trip-option feed-toggle"><input type="checkbox" checked={personal} onChange={event => togglePersonal(event.target.checked)} />{labels.personal}</label></div>
          <ul className="portal-results">{feed.map(item => {
            const liked = likedToday.includes(day + ':' + item.title);
            return <li key={item.topic + item.title}><div className="portal-job"><strong>{item.title}</strong><span>{item.topic}</span></div>
              <button type="button" aria-pressed={liked} onClick={() => like(item.topic, item.title)}>{liked ? labels.liked : labels.like}</button></li>;
          })}</ul>
          <div className="topic-bar" role="img" aria-label={labels.topics + ': ' + counts.filter(entry => entry.count).map(entry => entry.topic + ' ' + entry.count).join(', ')}>
            {counts.filter(entry => entry.count).map(entry => <span key={entry.topic} style={{ flexGrow: entry.count }}>{entry.topic} {entry.count}</span>)}
          </div>
          <div className="trip-actions">
            <button type="button" className="primary" onClick={nextDay}>{labels.nextDay}</button>
          </div>
          <p className="course-note" role="status">{personal && share >= 4 ? 'Ein Thema belegt ' + share + ' von 6 Plätzen. Andere Themen verschwinden fast.' : !personal ? 'Ohne Personalisierung bekommt jedes Thema einen Platz.' : 'Noch ist der Feed gemischt.'}</p>
        </div>
        <HintLadder id="filterblase" steps={hints.filterblase[language]} attempt={JSON.stringify([likes, personal, day])}
          offer={proactive && day >= 4 && !bubbleSeen} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('apply')}>
        <TaskSteps label="Aufgaben in Anwenden" steps={[
          { id: 'schutz', title: 'Schutzmaßnahmen', done: done.has('schutz'), content: <>
<Callout kind="task" title="Aufgabe · Schutzmaßnahmen"><p>{text.riskTask}</p></Callout>
        <div className="information-mapping">{lesson.risks.map(risk => <label key={risk.id}>
          <span>{risk[language]}</span>
          <select value={choice[risk.id] ?? ''} onChange={event => { setChoice({ ...choice, [risk.id]: event.target.value }); setRiskChecked(false); }}>
            <option value="">Bitte auswählen</option>
            {Object.entries(measures).map(([key, measure]) => <option key={key} value={key}>{measure[language]}</option>)}
          </select>
          {riskChecked && <span className="information-feedback">{choice[risk.id] === risk.answer ? 'Passt.' : 'Welche Daten sind hier das Problem?'}</span>}
        </label>)}</div>
        <button type="button" className="primary" disabled={lesson.risks.some(risk => !choice[risk.id])} onClick={() => setRiskChecked(true)}>Zuordnung prüfen</button>
        <div className="course-feedback" role="status">{riskChecked && riskCorrect + ' von ' + lesson.risks.length + ' Maßnahmen passen.'}</div>
        <HintLadder id="schutz" steps={hints.schutz[language]} attempt={JSON.stringify(choice)} offer={proactive && riskChecked && riskCorrect < lesson.risks.length} />
                  </> },
          { id: 'transfer', title: 'Aussage beurteilen', content: <>
<Callout kind="task" title="Aufgabe · Aussage beurteilen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Erklärkarte"><p>{text.product}</p></Callout>
        <label>Deine Erklärkarte
          <textarea rows={7} maxLength={2000} value={draft} onChange={event => { setDraft(event.target.value); setCriteria({}); }} />
        </label>
        <p>Der Entwurf bleibt in dieser Ansicht. Übertrage ihn bei Bedarf in dein Heft.</p>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={draft} />
        <fieldset><legend>Prüfe deine Erklärkarte</legend>
          {text.criteria.map((criterion, index) => <label className="trip-option" key={criterion}>
            <input type="checkbox" checked={!!criteria[index]} disabled={!draft.trim()}
              onChange={event => setCriteria({ ...criteria, [index]: event.target.checked })} />{criterion}
          </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="data-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />{option}
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer
          ? 'Richtig. Erst verknüpft verraten die Spuren Wohnort, Schule und Pläne.'
          : 'Denke an das Profil-Labor: Was erschien bei nur einer eingeschalteten Quelle?')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
