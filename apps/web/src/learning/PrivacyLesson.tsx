import { useMemo, useState } from 'react';
import { Course, CourseSection, LearningProfile, levels, useReportProgress } from './Course.tsx';
import type { Language, Level } from './Course.tsx';
import type { Unit } from './progress.ts';
import { Callout } from '../design/Callout.tsx';
import { Icon } from '../design/Icon.tsx';
import { HintLadder } from './HintLadder.tsx';
import { TaskSteps } from './TaskSteps.tsx';
import { BonusTask } from './BonusTask.tsx';
import lesson from '../../../../content/r8/datenschutz.json' with { type: 'json' };

export const privacyUnit: Unit = { id: lesson.id, title: lesson.title, icon: 'key', badge: lesson.badge, milestones: lesson.milestones as Unit['milestones'], bonus: lesson.bonus as Unit['bonus'] };

type Consent = Record<string, boolean>;
type Flow = { server: string[]; recipients: { id: string; name: string; data: string[]; active: boolean }[]; ads: boolean; mails: boolean };

/** Datenfluss aus Formular und Cookie-Auswahl: wer erhält welche Daten. */
export function dataFlow(filled: Record<string, boolean>, consent: Consent): Flow {
  const server = lesson.fields.filter(field => filled[field.id]).map(field => field.label);
  const activeBy = Object.fromEntries(lesson.cookies.filter(cookie => cookie.recipient).map(cookie => [cookie.recipient!, !!consent[cookie.id]]));
  const recipients = lesson.recipients.map(recipient => ({
    id: recipient.id, name: recipient.name, active: !!activeBy[recipient.id],
    data: [...recipient.data, ...('withBirthday' in recipient && filled.birthday ? [recipient.withBirthday as string] : [])],
  }));
  return { server, recipients, ads: !!consent.marketing, mails: !!consent.partner };
}
export const onlyRequired = (filled: Record<string, boolean>) => lesson.fields.every(field => !!filled[field.id] === field.required);

export function PrivacyLesson({ classLabel, onProgress, language = 'de', level = 'standard' }: {
  classLabel?: string; onProgress?: (done: string[]) => void; language?: Language; level?: Level;
}) {
  const text = lesson.language[language];
  const hints = lesson.hints as Record<string, Record<Language, string[]>>;
  const categories = lesson.categories as Record<string, string>;
  const verdicts = lesson.verdicts as Record<string, string>;
  const proactive = level !== 'profi';
  const [guess, setGuess] = useState<Record<string, boolean>>({});
  const [filled, setFilled] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [consent, setConsent] = useState<Consent>({});
  const [saved, setSaved] = useState(false);
  const [placements, setPlacements] = useState<Record<number, string>>({});
  const [policyChecked, setPolicyChecked] = useState(false);
  const [verdictOf, setVerdictOf] = useState<Record<number, string>>({});
  const [addressChecked, setAddressChecked] = useState(false);
  const [draft, setDraft] = useState('');
  const [criteria, setCriteria] = useState<Record<number, boolean>>({});
  const [answer, setAnswer] = useState<number>();
  const [answerChecked, setAnswerChecked] = useState(false);
  const [bonusChoice, setBonusChoice] = useState<number>();
  const [bonusChecked, setBonusChecked] = useState(false);

  const flow = dataFlow(filled, consent);
  const policyCorrect = lesson.policy.filter((part, index) => placements[index] === part.category).length;
  const addressCorrect = lesson.addresses.filter((address, index) => verdictOf[index] === address.verdict).length;
  const consentGood = saved && !consent.marketing && !consent.partner;
  const reached = [
    Object.values(guess).some(Boolean) && 'vermutung',
    submitted && onlyRequired(filled) && 'sparsam',
    consentGood && 'cookies',
    policyChecked && policyCorrect === lesson.policy.length && 'erklaerung',
    addressChecked && addressCorrect === lesson.addresses.length && 'adresse',
    draft.trim() && text.criteria.every((_, index) => criteria[index]) && 'produkt',
    answerChecked && answer === lesson.correctAnswer && 'quiz',
    bonusChecked && bonusChoice === lesson.bonusAnswer && 'standort',
  ].filter(Boolean).join('|');
  const done = useMemo(() => new Set(reached ? reached.split('|') : []), [reached]);
  useReportProgress(done, onProgress);

  function submit() {
    const missing = lesson.fields.filter(field => field.required && !filled[field.id]);
    if (missing.length) { setFormMessage('Pflichtfeld fehlt: ' + missing.map(field => field.label).join(', ') + '.'); return; }
    setSubmitted(true);
    const extra = lesson.fields.filter(field => !field.required && filled[field.id]);
    const guessed = lesson.fields.filter(field => guess[field.id]).map(field => field.label);
    setFormMessage('Angemeldet. ' + (extra.length ? 'Zusätzlich angegeben: ' + extra.map(field => field.label).join(', ') + '.' : 'Nur Pflichtangaben gemacht.')
      + (guessed.length ? ' Deine Vermutung war: ' + guessed.join(', ') + '.' : ''));
  }
  function decide(next: Consent) { setConsent(next); setSaved(true); }
  const allOn = Object.fromEntries(lesson.cookies.filter(cookie => !cookie.required).map(cookie => [cookie.id, true]));

  return <Course unit={privacyUnit} subject="Digitaler Informationsaustausch" intro={text.intro}
    duration={lesson.duration} classLabel={classLabel} language={language} done={done}
    settings={<LearningProfile language={language} level={level} />}>
    {section => <>
      <CourseSection {...section('discover')}>
        <Callout kind="goal"><p>{text.goal}</p></Callout>
        <p>{text.discover}</p>
        <fieldset><legend>{text.estimate}</legend>
          {lesson.fields.map(field => <label className="trip-option" key={field.id}>
            <input type="checkbox" checked={!!guess[field.id]} onChange={event => setGuess({ ...guess, [field.id]: event.target.checked })} />{field.label}
          </label>)}
        </fieldset>
      </CourseSection>
      <CourseSection {...section('understand')}>
        <ul className="information-model">{text.understand.map(item => <li key={item}>{item}</li>)}</ul>
      </CourseSection>
      <CourseSection {...section('practice')}>
        <Callout kind="level" title={'Dein Niveau · ' + levels[level]}><p>{text.levels[level]}</p></Callout>
        <TaskSteps label="Aufgaben in Ausprobieren und üben" steps={[
          { id: 'anmelden', title: 'Sparsam anmelden', done: done.has('sparsam'), content: <>
<Callout kind="task" title="Aufgabe · Anmelden"><p>{text.formTask}</p></Callout>
        <div className="portal">
          <div className="portal-bar"><Icon name="key" size={24} /><strong>Turnierplaner</strong><span>Anmeldung zum Online-Turnier</span></div>
          <div className="privacy-form">{lesson.fields.map(field => <label key={field.id} className="privacy-field">
            <span className="privacy-label">{field.label}{field.required ? ' (Pflicht)' : ' (freiwillig)'}</span>
            <span className="privacy-value">{filled[field.id] ? field.value : '—'}</span>
            <span className="trip-option"><input type="checkbox" checked={!!filled[field.id]} disabled={submitted}
              onChange={event => setFilled({ ...filled, [field.id]: event.target.checked })} />Noas Angabe eintragen</span>
          </label>)}</div>
          <div className="trip-actions">
            <button type="button" className="primary" disabled={submitted} onClick={submit}>Anmelden</button>
            {submitted && <button type="button" onClick={() => { setSubmitted(false); setSaved(false); setFormMessage(''); }}>Anmeldung zurücksetzen</button>}
          </div>
          <p role="status" className="portal-count">{formMessage}</p>
        </div>
        <HintLadder id="sparsam" steps={hints.sparsam[language]} attempt={JSON.stringify(filled)} offer={proactive && submitted && !onlyRequired(filled)} />

          </> },
          { id: 'cookies', title: 'Cookies einstellen', done: done.has('cookies'), content: <>
        {submitted && <>
          <Callout kind="task" title="Aufgabe · Cookies"><p>{text.cookieTask}</p></Callout>
          <div className="cookie-banner" role="group" aria-label="Cookie-Einstellungen">
            <strong>Diese Seite verwendet Cookies</strong>
            {lesson.cookies.map(cookie => <label key={cookie.id} className="cookie-option">
              <input type="checkbox" checked={cookie.required || !!consent[cookie.id]} disabled={cookie.required}
                onChange={event => { setConsent({ ...consent, [cookie.id]: event.target.checked }); setSaved(false); }} />
              <span><strong>{cookie.label}</strong>{cookie.required && ' (immer aktiv)'}<br />{cookie[language]}</span>
            </label>)}
            <div className="trip-actions">
              <button type="button" onClick={() => decide(allOn)}>Alle akzeptieren</button>
              <button type="button" onClick={() => decide({ ...consent })}>Auswahl speichern</button>
              <button type="button" onClick={() => decide({})}>Nur notwendige</button>
            </div>
            <p className="course-note">{saved ? 'Auswahl gespeichert.' : 'Noch nicht gespeichert.'} Datenschutz · Impressum</p>
          </div>
          <div className="data-flow" aria-label="Datenfluss">
            <div className="flow-node"><Icon name="key" size={24} /><strong>{text.flow.device}</strong></div>
            <div className="flow-arrow">↓ <span>{text.flow.lock}</span></div>
            <div className="flow-node is-server"><strong>{text.flow.server}</strong>
              <span className="flow-data">{flow.server.map(item => <span key={item} className="chip">{item}</span>)}</span></div>
            <div className="flow-arrow">↓</div>
            <div className="flow-recipients">{flow.recipients.map(recipient => <div key={recipient.id} className={'flow-node' + (recipient.active ? ' is-active' : ' is-off')}>
              <strong>{recipient.name}</strong>
              {recipient.active
                ? <span className="flow-data">{recipient.data.map(item => <span key={item} className="chip">{item}</span>)}</span>
                : <span className="flow-off">{text.flow.off}</span>}
            </div>)}</div>
            <div className="flow-consequences"><strong>{text.flow.consequences}</strong>
              {flow.ads || flow.mails ? <ul>{flow.ads && <li>{text.flow.ads}</li>}{flow.mails && <li>{text.flow.mails}</li>}</ul> : <p>{text.flow.none}</p>}
            </div>
          </div>
          <HintLadder id="cookies" steps={hints.cookies[language]} attempt={JSON.stringify(consent)} offer={proactive && saved && !consentGood} />
        </>}

                {!submitted && <p className="course-note">Melde Noa zuerst in der Aufgabe „Sparsam anmelden“ an. Danach erscheint hier der Cookie-Hinweis.</p>}
          </> },
          { id: 'erklaerung', title: 'Datenschutzerklärung markieren', done: done.has('erklaerung'), content: <>
<Callout kind="task" title="Aufgabe · Datenschutzerklärung"><p>{text.policyTask}</p></Callout>
        <div className="information-mapping">{lesson.policy.map((part, index) => <label key={index}>
          <span>{part[language]}</span>
          <select value={placements[index] ?? ''} onChange={event => { setPlacements({ ...placements, [index]: event.target.value }); setPolicyChecked(false); }}>
            <option value="">Bitte auswählen</option>
            {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          {policyChecked && <span className="information-feedback">{placements[index] === part.category ? 'Richtig zugeordnet.' : 'Prüfe das Signalwort im Abschnitt.'}</span>}
        </label>)}</div>
        <button type="button" className="primary" disabled={lesson.policy.some((_, index) => !placements[index])} onClick={() => setPolicyChecked(true)}>Zuordnung prüfen</button>
        <div className="course-feedback" role="status">{policyChecked && policyCorrect + ' von ' + lesson.policy.length + ' Abschnitten sind richtig zugeordnet.'}</div>
        <HintLadder id="erklaerung" steps={hints.erklaerung[language]} attempt={JSON.stringify(placements)}
          offer={proactive && policyChecked && policyCorrect < lesson.policy.length} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('apply')}>
        <TaskSteps label="Aufgaben in Anwenden" steps={[
          { id: 'adresse', title: 'Adresszeilen prüfen', done: done.has('adresse'), content: <>
<Callout kind="task" title="Aufgabe · Adresszeilen prüfen"><p>{text.addressTask}</p></Callout>
        <div className="address-list">{lesson.addresses.map((address, index) => <div key={address.url} className="address-item">
          <div className="address-bar">
            {address.secure ? <span className="address-lock" title="verschlüsselt"><Icon name="lock" size={24} /></span>
              : <span className="address-warning">Nicht sicher</span>}
            <code>{address.url}</code>
          </div>
          <label>Deine Entscheidung<select value={verdictOf[index] ?? ''} onChange={event => { setVerdictOf({ ...verdictOf, [index]: event.target.value }); setAddressChecked(false); }}>
            <option value="">Bitte auswählen</option>
            {Object.entries(verdicts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          {addressChecked && <span className="information-feedback">{verdictOf[index] === address.verdict ? 'Richtig.' : 'Prüfe Anfang, Symbol und Namen der Adresse.'}</span>}
        </div>)}</div>
        <button type="button" className="primary" disabled={lesson.addresses.some((_, index) => !verdictOf[index])} onClick={() => setAddressChecked(true)}>Entscheidungen prüfen</button>
        <div className="course-feedback" role="status">{addressChecked && (addressCorrect === lesson.addresses.length
          ? 'Richtig. Nur bei verschlüsselter Übertragung und genau richtigem Namen gibt Noa das Passwort ein.'
          : addressCorrect + ' von ' + lesson.addresses.length + ' Entscheidungen stimmen.')}</div>
        <HintLadder id="adresse" steps={hints.adresse[language]} attempt={JSON.stringify(verdictOf)}
          offer={proactive && addressChecked && addressCorrect < lesson.addresses.length} />
                  </> },
          { id: 'bonus', title: 'Zusatzaufgabe', bonus: true, done: bonusChecked && bonusChoice === lesson.bonusAnswer, content: <>
<BonusTask bonus={lesson.bonus[0]} language={language} done={bonusChecked && bonusChoice === lesson.bonusAnswer}>
          <ul className="information-model">{lesson.bonusPolicy[language].map(sentence => <li key={sentence}>{sentence}</li>)}</ul>
          <fieldset><legend>Wer erhält Noas Standort?</legend>
            {lesson.bonusOptions.map((option, index) => <label className="trip-option" key={option}>
              <input type="radio" name="privacy-bonus" checked={bonusChoice === index} onChange={() => { setBonusChoice(index); setBonusChecked(false); }} />{option}
            </label>)}
          </fieldset>
          <button type="button" disabled={bonusChoice === undefined} onClick={() => setBonusChecked(true)}>Prüfen</button>
          {bonusChecked && bonusChoice !== lesson.bonusAnswer && <p className="information-feedback" role="status">Noch nicht. Suche den Satz, in dem das Wort Standort vorkommt, und lies, an wen er geht.</p>}
        </BonusTask>
                  </> },
          { id: 'transfer', title: 'Aussage beurteilen', content: <>
<Callout kind="task" title="Aufgabe · Aussage beurteilen"><p>{text.apply}</p></Callout>
        <HintLadder id="transfer" steps={hints.transfer[language]} />
          </> },
        ]} />
      </CourseSection>

      <CourseSection {...section('check')}>
        <Callout kind="product" title="Lernprodukt · Infoblatt"><p>{text.product}</p></Callout>
        <label>Dein Infoblatt
          <textarea rows={7} maxLength={2000} value={draft} onChange={event => { setDraft(event.target.value); setCriteria({}); }} />
        </label>
        <p>Der Entwurf bleibt in dieser Ansicht. Übertrage ihn bei Bedarf in dein Heft.</p>
        <HintLadder id="produkt" steps={hints.produkt[language]} attempt={draft} />
        <fieldset><legend>Prüfe dein Infoblatt</legend>
          {text.criteria.map((criterion, index) => <label className="trip-option" key={criterion}>
            <input type="checkbox" checked={!!criteria[index]} disabled={!draft.trim()}
              onChange={event => setCriteria({ ...criteria, [index]: event.target.checked })} />{criterion}
          </label>)}
        </fieldset>
        <Callout kind="test" title="Test · Wissenscheck"><fieldset><legend>{text.check}</legend>
          {text.options.map((option, index) => <label className="trip-option" key={option}>
            <input type="radio" name="privacy-check" checked={answer === index} onChange={() => { setAnswer(index); setAnswerChecked(false); }} />{option}
          </label>)}
        </fieldset></Callout>
        <button type="button" disabled={answer === undefined} onClick={() => setAnswerChecked(true)}>Antwort prüfen</button>
        <div className="course-feedback" role="status">{answerChecked && (answer === lesson.correctAnswer
          ? 'Richtig. Das Schloss steht für verschlüsselte Übertragung. Ob die Seite echt ist, zeigt erst der genaue Name.'
          : 'Denke an die dritte Adresse: Sie hatte ein Schloss und war trotzdem die falsche Seite.')}</div>
      </CourseSection>
      <CourseSection {...section('summary')}><p>{text.summary}</p></CourseSection>
    </>}
  </Course>;
}
