import { useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { HintLadder } from './HintLadder.tsx';
import { BonusTask } from './BonusTask.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import lesson from '../../../../content/r8/informationssystem.json' with { type: 'json' };

export const informationUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'search', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

export function InformationLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const [topic, setTopic] = useState('');
  const [minutes, setMinutes] = useState(15);
  const [placements, setPlacements] = useState<Record<number, string>>({});
  const [placementsChecked, setPlacementsChecked] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);
  const [draft, setDraft] = useState('');
  const [criteria, setCriteria] = useState<Record<number, boolean>>({});
  const [trials, setTrials] = useState<readonly number[]>([]);
  const [singleHits, setSingleHits] = useState<readonly string[]>([]);
  function search(nextTopic: string, nextMinutes: number) {
    setTopic(nextTopic);
    setMinutes(nextMinutes);
    if (nextTopic === 'Sport' && !trials.includes(nextMinutes)) setTrials([...trials, nextMinutes]);
    const hits = lesson.catalog.filter(item => (!nextTopic || item.topic === nextTopic) && item.minutes <= nextMinutes);
    const combo = (nextTopic || 'Alle') + ' · ' + nextMinutes + ' Min.';
    if (hits.length === 1 && !singleHits.includes(combo)) setSingleHits([...singleHits, combo]);
  }
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const proactive = level !== 'profi';
  const matches = lesson.catalog.filter(item => (!topic || item.topic === topic) && item.minutes <= minutes);
  const correctCount = lesson.modelParts.filter((part, index) => placements[index] === part).length;
  const modelName = 'information-check';
  const reached = [
    trials.length === 3 && 'trials',
    placementsChecked && correctCount === lesson.modelParts.length && 'mapping',
    draft.trim() && text.criteria.every((_, index) => criteria[index]) && 'product',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    singleHits.length >= 4 && 'einzeltreffer',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  return <Course unit={informationUnit} subject="Digitaler Informationsaustausch" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}><Callout kind="goal"><p>{text.goal}</p></Callout><p>{text.discover}</p></CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'suche', title: 'Angebote suchen', done: done.has('trials'), content: <>
        <Callout kind="task"><p>{text.try}</p></Callout>
        <div className="information-lab">
          <h4>Digitallabor · Angebotstafel</h4>
          <div className="information-filters">
            <label>Bereich<select value={topic} onChange={event => search(event.target.value, minutes)}>
              <option value="">Alle Bereiche</option>
              {Array.from(new Set(lesson.catalog.map(item => item.topic))).map(option => <option key={option}>{option}</option>)}
            </select></label>
            <label>Höchstdauer<select value={minutes} onChange={event => search(topic, Number(event.target.value))}>
              {[5, 10, 15].map(value => <option key={value} value={value}>{value} Minuten</option>)}
            </select></label>
          </div>
          <HintLadder id="versuche" steps={hints.versuche[language]} attempt={trials.join(',')} />
          <p role="status">{matches.length ? matches.length + ' Treffer' : 'Keine Treffer für diese Auswahl.'}</p>
          {matches.length > 0 && <ul className="information-results">{matches.map(item =>
            <li key={item.title}><strong>{item.title}</strong><span>{item.topic} · {item.minutes} Min.</span></li>
          )}</ul>}
        </div>
          </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: singleHits.length >= 4, content: <>
        <BonusTask bonus={lesson.bonus[0]} language={language} done={singleHits.length >= 4}
          progress={singleHits.length + ' von 4 gefunden' + (singleHits.length ? ': ' + singleHits.join(', ') : '')} />
          </> },
          { id: 'zuordnen', title: 'Bausteine zuordnen', done: done.has('mapping'), content: <>
        <Callout kind="task" title="Aufgabe · Zuordnen"><p>{text.practice}</p></Callout>
        <div className="information-mapping">
          {lesson.observationOrder.map(index => <label key={index}>
            <span>{text.observations[index]}</span>
            <select value={placements[index] ?? ''} onChange={event => {
              setPlacements(previous => ({ ...previous, [index]: event.target.value }));
              setPlacementsChecked(false);
            }}>
              <option value="">Bitte auswählen</option>
              {lesson.modelParts.map(part => <option key={part}>{part}</option>)}
            </select>
            {placementsChecked && <span className="information-feedback">
              {placements[index] === lesson.modelParts[index] ? 'Richtig zugeordnet.' : 'Schau unter Verstehen nach und prüfe deine Auswahl.'}
            </span>}
          </label>)}
        </div>
        <HintLadder id="zuordnung" steps={hints.zuordnung[language]} attempt={JSON.stringify(placements)}
          offer={proactive && placementsChecked && correctCount < lesson.modelParts.length} />
        <button type="button" className="primary" onClick={() => setPlacementsChecked(true)}
          disabled={!lesson.observationOrder.every(index => placements[index])}>Zuordnung prüfen</button>
        <div className="course-feedback" role="status">
          {placementsChecked && correctCount + ' von ' + lesson.modelParts.length + ' Zuordnungen stimmen.'}
        </div>
          </> },
        ]} />
      </CourseSection>
      <CourseSection {...section('apply')}>
        <Callout kind="task" title="Aufgabe · Übertragen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
      </CourseSection>
      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Suchanleitung"><p>{text.product}</p></Callout>
        <label>Deine Suchanleitung
          <textarea rows={7} maxLength={2000} value={draft} onChange={event => {
            setDraft(event.target.value);
            setCriteria({});
          }} />
        </label>
        <p>Der Entwurf bleibt in dieser Ansicht. Übertrage ihn bei Bedarf in dein Heft.</p>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={draft} />
        <fieldset><legend>Prüfe deine Anleitung</legend>
          {text.criteria.map((criterion, index) => <label className="trip-option" key={criterion}>
            <input type="checkbox" checked={!!criteria[index]} disabled={!draft.trim()}
              onChange={event => setCriteria({ ...criteria, [index]: event.target.checked })} />
            {criterion}
          </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name={modelName} checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />
            {option}
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer
          ? 'Richtig. Das System vergleicht Bereich und Höchstdauer mit seinen gespeicherten Einträgen.'
          : 'Prüfe an der Angebotstafel, ob bei einer längeren Höchstdauer wieder Treffer erscheinen.')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
