import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import './design/tokens.css';
import './style.css';
import './design/components.css';
import './design/pixel.css';
import { TripLesson, tripUnit } from './learning/TripLesson.tsx';
import { InformationLesson, informationUnit } from './learning/InformationLesson.tsx';
import { CareerLesson, careerUnit } from './learning/CareerLesson.tsx';
import { PrivacyLesson, privacyUnit } from './learning/PrivacyLesson.tsx';
import { DataLesson, dataUnit } from './learning/DataLesson.tsx';
import { SheetBasicsLesson, sheetBasicsUnit } from './learning/SheetBasicsLesson.tsx';
import { ObjectsLesson, objectsUnit } from './learning/ObjectsLesson.tsx';
import { CampusProgress, UnitCard } from './learning/Campus.tsx';
import type { AvatarConfig } from './avatar/avatar.ts';
import { languages, levels } from './learning/Course.tsx';
import type { Language, Level } from './learning/Course.tsx';

type LearningSettings = { level: Level; language: Language };
type User = { role: 'admin' | 'teacher' | 'editor' | 'student'; label: string; settings?: LearningSettings };
type RosterEntry = { code: string } & LearningSettings;
const defaultSettings: LearningSettings = { level: 'standard', language: 'de' };
type CampusClass = { id: string; name: string; year: string; code: string | null };
type Card = { code: string; pin: string };
const roles = { admin: 'Schuladministration', teacher: 'Lehrkraft', editor: 'Redaktion', student: 'Lernbereich' };

async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api/v1' + path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(response.status === 401 ? 'Anmeldung erforderlich oder fehlgeschlagen.' :
      response.status === 400 ? 'Bitte prüfe deine Eingaben.' : data.message ?? 'Die Anfrage konnte nicht abgeschlossen werden.');
  }
  return response.status === 204 ? undefined as T : response.json();
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [staff, setStaff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api('/session/' + (staff ? 'staff' : 'student'), 'POST', fields);
      onLogin(await api<User>('/me'));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="login">
    <div className="intro"><p className="eyebrow">Informatik · Mittelschule R8</p><h1>Dein Campus für Informatik</h1>
      <p>Melde dich mit den Zugangsdaten deiner Schule an.</p></div>
    <div className="panel">
      <h2>Anmelden</h2>
      <div className="switch" aria-label="Anmeldeart">
        <button type="button" aria-pressed={!staff} disabled={busy} onClick={() => { setStaff(false); setError(''); }}>Schüler</button>
        <button type="button" aria-pressed={staff} disabled={busy} onClick={() => { setStaff(true); setError(''); }}>Schulpersonal</button>
      </div>
      <form key={String(staff)} onSubmit={submit}>
        {staff ? <>
          <label>Benutzerkennung<input name="login" autoComplete="username" required maxLength={32} /></label>
          <label>Passwort<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
          <label>Authenticator-Code<input name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label>
        </> : <>
          <label>Klassencode<input name="classCode" autoCapitalize="characters" autoComplete="off" required maxLength={32} /></label>
          <label>Schülerkennung<input name="studentCode" autoCapitalize="characters" autoComplete="username" required maxLength={32} /></label>
          <label>Persönliche PIN<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{8}" required autoComplete="current-password" /></label>
        </>}
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Anmeldung läuft …' : 'Anmelden'}</button>
      </form>
    </div>
  </section>;
}

function SettingsFields({ idPrefix, value, disabled, onChange }: {
  idPrefix: string; value: LearningSettings; disabled: boolean; onChange: (settings: LearningSettings) => void;
}) {
  return <div className="settings-fields">
    <label htmlFor={idPrefix + '-sprache'}>Sprachfassung
      <select id={idPrefix + '-sprache'} value={value.language} disabled={disabled}
        onChange={event => onChange({ level: value.level, language: event.target.value as Language })}>
        {Object.entries(languages).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select>
    </label>
    <label htmlFor={idPrefix + '-niveau'}>Niveau
      <select id={idPrefix + '-niveau'} value={value.level} disabled={disabled}
        onChange={event => onChange({ language: value.language, level: event.target.value as Level })}>
        {Object.entries(levels).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
      </select>
    </label>
  </div>;
}

function ClassRoster({ item }: { item: CampusClass }) {
  const [loading, setLoading] = useState(true);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [classSettings, setClassSettings] = useState<LearningSettings>(defaultSettings);
  const [saved, setSaved] = useState('');
  const [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api<RosterEntry[]>('/classes/' + item.id + '/students')
      .then(rows => { if (active) setRoster(rows); })
      .catch(failure => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [item.id]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const newCards = await api<Card[]>('/classes/' + item.id + '/students', 'POST', {
        count: Number(new FormData(event.currentTarget).get('count')),
      });
      setCards(newCards);
      setRoster(previous => [...previous, ...newCards.map(({ code }) => ({ code, ...defaultSettings }))]);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveSettings(code: string, settings: LearningSettings) {
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const entry = await api<RosterEntry>('/classes/' + item.id + '/students/' + code + '/settings', 'PUT', settings);
      setRoster(previous => previous.map(student => student.code === code ? entry : student));
      setSaved('Lerneinstellungen für ' + code + ' gespeichert.');
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveClassSettings() {
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const { updated } = await api<{ updated: number }>('/classes/' + item.id + '/settings', 'PUT', classSettings);
      setRoster(previous => previous.map(student => ({ ...student, ...classSettings })));
      setSaved('Lerneinstellungen für ' + updated + ' Konten gespeichert.');
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function resetPin(code: string) {
    if (!window.confirm('PIN für ' + code + ' ersetzen und bestehende Sitzungen beenden?')) return;
    setBusy(true);
    setError('');
    try {
      const card = await api<Card>('/classes/' + item.id + '/students/' + code + '/pin', 'PUT');
      setCards([card]);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function exportCards() {
    const data = ['Klassencode,Schülerkennung,PIN', ...cards.map(card => [item.code, card.code, card.pin].join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', data], { type: 'text/csv;charset=utf-8' }));
    const anchor = Object.assign(document.createElement('a'), { href: url, download: 'Anmeldekarten.csv' });
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="panel" aria-label="Schülerkonten">
    <h2>{item.name}</h2><p>Klassencode <strong>{item.code}</strong></p>
    <form onSubmit={create} className="inline">
      <label>Anzahl der Konten<input type="number" name="count" min={1} max={32} defaultValue={1} required /></label>
      <button className="primary" disabled={loading || busy || cards.length > 0}>Konten anlegen</button>
    </form>
    {error && <p role="alert" className="error">{error}</p>}
    {cards.length > 0 && <section className="cards">
      <h3>Anmeldekarten</h3><p>Die PINs werden nur hier angezeigt. Lade die Karten vor dem Schließen herunter.</p>
      <ul>{cards.map(card => <li key={card.code}>{card.code} · PIN {card.pin}</li>)}</ul>
      <button onClick={exportCards}>CSV herunterladen</button>{' '}
      <button onClick={() => setCards([])}>PINs ausblenden</button>
    </section>}
    <h3>Schülerkonten und Lerneinstellungen</h3>
    <p>Sprachfassung und Niveau legst du für jedes Konto fest. Schülerinnen und Schüler sehen die Einstellung, können sie aber nicht ändern.</p>
    {roster.length > 0 && <div className="roster-bulk">
      <SettingsFields idPrefix={'klasse-' + item.id} value={classSettings} disabled={busy} onChange={setClassSettings} />
      <button type="button" disabled={busy} onClick={() => void saveClassSettings()}>Für alle Konten übernehmen</button>
    </div>}
    <p className="roster-saved" role="status">{saved}</p>
    {roster.length ? <ul className="roster">{roster.map(student => <li key={student.code}>
      <span className="roster-code">{student.code}</span>
      <SettingsFields idPrefix={'konto-' + student.code} value={student} disabled={busy}
        onChange={settings => void saveSettings(student.code, settings)} />
      <button disabled={busy || cards.length > 0} onClick={() => void resetPin(student.code)}>PIN ersetzen</button>
    </li>)}</ul> : <p>{loading ? 'Konten werden geladen …' : 'Keine Konten vorhanden.'}</p>}
  </section>;
}

function StudentCourses({ classLabel, settings = defaultSettings }: { classLabel?: string; settings?: LearningSettings }) {
  const [active, setActive] = useState<'trip' | 'information' | 'career' | 'privacy' | 'data' | 'basics' | 'objects'>('information');
  const [progress, setProgress] = useState<Record<string, string[]>>({});
  const reportTrip = useCallback((done: string[]) => setProgress(current => ({ ...current, [tripUnit.id]: done })), []);
  const reportInformation = useCallback((done: string[]) => setProgress(current => ({ ...current, [informationUnit.id]: done })), []);
  const reportCareer = useCallback((done: string[]) => setProgress(current => ({ ...current, [careerUnit.id]: done })), []);
  const reportPrivacy = useCallback((done: string[]) => setProgress(current => ({ ...current, [privacyUnit.id]: done })), []);
  const reportData = useCallback((done: string[]) => setProgress(current => ({ ...current, [dataUnit.id]: done })), []);
  const reportBasics = useCallback((done: string[]) => setProgress(current => ({ ...current, [sheetBasicsUnit.id]: done })), []);
  const reportObjects = useCallback((done: string[]) => setProgress(current => ({ ...current, [objectsUnit.id]: done })), []);
  const [avatar, setAvatar] = useState<Partial<AvatarConfig>>({});
  // Reihenfolge des Lernwegs: Informationsaustausch D1–D4, dann Tabellenkalkulation T1 und T2/T3, dann Programmieren P1.
  const units = [{ key: 'information' as const, unit: informationUnit }, { key: 'career' as const, unit: careerUnit }, { key: 'privacy' as const, unit: privacyUnit }, { key: 'data' as const, unit: dataUnit }, { key: 'basics' as const, unit: sheetBasicsUnit }, { key: 'trip' as const, unit: tripUnit }, { key: 'objects' as const, unit: objectsUnit }];
  return <>
    <CampusProgress units={units.map(item => item.unit)} progress={progress} avatar={avatar} onAvatar={setAvatar} />
    <nav className="unit-cards" aria-label="Lerneinheiten">
      {units.map(({ key, unit }) => <UnitCard key={key} unit={unit} done={progress[unit.id] ?? []}
        active={active === key} onSelect={() => setActive(key)} />)}
    </nav>
    <div hidden={active !== 'trip'}><TripLesson classLabel={classLabel} onProgress={reportTrip} {...settings} /></div>
    <div hidden={active !== 'information'}><InformationLesson classLabel={classLabel} onProgress={reportInformation} {...settings} /></div>
    <div hidden={active !== 'career'}><CareerLesson classLabel={classLabel} onProgress={reportCareer} {...settings} /></div>
    <div hidden={active !== 'privacy'}><PrivacyLesson classLabel={classLabel} onProgress={reportPrivacy} {...settings} /></div>
    <div hidden={active !== 'data'}><DataLesson classLabel={classLabel} onProgress={reportData} {...settings} /></div>
    <div hidden={active !== 'basics'}><SheetBasicsLesson classLabel={classLabel} onProgress={reportBasics} {...settings} /></div>
    <div hidden={active !== 'objects'}><ObjectsLesson classLabel={classLabel} onProgress={reportObjects} {...settings} /></div>
  </>;
}

function Dashboard({ user }: { user: User }) {
  const [classes, setClasses] = useState<CampusClass[]>([]);
  const [selected, setSelected] = useState<CampusClass>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user.role === 'editor') return;
    let active = true;
    api<CampusClass[]>('/classes').then(rows => { if (active) setClasses(rows); })
      .catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [user.role]);
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const entry = await api<CampusClass>('/classes', 'POST', Object.fromEntries(new FormData(form)));
      setClasses(previous => [...previous, entry]);
      form.reset();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (user.role === 'student') {
    const studentClass = classes[0];
    return <>
      {error && <p role="alert" className="error">{error}</p>}
      <StudentCourses classLabel={studentClass ? studentClass.name + ' · ' + studentClass.year : undefined} settings={user.settings} />
    </>;
  }
  return <>
    <p className="eyebrow">{roles[user.role]}</p>
    <h1>{user.role === 'editor' ? 'Redaktion' : 'Klassen verwalten'}</h1>
    {error && <p role="alert" className="error">{error}</p>}
    {user.role === 'editor' ? <div className="panel">Der Inhaltseditor folgt in einer späteren Phase.</div> :
      <div className="dashboard">
        <section className="panel"><h2>Klassen</h2>
          <div className="class-list">{classes.map(item =>
            <button type="button" key={item.id} aria-pressed={selected?.id === item.id} onClick={() => setSelected(item)}>
              <strong>{item.name}</strong><span>{item.year}</span>
            </button>
          )}</div>
          <h3>Klasse anlegen</h3>
          <form onSubmit={add}>
            <label>Klassenbezeichnung<input name="name" required maxLength={60} placeholder="8A" /></label>
            <label>Schuljahr<input name="year" required pattern="20[0-9]{2}/[0-9]{2}" placeholder="2026/27" /></label>
            <button className="primary" disabled={busy}>Klasse anlegen</button>
          </form>
        </section>
        {selected ? <ClassRoster key={selected.id} item={selected} /> : <section className="panel"><h2>Schülerkonten</h2><p>Wähle eine Klasse, um ihre Konten zu verwalten.</p></section>}
      </div>}
  </>;
}

function App() {
  const [user, setUser] = useState<User>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api<User>('/me').then(setUser).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return <>
    <header><span className="brand"><span className="symbol" aria-hidden="true">&lt;/&gt;</span> InformatikCampus</span>
      {user && <button onClick={async () => {
        setError('');
        try { await api('/session','DELETE'); setUser(undefined); }
        catch (failure) { setError((failure as Error).message); }
      }}>Abmelden</button>}
    </header>
    <main>
      {error && <p role="alert" className="error">{error}</p>}
      {loading ? <p role="status">Campus wird geladen …</p> : user ? <Dashboard user={user} /> : <Login onLogin={setUser} />}
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
