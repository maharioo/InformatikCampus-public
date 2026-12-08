import { useCallback, useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { HintLadder } from './HintLadder.tsx';
import { BonusTask } from './BonusTask.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { CodeLab, ObjectCard, Stage, formatAttribute } from '../code/CodeLab.tsx';
import type { LabResult } from '../code/CodeLab.tsx';
import { attributeLabels, attributes, changes, countStatements, distance, runProgram } from '../code/runtime.ts';
import type { Attribute, Program, SpriteState, Stmt } from '../code/runtime.ts';
import lesson from '../../../../content/r8/objekte-buehne.json' with { type: 'json' };

export const objectsUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'code', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

const bit = lesson.sprites.bit as SpriteState;
const kiki = lesson.sprites.kiki as SpriteState;
const at = (sprite: SpriteState, place: { x: number; y: number }) => ({ ...sprite, x: place.x, y: place.y });
const fillIn = (template: string, values: Record<string, string | number | boolean>) => template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const flag = (body: Stmt[]): Program[string] => [{ event: 'flag', body }];

const discoverSprites = [at(bit, lesson.discover.start)];
const discoverPrograms = (lesson.discover.programs as Stmt[][]).map(body => ({ Bit: flag(body) }));
const predictSprites = [at(bit, lesson.predict.start)];
const predictProgram = { Bit: flag(lesson.predict.program as Stmt[]) };
const predictAsk = lesson.predict.ask as Attribute[];
/** Erwartete Werte der Vorhersage, berechnet mit derselben Laufzeit wie die Bühne. */
export const predictExpected = runProgram(predictSprites, predictProgram).after.Bit;
const goalSprites = [bit];
const goalStart = { Bit: flag([]) };
const twoSprites = [bit, kiki];
const twoStart: Program = { Bit: flag([{ op: 'sayFor', text: 'Hallo!', secs: 2 }]), Kiki: [{ event: 'click', body: [] }] };
const debugSprites = [at(kiki, lesson.debug.start)];
const debugStart = { Kiki: flag(lesson.debug.program as Stmt[]) };
const bonusSprites = [at(bit, { x: 0, y: 0 })];
const showStart: Program = { Bit: flag([]), Kiki: flag([]) };
const looks: Attribute[] = ['costume', 'size', 'color'];

/** Blocktext wie in Scratch, für die Programmansicht ohne Bühne. */
export function describe(stmt: Stmt) {
  switch (stmt.op) {
    case 'move': return `gehe ${stmt.steps}er Schritt`;
    case 'turnRight': return `drehe dich ↻ um ${stmt.degrees} Grad`;
    case 'turnLeft': return `drehe dich ↺ um ${stmt.degrees} Grad`;
    case 'changeSize': return `ändere Größe um ${stmt.by}`;
    case 'sayFor': return `sage ${stmt.text} für ${stmt.secs} Sekunden`;
    case 'say': return `sage ${stmt.text}`;
    case 'switchCostume': return `wechsle zu Kostüm ${stmt.costume}`;
    default: return stmt.op;
  }
}

/** Prüft die Zusatzaufgabe: vier Seiten von mindestens 40 Schritten, Ende gleich Anfang. */
export function isSquareWalk(result: Pick<LabResult, 'before' | 'after' | 'trace'>) {
  const start = result.before.Bit;
  const end = result.after.Bit;
  if (!start || !end || Math.abs(end.x - start.x) > 1 || Math.abs(end.y - start.y) > 1 || end.direction !== start.direction) return false;
  const corners = [{ x: start.x, y: start.y }];
  for (const event of result.trace) if (event.sprite === 'Bit' && (event.changed.includes('x') || event.changed.includes('y'))) {
    const last = corners[corners.length - 1];
    const point = { x: Number(event.values.x ?? last.x), y: Number(event.values.y ?? last.y) };
    corners.push(point);
  }
  // Aufeinanderfolgende Schritte in derselben Richtung zu Seiten zusammenfassen.
  const sides: { dx: number; dy: number }[] = [];
  for (let index = 1; index < corners.length; index++) {
    const dx = corners[index].x - corners[index - 1].x;
    const dy = corners[index].y - corners[index - 1].y;
    const last = sides[sides.length - 1];
    if (last && Math.sign(last.dx) === Math.sign(dx) && Math.sign(last.dy) === Math.sign(dy) && Math.abs(last.dx * dy - last.dy * dx) < 1) { last.dx += dx; last.dy += dy; } else sides.push({ dx, dy });
  }
  if (sides.length !== 4) return false;
  const lengths = sides.map(side => Math.hypot(side.dx, side.dy));
  const rightAngles = sides.every((side, index) => { const next = sides[(index + 1) % 4]; return Math.abs(side.dx * next.dx + side.dy * next.dy) < 1; });
  return rightAngles && lengths.every(length => length >= 40 && Math.abs(length - lengths[0]) < 1);
}

const attributeWords = /(x-?Position|y-?Position|\bx\b|\by\b|Richtung|Größe|Kostüm|Farbe|sichtbar)/i;
const methodWords = /(gehe|drehe|ändere|setze|wechsle|sage|zeige|verstecke)/i;
export const explanationOk = (text: string) => text.trim().length >= 30 && attributeWords.test(text) && methodWords.test(text);

/** Kriterien der Mini-Show aus dem Ergebnis eines Starts mit der grünen Fahne. */
export function showCriteria(result: LabResult | undefined) {
  if (!result) return [false, false, false];
  const changed = changes(result.before, result.after);
  const kinds = new Set(Object.values(changed).flat());
  return [
    Boolean(changed.Bit?.length) && Boolean(changed.Kiki?.length),
    countStatements(result.program) >= 4,
    kinds.size >= 3,
  ];
}

export function ObjectsLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const proactive = level !== 'profi';
  const [choice, setChoice] = useState<number>();
  const [discoverResult, setDiscoverResult] = useState<{ choice: number; x: number; y: number; hit: boolean }>();
  const [cardValues, setCardValues] = useState<Record<string, string>>({});
  const [cardChecked, setCardChecked] = useState(false);
  const [prediction, setPrediction] = useState<Record<string, string>>({});
  const [predictChecked, setPredictChecked] = useState(false);
  const [predictTried, setPredictTried] = useState(false);
  const [goalResult, setGoalResult] = useState<{ x: number; y: number; hit: boolean }>();
  const [twoResult, setTwoResult] = useState<Attribute[]>();
  const [debugResult, setDebugResult] = useState<{ x: number; y: number; hit: boolean }>();
  const [bonusResult, setBonusResult] = useState<boolean>();
  const [show, setShow] = useState<LabResult>();
  const [explanation, setExplanation] = useState('');
  const [ownCheck, setOwnCheck] = useState(false);
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);

  const cardFields = Object.entries(lesson.cardTask).filter(([name]) => name !== 'tolerance') as [string, { x: number; y: number }][];
  const cardState = cardFields.flatMap(([name, place]) => (['x', 'y'] as const).map(axis => {
    const raw = cardValues[name + axis]?.replace(',', '.').replace('−', '-').trim() ?? '';
    return { key: name + axis, ok: raw !== '' && Math.abs(Number(raw) - place[axis]) <= lesson.cardTask.tolerance };
  }));
  const cardOk = cardChecked && cardState.every(entry => entry.ok);
  const predictState = predictAsk.map(key => {
    const raw = prediction[key]?.replace(',', '.').replace('−', '-').replace('%', '').trim() ?? '';
    return { key, ok: raw !== '' && Number(raw) === predictExpected[key] };
  });
  const predictCount = predictState.filter(entry => entry.ok).length;
  const predictOk = predictChecked && predictCount === predictAsk.length;
  const showChecks = showCriteria(show);
  const productAuto = [...showChecks, explanationOk(explanation)];

  const reached = [
    discoverResult && 'vermutung',
    cardOk && 'objektkarte',
    predictOk && 'vorhersage',
    goalResult?.hit && 'ziel',
    twoResult?.length && 'zwei',
    debugResult?.hit && 'fehler',
    productAuto.every(Boolean) && ownCheck && 'produkt',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    bonusResult && 'quadrat',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  const onDiscover = useCallback((result: LabResult) => {
    if (result.event !== 'flag' || choice === undefined) return;
    const end = result.after.Bit;
    setDiscoverResult({ choice, x: end.x, y: end.y, hit: distance(end, lesson.discover.target) <= 12 });
  }, [choice]);
  const onGoal = useCallback((result: LabResult) => {
    if (result.event !== 'flag') return;
    const end = result.after.Bit;
    setGoalResult({ x: end.x, y: end.y, hit: distance(end, lesson.goal.target) <= lesson.goal.tolerance });
  }, []);
  const onTwo = useCallback((result: LabResult) => {
    if (result.event !== 'click' || result.sprite !== 'Kiki') return;
    setTwoResult(changes(result.before, result.after).Kiki.filter(key => looks.includes(key)));
  }, []);
  const onDebug = useCallback((result: LabResult) => {
    if (result.event !== 'flag') return;
    const end = result.after.Kiki;
    setDebugResult({ x: end.x, y: end.y, hit: distance(end, lesson.debug.nest) <= lesson.debug.tolerance });
  }, []);
  const onBonus = useCallback((result: LabResult) => { if (result.event === 'flag') setBonusResult(isSquareWalk(result)); }, []);
  const onShow = useCallback((result: LabResult) => { if (result.event === 'flag') setShow(result); }, []);

  return <Course unit={objectsUnit} subject="Programmieren" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <fieldset><legend>{text.estimate}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="p1-guess" checked={choice === index} onChange={() => setChoice(index)} />{option}
          </label>)}
        </fieldset>
        {choice !== undefined && <CodeLab key={choice} id="p1-discover" label={text.options[choice]} sprites={discoverSprites}
          start={discoverPrograms[choice]} toolbox={[]} readOnly markers={[lesson.discover.target]} cards={false} onResult={onDiscover} />}
        <div className="course-feedback" role="status">{discoverResult && (discoverResult.hit ? text.discoverHit : fillIn(text.discoverMiss, discoverResult))}</div>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
        <div className="object-cards">
          <div className="class-card" aria-label="Klassenkarte">
            <p><strong>{text.classCard.name}</strong></p>
            <p><em>Attribute:</em> {text.classCard.attributes}</p>
            <p><em>Methoden:</em> {text.classCard.methods}</p>
          </div>
          <ObjectCard sprite={bit} />
          <ObjectCard sprite={kiki} />
        </div>
        <p className="code-note">{text.cardNote}</p>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'objektkarte', title: 'Objektkarten', done: cardOk, content: <>
            <Callout kind="task" title="Aufgabe · Objektkarten ergänzen"><p>{text.cardTask}</p></Callout>
            <Stage sprites={twoSprites} label="Bühne mit Bit und Kiki" />
            <div className="object-cards">{cardFields.map(([name]) => <div className="object-card" key={name}>
              <p className="object-card-title"><strong>{name}</strong> : FIGUR</p>
              <div className="prediction-grid">{(['x', 'y'] as const).map(axis => {
                const state = cardState.find(entry => entry.key === name + axis);
                return <label key={axis} className={cardChecked ? (state?.ok ? 'is-ok' : 'is-wrong') : undefined}>{axis}-Position
                  <input inputMode="numeric" maxLength={5} value={cardValues[name + axis] ?? ''}
                    onChange={event => { setCardValues(values => ({ ...values, [name + axis]: event.target.value })); setCardChecked(false); }} />
                </label>;
              })}</div>
              <p className="code-note">Richtung 90 · Größe 100 % · Kostüm {name === 'Bit' ? bit.costume : kiki.costume}</p>
            </div>)}</div>
            <button type="button" className="primary" onClick={() => setCardChecked(true)}>Objektkarten prüfen</button>
            <div className="course-feedback" role="status">{cardChecked && (cardOk ? text.cardOk : text.cardWrong)}</div>
            <HintLadder id="objektkarte" steps={hints.objektkarte[language]} attempt={JSON.stringify(cardValues)} offer={proactive && cardChecked && !cardOk} />
          </> },
          { id: 'vorhersage', title: 'Vorhersagen', done: predictOk, content: <>
            <Callout kind="task" title="Aufgabe · Zustand vorhersagen"><p>{text.predictTask}</p></Callout>
            <div className="prediction-grid" role="group" aria-label="Deine Vorhersage für Bit nachher">{predictAsk.map(key => {
              const state = predictState.find(entry => entry.key === key);
              return <label key={key} className={predictChecked ? (state?.ok ? 'is-ok' : 'is-wrong') : undefined}>{attributeLabels[key]} nachher
                <input inputMode="numeric" maxLength={6} value={prediction[key] ?? ''}
                  onChange={event => { setPrediction(values => ({ ...values, [key]: event.target.value })); setPredictChecked(false); }} />
              </label>;
            })}</div>
            <button type="button" className="primary" onClick={() => { setPredictChecked(true); setPredictTried(true); }}>Vorhersage prüfen</button>
            <div className="course-feedback" role="status">{predictChecked && (predictOk ? text.predictOk : fillIn(text.predictWrong, { count: predictCount }))}</div>
            {predictTried ? <CodeLab id="p1-predict" label="Programm zum Vorhersagen" sprites={predictSprites} start={predictProgram} toolbox={[]} readOnly />
              : <ol className="code-listing" aria-label="Programm von Bit"><li className="is-hat">Wenn ⚑ angeklickt wird</li>{(lesson.predict.program as Stmt[]).map((stmt, index) => <li key={index} className={['changeSize', 'say', 'sayFor', 'switchCostume'].includes(stmt.op) ? 'is-looks' : undefined}>{describe(stmt)}</li>)}</ol>}
            {!predictTried && <p className="code-note">Nach deiner ersten Prüfung kannst du das Programm auf der Bühne ausprobieren.</p>}
            <HintLadder id="vorhersage" steps={hints.vorhersage[language]} attempt={JSON.stringify(prediction)} offer={proactive && predictChecked && !predictOk} />
          </> },
          { id: 'ziel', title: 'Bit zum Tor', done: Boolean(goalResult?.hit), content: <>
            <Callout kind="task" title="Aufgabe · Bit zum Tor"><p>{text.goalTask}</p></Callout>
            <CodeLab id="p1-goal" label="Bit zum Tor" sprites={goalSprites} start={goalStart} toolbox={lesson.toolboxes.goal}
              markers={[lesson.goal.target]} onResult={onGoal} />
            <div className="course-feedback" role="status">{goalResult && (goalResult.hit ? text.goalOk : fillIn(text.goalWrong, goalResult))}</div>
            <HintLadder id="ziel" steps={hints.ziel[language]} attempt={goalResult ? goalResult.x + ',' + goalResult.y : undefined} offer={proactive && Boolean(goalResult) && !goalResult?.hit} />
          </> },
          { id: 'zwei', title: 'Kiki antippen', done: Boolean(twoResult?.length), content: <>
            <Callout kind="task" title="Aufgabe · Zwei Objekte"><p>{text.twoTask}</p></Callout>
            <CodeLab id="p1-two" label="Bit und Kiki" sprites={twoSprites} start={twoStart} toolbox={lesson.toolboxes.two} onResult={onTwo} />
            <div className="course-feedback" role="status">{twoResult && (twoResult.length
              ? fillIn(text.twoOk, { changed: twoResult.map(key => attributeLabels[key]).join(', ') }) : text.twoWrong)}</div>
            <HintLadder id="zwei" steps={hints.zwei[language]} attempt={twoResult?.join(',')} offer={proactive && Boolean(twoResult) && !twoResult?.length} />
          </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: Boolean(bonusResult), content: <>
            <BonusTask bonus={lesson.bonus[0]} language={language} done={Boolean(bonusResult)}>
              <CodeLab id="p1-bonus" label="Bit läuft ein Quadrat" sprites={bonusSprites} start={goalStart} toolbox={lesson.toolboxes.goal} onResult={onBonus} />
              <p className="information-feedback" role="status">{bonusResult === undefined ? '' : bonusResult ? text.bonusOk : text.bonusWrong}</p>
            </BonusTask>
          </> },
        ]} />
      </CourseSection>
      <CourseSection {...section('apply')}>
        <Callout kind="task" title="Aufgabe · Fehler finden"><p>{text.debugTask}</p></Callout>
        <CodeLab id="p1-debug" label={text.apply} sprites={debugSprites} start={debugStart} toolbox={lesson.toolboxes.debug}
          markers={[{ ...lesson.debug.nest, kind: 'nest' }]} onResult={onDebug} />
        <div className="course-feedback" role="status">{debugResult && (debugResult.hit ? text.debugOk : fillIn(text.debugWrong, debugResult))}</div>
        <HintLadder id="fehler" steps={hints.fehler[language]} attempt={debugResult ? debugResult.x + ',' + debugResult.y : undefined} offer={proactive && Boolean(debugResult) && !debugResult?.hit} />
      </CourseSection>
      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Eigene Mini-Show"><p>{text.product}</p></Callout>
        <CodeLab id="p1-show" label="Deine Mini-Show" sprites={twoSprites} start={showStart} toolbox={lesson.toolboxes.show} onResult={onShow} slowByDefault={false} />
        <h4>{text.protocol}</h4>
        {show ? <div className="table-scroll"><table className="state-table">
          <thead><tr><th scope="col">Attribut</th>{Object.keys(show.before).flatMap(name => [<th scope="col" key={name + 'v'}>{name} vorher</th>, <th scope="col" key={name + 'n'}>{name} nachher</th>])}</tr></thead>
          <tbody>{attributes.map(key => <tr key={key}><th scope="row">{attributeLabels[key]}</th>
            {Object.keys(show.before).flatMap(name => {
              const changed = show.before[name][key] !== show.after[name][key];
              return [<td key={name + 'v'}>{formatAttribute(key, show.before[name][key])}</td>,
                <td key={name + 'n'} className={changed ? 'is-changed' : undefined}>{formatAttribute(key, show.after[name][key])}</td>];
            })}</tr>)}</tbody>
        </table></div> : <p className="code-note">{text.protocolEmpty}</p>}
        <label>{text.explainLabel}
          <textarea rows={3} maxLength={500} value={explanation} placeholder={text.explainPlaceholder} onChange={event => setExplanation(event.target.value)} />
        </label>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={show ? JSON.stringify(showChecks) : undefined} offer={proactive && Boolean(show) && !showChecks.every(Boolean)} />
        <fieldset><legend>Prüfe deine Show</legend>
          {text.criteria.map((criterion, index) => index < productAuto.length
            ? <p key={criterion} className={'auto-criterion' + (productAuto[index] ? ' is-ok' : '')}>{productAuto[index] ? '✓' : '○'} {criterion}</p>
            : <label className="trip-option" key={criterion}>
              <input type="checkbox" checked={ownCheck} disabled={!productAuto.every(Boolean)} onChange={event => setOwnCheck(event.target.checked)} />{criterion}
            </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options2.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="p1-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />{option}
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer ? text.quizOk : text.quizWrong)}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
