import { useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout, ExampleToggle } from '../design/Callout.tsx';
import lesson from '../../../../content/r8/klassenausflug.json' with { type: 'json' };
import { Sheet } from '../sheet/Sheet.tsx';
import { SheetError, valueAt } from '../sheet/engine.ts';
import type { Cells } from '../sheet/engine.ts';
import { budgetCells, budgetPositions, budgetSize, budgetWidths, diagnoseBudgetCell, passesBudgetCell, withInputs } from './budget.ts';
import { HintLadder } from './HintLadder.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { BonusTask } from './BonusTask.tsx';

type Values = Record<string, number>;
export const tripUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'sheet', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };
const startingValues: Values = Object.fromEntries([
  ...lesson.scenario.items.flatMap((item, index) => [['B' + (index + 2), item.quantity], ['C' + (index + 2), item.price]]),
  ['G2', lesson.scenario.surcharge],
  ['G3', lesson.scenario.people],
]);
// Verdeckte Prüfwerte: Formeln mit festen Zahlen statt Zellbezügen fallen hier auf.
const changedValues: Values = { B2: 21, B3: 21, B4: 8, C2: 8.3, C3: 5.2, C4: 14.5, G2: 15, G3: 21 };
const zeroSurcharge: Values = { ...changedValues, G2: 0 };
const testVariants = [startingValues, changedValues, zeroSurcharge];
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const initialCells = budgetCells(lesson.scenario);
const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

function hint(address: string) {
  return address + ': Stimmt noch nicht für alle Testwerte. Der Tipp unter der Leiste passt zu deiner Formel.';
}

export function TripLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const [estimate, setEstimate] = useState('');
  const [plan, setPlan] = useState<Record<string, boolean>>({});
  const [sheet, setSheet] = useState<Cells>(initialCells);
  const [checked, setChecked] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);
  const [draft, setDraft] = useState('');
  const [criteria, setCriteria] = useState<Record<number, boolean>>({});
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const proactive = level !== 'profi';
  const values: Values = Object.assign({}, startingValues,
    ...lesson.planOptions.filter(option => plan[option.id]).map(option => option.set));

  const cells = withInputs(sheet, values);
  const passed = Object.fromEntries(budgetPositions.map(key => [key, passesBudgetCell(key, sheet, testVariants)]));
  const marks = checked ? Object.fromEntries(budgetPositions.map(key => [key, passed[key] ? 'ok' as const : 'wrong' as const])) : undefined;
  const notes = checked ? Object.fromEntries(budgetPositions.map(key => [key, passed[key] ? key + ': Stimmt auch mit anderen Werten.' : hint(key)])) : undefined;
  const perPersonValue = sheet.E6?.formula ? valueAt('E6', cells, budgetSize) : undefined;
  const perPerson = perPersonValue instanceof SheetError ? perPersonValue : typeof perPersonValue === 'number' ? perPersonValue : undefined;
  const limit = lesson.scenario.limit;
  const withinLimit = typeof perPerson === 'number' && perPerson <= limit;
  const estimateValue = Number(estimate.replace(',', '.'));
  const passing = budgetPositions.filter(key => passed[key]).length;
  const bonusDone = !!plan.cancel && withinLimit && passed.E6;
  const sheetDone = checked && passing === budgetPositions.length;
  const reached = [
    estimate.trim() && Number.isFinite(estimateValue) && 'estimate',
    sheetDone && 'sheet',
    withinLimit && passed.E6 && 'decision',
    draft.trim() && text.criteria.every((_, index) => criteria[index]) && 'product',
    answerChecked && answer === lesson.check.correct && 'quiz',
    bonusDone && 'absage',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  return <Course unit={tripUnit} subject="Datenverarbeitung" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <label className="trip-scenario">{text.estimate}
          <input inputMode="decimal" maxLength={8} value={estimate} onChange={event => setEstimate(event.target.value)} />
        </label>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <p>{text.understand}</p>
        <ExampleToggle summary="Was ist ein Zellbezug?"><p>{lesson.glossary[language]}</p></ExampleToggle>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="task"><p>{text.try}</p></Callout>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <Sheet size={budgetSize} cells={cells} widths={budgetWidths} label="Tabellenlabor Klassenausflug" marks={marks} notes={notes}
          onChange={next => { setSheet(next); setChecked(false); }}
          renderHelp={key => {
            if (!budgetPositions.includes(key)) return null;
            const cause = diagnoseBudgetCell(key, sheet);
            const stuck = (checked && !passed[key]) || cause === 'fehlerwert';
            return <HintLadder key={key + cause} id={key + cause} steps={hints[cause][language]} label={'Tipp zu ' + key}
              attempt={JSON.stringify(sheet[key] ?? {})} offer={proactive && stuck} />;
          }} />
        <Callout kind="test"><p>{text.testInfo}</p></Callout>
        <button type="button" className="primary" onClick={() => setChecked(true)}>Tabelle prüfen</button>
        <div className="course-feedback" role="status">
          {checked && passing + ' von ' + budgetPositions.length + ' Formeln stimmen in allen Testfällen.'
            + (passing < budgetPositions.length ? ' Rot markierte Zellen antippen, dann siehst du einen Hinweis.' : '')}
        </div>
      </CourseSection>
      <CourseSection {...section('apply')}>
        <TaskSteps label="Aufgaben in Anwenden" steps={[
          { id: 'entscheiden', title: 'Plan entscheiden', done: done.has('decision'), content: <>
<Callout kind="task" title="Aufgabe · Entscheiden"><p>{text.decide}</p></Callout>
        <HintLadder id="entscheiden" steps={hints.entscheiden[language]} attempt={JSON.stringify(plan)}
          offer={proactive && typeof perPerson === 'number' && perPerson > limit && Object.values(plan).some(Boolean)} />
        <fieldset><legend>Änderungen am Plan</legend>
          {lesson.planOptions.map(option => <label className="trip-option" key={option.id}>
            <input type="checkbox" checked={!!plan[option.id]}
              onChange={event => setPlan({ ...plan, [option.id]: event.target.checked })} />
            {option[language]}
          </label>)}
        </fieldset>
        <div className="trip-decision" role="status">
          {typeof perPerson === 'number' ? <>
            <strong>E6 · Pro Person: {euro.format(perPerson)}</strong>
            <span>{fill(withinLimit ? text.result.under : text.result.over, { diff: euro.format(Math.abs(perPerson - limit)) })}</span>
            {estimate && Number.isFinite(estimateValue) && <span>{fill(text.result.estimate, { estimate: euro.format(estimateValue) })}</span>}
          </> : <span>{perPerson instanceof SheetError ? perPerson.code + ' in E6. Prüfe deine Formel.' : text.result.missing}</span>}
        </div>
                  </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: bonusDone, content: <>
<BonusTask bonus={lesson.bonus[0]} language={language} done={bonusDone}
          progress={plan.cancel ? (withinLimit ? 'Unter 15 €. Prüfe noch, ob deine Formel in E6 stimmt.' : 'Mit der Absage ist der Plan noch zu teuer.') : undefined} />
                  </> },
          { id: 'transfer', title: 'Übertragen', content: <>
<Callout kind="task" title="Aufgabe · Übertragen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
          </> },
        ]} />
      </CourseSection>
      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Budgetempfehlung"><p>{text.product}</p></Callout>
        <label>Deine Budgetempfehlung
          <textarea rows={7} maxLength={2000} value={draft} onChange={event => {
            setDraft(event.target.value);
            setCriteria({});
          }} />
        </label>
        <p>Der Entwurf bleibt in dieser Ansicht. Übertrage ihn bei Bedarf in dein Heft.</p>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={draft} />
        <fieldset><legend>Prüfe deine Empfehlung</legend>
          {text.criteria.map((criterion, index) => <label className="trip-option" key={criterion}>
            <input type="checkbox" checked={!!criteria[index]} disabled={!draft.trim()}
              onChange={event => setCriteria({ ...criteria, [index]: event.target.checked })} />
            {criterion}
          </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {lesson.check.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="trip-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />
            <code>{option}</code>
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.check.correct
          ? 'Richtig. D2 wandert mit, $G$2 bleibt fest.'
          : 'Prüfe, welcher Bezug sich beim Kopieren verschiebt.')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
