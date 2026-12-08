import { useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { Icon } from '../design/Icon.tsx';
import { HintLadder } from './HintLadder.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { BonusTask } from './BonusTask.tsx';
import lesson from '../../../../content/r8/berufe-entscheiden.json' with { type: 'json' };

export const careerUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'job', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

type Job = typeof lesson.catalog[number];
type Filters = { area: string; place: string; start: number };
const places: Record<string, string> = { drinnen: 'drinnen', 'draußen': 'draußen', beides: 'drinnen und draußen' };
const placeLabel = (place: string) => places[place] ?? place;
const purposes = [['informieren', 'informieren'], ['werben', 'werben'], ['meinung', 'Meinung sagen']] as const;
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fillIn = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

/** Trefferliste: Bereich und Ort exakt, Arbeitsbeginn „ab“ der gewählten Uhrzeit. */
export function filterJobs(catalog: Job[], filters: Filters) {
  return catalog.filter(job => (!filters.area || job.area === filters.area)
    && (!filters.place || job.place === filters.place) && job.start >= filters.start);
}
export const expectedJobs = filterJobs(lesson.catalog, lesson.wishes).map(job => job.id);
/** Zusatzaufgabe: der Technikberuf ab 7 Uhr, der nur drinnen stattfindet. */
export const bonusJob = filterJobs(lesson.catalog, { area: 'Technik', place: 'drinnen', start: 7 }).find(job => !expectedJobs.includes(job.id))!.id;

export function CareerLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const proactive = level !== 'profi';
  const [estimate, setEstimate] = useState('');
  const [filters, setFilters] = useState<Filters>({ area: '', place: '', start: 0 });
  const [opened, setOpened] = useState<string>();
  const [compare, setCompare] = useState<string[]>([]);
  const [purposeOf, setPurposeOf] = useState<Record<string, string>>({});
  const [trusted, setTrusted] = useState<string>();
  const [sourcesChecked, setSourcesChecked] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [view, setView] = useState<'start' | 'mediathek' | 'nachrichten'>('start');
  const [messageRead, setMessageRead] = useState(false);
  const [media, setMedia] = useState({ subject: '', kind: '', minutes: 15 });
  const [openedMedia, setOpenedMedia] = useState<string>();
  const [mediaAnswers, setMediaAnswers] = useState<Record<number, number>>({});
  const [mediaChecked, setMediaChecked] = useState(false);
  const [draft, setDraft] = useState('');
  const [criteria, setCriteria] = useState<Record<number, boolean>>({});
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);
  const [bonusChoice, setBonusChoice] = useState('');
  const [bonusChecked, setBonusChecked] = useState(false);

  const results = filterJobs(lesson.catalog, filters);
  const estimateValue = Number(estimate.replace(',', '.'));
  const filterMatch = results.length === expectedJobs.length && results.every(job => expectedJobs.includes(job.id));
  const compared = compare.map(id => lesson.catalog.find(job => job.id === id)!);
  const sourcesCorrect = lesson.sources.every(source => purposeOf[source.id] === source.purpose) && lesson.sources.find(source => source.id === trusted)?.trust === true;
  const mediaResults = lesson.media.filter(item => (!media.subject || item.subject === media.subject) && (!media.kind || item.kind === media.kind) && item.minutes <= media.minutes);
  const target = lesson.media.find(item => item.target)!;
  const mediaCorrect = text.mediaQuestions.every((question, index) => mediaAnswers[index] === question.correct);
  const reached = [
    estimate.trim() && Number.isFinite(estimateValue) && 'vermutung',
    filterMatch && compare.length === 2 && 'filter',
    sourcesChecked && sourcesCorrect && 'quellen',
    openedMedia === target.id && mediaChecked && mediaCorrect && 'mediathek',
    draft.trim() && text.criteria.every((_, index) => criteria[index]) && 'produkt',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    bonusChecked && bonusChoice === bonusJob && 'drinnen',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  function toggleCompare(id: string) {
    setCompare(current => current.includes(id) ? current.filter(item => item !== id) : [...current.slice(-1), id]);
  }
  const areas = Array.from(new Set(lesson.catalog.map(job => job.area)));
  const subjects = Array.from(new Set(lesson.media.map(item => item.subject)));
  const kinds = Array.from(new Set(lesson.media.map(item => item.kind)));
  const rows: [string, (job: Job) => string][] = [
    ['Bereich', job => job.area], ['Arbeitsort', job => placeLabel(job.place)], ['Arbeitsbeginn', job => 'ab ' + job.start + ' Uhr'],
    ['Schulabschluss', job => job.degree], ['Ausbildungsdauer', job => String(job.years).replace('.', ',') + ' Jahre'],
    ['Vergütung 1. Jahr', job => euro.format(job.pay) + ' (Beispielwert)'], ['Aufgaben', job => job.tasks], ['Stärken', job => job.strengths.join(', ')],
  ];

  return <Course unit={careerUnit} subject="Digitaler Informationsaustausch" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <label className="trip-scenario">{text.estimate}
          <input inputMode="numeric" maxLength={2} value={estimate} onChange={event => setEstimate(event.target.value)} />
        </label>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'portal', title: 'Berufe finden und vergleichen', done: done.has('filter'), content: <>
<Callout kind="task"><p>{text.try}</p></Callout>
        <div className="portal">
          <div className="portal-bar"><Icon name="job" size={24} /><strong>Berufe-Kompass</strong><span>Berufsportal · öffentlicher Bereich</span></div>
          <div className="information-filters">
            <label>Bereich<select value={filters.area} onChange={event => setFilters({ ...filters, area: event.target.value })}>
              <option value="">Alle Bereiche</option>{areas.map(area => <option key={area}>{area}</option>)}
            </select></label>
            <label>Arbeitsort<select value={filters.place} onChange={event => setFilters({ ...filters, place: event.target.value })}>
              <option value="">Egal</option>{Object.entries(places).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>Arbeitsbeginn<select value={filters.start} onChange={event => setFilters({ ...filters, start: Number(event.target.value) })}>
              <option value={0}>Egal</option>{[6, 7, 8].map(hour => <option key={hour} value={hour}>ab {hour} Uhr</option>)}
            </select></label>
          </div>
          <p role="status" className="portal-count">{results.length ? fillIn(text.result.found, { count: String(results.length) }) : text.result.none}
            {estimate && Number.isFinite(estimateValue) && filterMatch && ' · ' + fillIn(text.result.estimate, { estimate: String(estimateValue) })}</p>
          <ul className="portal-results">{results.map(job => <li key={job.id}>
            <div className="portal-job">
              <strong>{job.title}</strong>
              <span>{job.area} · {placeLabel(job.place)} · ab {job.start} Uhr</span>
            </div>
            <div className="portal-actions">
              <button type="button" aria-expanded={opened === job.id} onClick={() => setOpened(opened === job.id ? undefined : job.id)}>Steckbrief</button>
              <label className="trip-option"><input type="checkbox" checked={compare.includes(job.id)} onChange={() => toggleCompare(job.id)} />Vergleichen</label>
            </div>
            {opened === job.id && <dl className="portal-profile">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value(job)}</dd></div>)}</dl>}
          </li>)}</ul>
          <p className="course-note">Vergütungen sind ausgedachte Beispielwerte für die Übung.</p>
        </div>
        <HintLadder id="filter" steps={hints.filter[language]} attempt={JSON.stringify(filters)}
          offer={proactive && results.length === 0} />
        {compared.length === 2 && <div className="trip-scroll" tabIndex={0} role="region" aria-label={text.compareTitle}>
          <table className="compare-table">
            <caption>{text.compareTitle}</caption>
            <thead><tr><th scope="col">Merkmal</th>{compared.map(job => <th scope="col" key={job.id}>{job.title}</th>)}</tr></thead>
            <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th>{compared.map(job => <td key={job.id}>{value(job)}</td>)}</tr>)}</tbody>
          </table>
        </div>}
        {compare.length > 0 && compare.length < 2 && <p className="course-note">Wähle noch einen zweiten Beruf zum Vergleichen.</p>}
        <HintLadder id="vergleich" steps={hints.vergleich[language]} attempt={compare.join(',')} />

                  </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: bonusChecked && bonusChoice === bonusJob, content: <>
<BonusTask bonus={lesson.bonus[0]} language={language} done={bonusChecked && bonusChoice === bonusJob}>
          <label>Dieser Beruf kommt hinzu<select value={bonusChoice} onChange={event => { setBonusChoice(event.target.value); setBonusChecked(false); }}>
            <option value="">Bitte auswählen</option>
            {lesson.catalog.filter(job => job.area === 'Technik').map(job => <option key={job.id} value={job.id}>{job.title}</option>)}
          </select></label>
          <button type="button" disabled={!bonusChoice} onClick={() => setBonusChecked(true)}>Prüfen</button>
          {bonusChecked && bonusChoice !== bonusJob && <p className="information-feedback" role="status">Noch nicht. Stelle Technik, drinnen und ab 7 Uhr ein und vergleiche mit deinen bisherigen Treffern.</p>}
        </BonusTask>
                  </> },
          { id: 'quellen', title: 'Quellencheck', done: done.has('quellen'), content: <>
<Callout kind="task" title="Aufgabe · Quellen prüfen"><p>{text.sourcesTask}</p></Callout>
        <div className="source-cards">{lesson.sources.map(source => {
          const content = source[language];
          return <fieldset key={source.id} className="source-card">
            <legend>{content.from}</legend>
            <p>„{content.text}“</p>
            <label>Wozu wurde das geschrieben?<select value={purposeOf[source.id] ?? ''} onChange={event => { setPurposeOf({ ...purposeOf, [source.id]: event.target.value }); setSourcesChecked(false); }}>
              <option value="">Bitte auswählen</option>{purposes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label className="trip-option"><input type="radio" name="trusted-source" checked={trusted === source.id}
              onChange={() => { setTrusted(source.id); setSourcesChecked(false); }} />Dieser Aussage traue ich für die Entscheidung.</label>
            {sourcesChecked && <p className="information-feedback">{purposeOf[source.id] === source.purpose ? 'Zweck richtig erkannt.' : 'Prüfe noch einmal, wer das geschrieben hat und was er will.'}</p>}
          </fieldset>;
        })}</div>
        <button type="button" className="primary" disabled={lesson.sources.some(source => !purposeOf[source.id]) || !trusted} onClick={() => setSourcesChecked(true)}>Quellen prüfen</button>
        <div className="course-feedback" role="status">{sourcesChecked && (sourcesCorrect
          ? 'Richtig. Der Steckbrief informiert sachlich, nennt die Herkunft und ist aktuell. Werbung und Kommentar eignen sich nicht als Grundlage.'
          : 'Noch nicht ganz. Prüfe bei jeder Aussage, wer sie geschrieben hat und ob man sie überprüfen kann.')}</div>
        <HintLadder id="quellen" steps={hints.quellen[language]} attempt={JSON.stringify([purposeOf, trusted])} offer={proactive && sourcesChecked && !sourcesCorrect} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('apply')}>
        <TaskSteps label="Aufgaben in Anwenden" steps={[
          { id: 'plattform', title: 'Lernplattform nutzen', done: done.has('mediathek'), content: <>
<Callout kind="task" title="Aufgabe · Lernplattform"><p>{text.mediaTask}</p></Callout>
        <div className="platform">
          <div className="portal-bar"><Icon name="summary" size={24} /><strong>Lernwolke</strong><span>{loggedIn ? 'Geschützter Bereich · angemeldet als Schülerkonto' : 'Öffentlicher Bereich'}</span>
            {loggedIn && <button type="button" className="course-toggle" onClick={() => { setLoggedIn(false); setView('start'); }}>Abmelden</button>}</div>
          {!loggedIn ? <div className="platform-public">
            <p>Willkommen auf der Lernplattform deiner Schule. Ohne Anmeldung siehst du nur allgemeine Neuigkeiten. Kurse, Nachrichten und die Mediathek deiner Klasse liegen im geschützten Bereich.</p>
            <button type="button" className="primary" onClick={() => setLoggedIn(true)}>Mit Schulkonto anmelden (Übung)</button>
            <p className="course-note">In dieser Übung brauchst du kein Passwort. Echte Zugangsdaten gibst du nur auf der echten Seite deiner Schule ein.</p>
          </div> : <>
            <nav className="platform-tiles" aria-label="Bereiche der Lernplattform">
              <button type="button" aria-pressed={view === 'nachrichten'} onClick={() => { setView('nachrichten'); setMessageRead(true); }}>Nachrichten{!messageRead && <span className="chip chip--xp">1 neu</span>}</button>
              <button type="button" aria-pressed={view === 'mediathek'} onClick={() => setView('mediathek')}>Mediathek</button>
              <button type="button" aria-pressed={view === 'start'} onClick={() => setView('start')}>Kurse</button>
            </nav>
            {view === 'start' && <p>Kurs „Berufsorientierung 8b“: Praktikumswunsch bis Freitag abgeben.</p>}
            {view === 'nachrichten' && <blockquote className="platform-message">{text.message}</blockquote>}
            {view === 'mediathek' && <div>
              <div className="information-filters">
                <label>Fach<select value={media.subject} onChange={event => setMedia({ ...media, subject: event.target.value })}>
                  <option value="">Alle Fächer</option>{subjects.map(subject => <option key={subject}>{subject}</option>)}
                </select></label>
                <label>Medienart<select value={media.kind} onChange={event => setMedia({ ...media, kind: event.target.value })}>
                  <option value="">Alle</option>{kinds.map(kind => <option key={kind}>{kind}</option>)}
                </select></label>
                <label>Höchstdauer<select value={media.minutes} onChange={event => setMedia({ ...media, minutes: Number(event.target.value) })}>
                  {[5, 10, 15].map(value => <option key={value} value={value}>{value} Minuten</option>)}
                </select></label>
              </div>
              <p role="status" className="portal-count">{mediaResults.length} Treffer</p>
              <ul className="portal-results">{mediaResults.map(item => <li key={item.id}><div className="portal-job">
                <strong>{item.title}</strong><span>{item.subject} · {item.kind} · {item.minutes} Min.</span></div>
                <button type="button" onClick={() => { setOpenedMedia(item.id); setMediaChecked(false); }}>Öffnen</button>
              </li>)}</ul>
              {openedMedia && openedMedia !== target.id && <p className="course-note">Dieses Material passt nicht zu Kims Aufgabe. Prüfe deine Filter.</p>}
              {openedMedia === target.id && <div className="media-card">
                <h4>{target.title}</h4>
                <ol className="media-slides">{text.mediaSlides.map(slide => <li key={slide}>{slide}</li>)}</ol>
                {text.mediaQuestions.map((question, index) => <fieldset key={question.text}><legend>{question.text}</legend>
                  {question.options.map((option, choice) => <label className="trip-option" key={option}>
                    <input type="radio" name={'media-' + index} checked={mediaAnswers[index] === choice}
                      onChange={() => { setMediaAnswers({ ...mediaAnswers, [index]: choice }); setMediaChecked(false); }} />{option}
                  </label>)}
                </fieldset>)}
                <button type="button" disabled={text.mediaQuestions.some((_, index) => mediaAnswers[index] === undefined)} onClick={() => setMediaChecked(true)}>Antworten prüfen</button>
                <div className="course-feedback" role="status">{mediaChecked && (mediaCorrect ? 'Richtig. Du hast das Wichtigste aus dem Erklärvideo gesichert.' : 'Lies die Abschnitte noch einmal und prüfe deine Antworten.')}</div>
              </div>}
            </div>}
          </>}
        </div>
        <HintLadder id="mediathek" steps={hints.mediathek[language]} attempt={JSON.stringify([media, openedMedia, mediaAnswers])}
          offer={proactive && ((mediaChecked && !mediaCorrect) || (!!openedMedia && openedMedia !== target.id))} />
                  </> },
          { id: 'transfer', title: 'Übertragen', content: <>
<Callout kind="task" title="Aufgabe · Übertragen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Entscheidungskarte"><p>{text.product}</p></Callout>
        <label>Deine Entscheidungskarte
          <textarea rows={7} maxLength={2000} value={draft} onChange={event => { setDraft(event.target.value); setCriteria({}); }} />
        </label>
        <p>Der Entwurf bleibt in dieser Ansicht. Übertrage ihn bei Bedarf in dein Heft.</p>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={draft} />
        <fieldset><legend>Prüfe deine Entscheidungskarte</legend>
          {text.criteria.map((criterion, index) => <label className="trip-option" key={criterion}>
            <input type="checkbox" checked={!!criteria[index]} disabled={!draft.trim()}
              onChange={event => setCriteria({ ...criteria, [index]: event.target.checked })} />{criterion}
          </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="career-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />{option}
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer
          ? 'Richtig. Die Suche vergleicht deinen Filter mit dem gespeicherten Arbeitsbeginn im Steckbrief.'
          : 'Öffne den Steckbrief von Bäcker/in und vergleiche den Arbeitsbeginn mit deinem Filter.')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
