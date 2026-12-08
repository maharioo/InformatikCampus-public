import { useCallback, useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { HintLadder } from './HintLadder.tsx';
import { BonusTask } from './BonusTask.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { Sheet } from '../sheet/Sheet.tsx';
import { address, parseAddressList, rangesFor } from '../sheet/engine.ts';
import type { Cells } from '../sheet/engine.ts';
import lesson from '../../../../content/r8/tabellenblatt.json' with { type: 'json' };

export const sheetBasicsUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'brush', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

const palette = lesson.palette;
const colorOf = Object.fromEntries(palette.map(entry => [entry.name, entry.color]));
const pictureSize = { rows: lesson.picture.rows.length, cols: lesson.picture.rows[0].length };
const square = Array.from({ length: pictureSize.cols }, () => 44);
const canvasSize = { rows: 8, cols: 8 };
const scheduleSize = { rows: 6, cols: 2 };
const fillIn = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

/** Soll-Farbe je Zelle des Pixelbilds (Farbname), aus dem Raster der Inhalte. */
export const pictureTarget: Record<string, string> = Object.fromEntries(lesson.picture.rows.flatMap((row, r) =>
  [...row].flatMap((char, c) => char === '.' ? [] : [[address(r, c), (lesson.picture.colors as Record<string, string>)[char]]])));

/** Mias Adressliste: je Farbe die kürzesten Zeilenbereiche. */
export const pictureList = Object.values(lesson.picture.colors).map(color => ({
  color, ranges: rangesFor(Object.keys(pictureTarget).filter(key => pictureTarget[key] === color)),
}));

/** Anzahl der Zellen, deren Füllfarbe nicht zum Bild passt (fehlend, falsch oder zu viel). */
export function pictureMismatches(cells: Cells) {
  let count = 0;
  for (let row = 0; row < pictureSize.rows; row++) for (let col = 0; col < pictureSize.cols; col++) {
    const key = address(row, col);
    const expected = pictureTarget[key] ? colorOf[pictureTarget[key]] : undefined;
    if ((cells[key]?.fill ?? undefined) !== expected) count++;
  }
  return count;
}

export function scheduleCorrect(cells: Cells) {
  return lesson.schedule.days.every((day, index) => cells['A' + (index + 2)]?.value === day)
    && lesson.schedule.counts.every((count, index) => cells['B' + (index + 2)]?.value === count);
}

function scheduleCells(): Cells {
  return {
    A1: { value: 'Tag', locked: true }, B1: { value: 'Anmeldungen', locked: true }, A2: { value: lesson.schedule.days[0] },
    [lesson.schedule.typo.cell]: { value: lesson.schedule.typo.value },
  };
}

/** Vergleich der eigenen Adressliste mit dem eigenen Bild. */
export function compareList(cells: Cells, text: string) {
  const painted = new Set(Object.keys(cells).filter(key => cells[key]?.fill));
  const list = parseAddressList(text, canvasSize);
  const missing = [...painted].filter(key => !list.cells.has(key)).sort();
  const extra = [...list.cells].filter(key => !painted.has(key)).sort();
  return { painted: painted.size, missing, extra, unknown: list.unknown, usedRange: list.usedRange,
    matches: painted.size > 0 && !missing.length && !extra.length && !list.unknown.length };
}

export function SheetBasicsLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const proactive = level !== 'profi';
  const [guess, setGuess] = useState<number>();
  const [practice, setPractice] = useState<Cells>({});
  const [targetIndex, setTargetIndex] = useState(0);
  const [picture, setPicture] = useState<Cells>({});
  const [pictureChecked, setPictureChecked] = useState(false);
  const [schedule, setSchedule] = useState<Cells>(scheduleCells);
  const [canvas, setCanvas] = useState<Cells>({});
  const [list, setList] = useState('');
  const [ownCheck, setOwnCheck] = useState(false);
  const [bonusInput, setBonusInput] = useState('');
  const [bonusChecked, setBonusChecked] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);

  const onTarget = useCallback((label: string) => {
    setTargetIndex(index => index < lesson.targets.length && label === lesson.targets[index] ? index + 1 : index);
  }, []);
  const mismatches = pictureMismatches(picture);
  const pictureOk = pictureChecked && mismatches === 0;
  const scheduleOk = scheduleCorrect(schedule);
  const own = compareList(canvas, list);
  const ownAuto = [own.painted >= 12, own.matches, own.usedRange];
  const bonusDone = bonusChecked && Number(bonusInput.trim()) === lesson.bonusAnswer;
  const reached = [
    guess !== undefined && 'vermutung',
    targetIndex >= lesson.targets.length && 'adressen',
    pictureOk && 'pixelbild',
    scheduleOk && 'spielplan',
    ownAuto.every(Boolean) && ownCheck && 'produkt',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    bonusDone && 'bereich',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  return <Course unit={sheetBasicsUnit} subject="Datenverarbeitung" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <fieldset><legend>{text.estimate}</legend>
          {lesson.picture.guessOptions.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="t1-guess" checked={guess === index} onChange={() => setGuess(index)} />{option}
          </label>)}
        </fieldset>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'adressen', title: 'Zellen finden', done: done.has('adressen'), content: <>
            <Callout kind="task" title="Aufgabe · Zellen finden"><p>{text.targetTask}</p></Callout>
            <ol className="target-list">{lesson.targets.map((target, index) => <li key={target}
              className={index < targetIndex ? 'is-done' : index === targetIndex ? 'is-current' : ''}>
              <code>{target}</code>{index < targetIndex ? ' ✓' : index === targetIndex ? ' ← jetzt' : ''}
            </li>)}</ol>
            <Sheet size={canvasSize} cells={practice} onChange={setPractice} label="Übungsblatt" onSelectionChange={onTarget} />
            <HintLadder id="adressen" steps={hints.adressen[language]} attempt={String(targetIndex)} />
          </> },
          { id: 'pixel', title: 'Pixel-Botschaft', done: pictureOk, content: <>
            <Callout kind="task" title="Aufgabe · Pixel-Botschaft"><p>{text.pictureTask}</p></Callout>
            <div className="pixel-list" aria-label="Mias Adressliste">{pictureList.map(entry => <p key={entry.color}>
              <span className="pixel-color" style={{ ['--swatch' as string]: colorOf[entry.color] }} aria-hidden="true" />
              <strong>{entry.color}:</strong> <code>{entry.ranges.join(', ')}</code></p>)}</div>
            <Sheet size={pictureSize} cells={picture} onChange={next => { setPicture(next); }} label="Pixel-Botschaft"
              widths={square} rowSize={44} palette={palette} />
            <button type="button" className="primary" onClick={() => setPictureChecked(true)}>Bild prüfen</button>
            <div className={'course-feedback' + (pictureOk ? ' pixel-solved' : '')} role="status">{pictureChecked && (mismatches === 0
              ? text.feedback.pictureOk : fillIn(text.feedback.pictureWrong, { count: String(mismatches) }))}</div>
            <HintLadder id="pixelbild" steps={hints.pixelbild[language]} attempt={String(mismatches)} offer={proactive && pictureChecked && mismatches > 0} />
          </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: bonusDone, content: <>
            <BonusTask bonus={lesson.bonus[0]} language={language} done={bonusDone}>
              <label className="trip-scenario">Anzahl der Zellen
                <input inputMode="numeric" maxLength={3} value={bonusInput} onChange={event => { setBonusInput(event.target.value); setBonusChecked(false); }} />
              </label>
              <button type="button" disabled={!bonusInput.trim()} onClick={() => setBonusChecked(true)}>Prüfen</button>
              {bonusChecked && !bonusDone && <p className="information-feedback" role="status">Noch nicht. Zähle die Spalten von B bis I und die Zeilen von 2 bis 7 und multipliziere.</p>}
            </BonusTask>
          </> },
          { id: 'spielplan', title: 'Spielplan', done: scheduleOk, content: <>
            <Callout kind="task" title="Aufgabe · Spielplan"><p>{text.scheduleTask}</p></Callout>
            <blockquote className="platform-message">{text.message}</blockquote>
            <Sheet size={scheduleSize} cells={schedule} onChange={setSchedule} label="Spielplan" widths={[150, 150]} />
            <div className="course-feedback" role="status">{scheduleOk ? 'Der Spielplan ist vollständig und richtig.' : ''}</div>
            <HintLadder id="spielplan" steps={hints.spielplan[language]} attempt={JSON.stringify(schedule)} />
          </> },
        ]} />
      </CourseSection>
      <CourseSection {...section('apply')}>
        <Callout kind="task" title="Aufgabe · Übertragen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
      </CourseSection>
      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Eigenes Pixel-Rätsel"><p>{text.product}</p></Callout>
        <Sheet size={canvasSize} cells={canvas} onChange={setCanvas} label="Dein Pixel-Rätsel" widths={Array(8).fill(44)} rowSize={44} palette={palette} />
        <label>Deine Adressliste
          <textarea rows={4} maxLength={600} value={list} placeholder="Zum Beispiel: Rot: B2:D2, C3" onChange={event => setList(event.target.value)} />
        </label>
        <div className="own-check" role="status">
          {own.painted === 0 ? <p>Male zuerst ein Bild.</p> : own.matches ? <p className="is-ok">{text.feedback.listOk}</p> : <>
            {own.missing.length > 0 && <p>{fillIn(text.feedback.listMissing, { cells: own.missing.join(', ') })}</p>}
            {own.extra.length > 0 && <p>{fillIn(text.feedback.listExtra, { cells: own.extra.join(', ') })}</p>}
            {own.unknown.length > 0 && <p>{fillIn(text.feedback.listUnknown, { cells: own.unknown.join(', ') })}</p>}
          </>}
        </div>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={list} offer={proactive && own.painted > 0 && list.trim() !== '' && !own.matches} />
        <fieldset><legend>Prüfe dein Rätsel</legend>
          {text.criteria.map((criterion, index) => index < 3
            ? <p key={criterion} className={'auto-criterion' + (ownAuto[index] ? ' is-ok' : '')}>{ownAuto[index] ? '✓' : '○'} {criterion}</p>
            : <label className="trip-option" key={criterion}>
              <input type="checkbox" checked={ownCheck} disabled={!ownAuto.every(Boolean)} onChange={event => setOwnCheck(event.target.checked)} />{criterion}
            </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="t1-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} /><code>{option}</code>
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer
          ? 'Richtig. Zuerst die Spalte, dann die Zeile.' : 'Die Adresse nennt zuerst den Buchstaben der Spalte, dann die Nummer der Zeile.')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
