import { useEffect, useRef, useState } from 'react';
import { Icon } from '../design/Icon.tsx';

/**
 * Gestufte Hilfe: Ziel → Prinzip → Schritt → ähnliches Beispiel mit Erklärauftrag. Nie die Lösung der Aufgabe.
 * Die nächste Stufe öffnet sich nach einem eigenen Versuch (attempt ändert sich) oder nach einer kurzen Wartezeit.
 * Tipps kosten keine XP. offer hebt die Hilfe hervor, wenn jemand erkennbar feststeckt.
 */
export const hintCooldown = 15000;

export function HintLadder({ id, steps, attempt, offer = false, label = 'Tipp' }: {
  id: string; steps: string[]; attempt?: string; offer?: boolean; label?: string;
}) {
  const [shown, setShown] = useState(0);
  const [ready, setReady] = useState(true);
  const timer = useRef<number | undefined>(undefined);
  const lastAttempt = useRef(attempt);
  useEffect(() => { setShown(0); setReady(true); }, [id]);
  useEffect(() => {
    if (attempt !== lastAttempt.current) { lastAttempt.current = attempt; setReady(true); window.clearTimeout(timer.current); }
  }, [attempt]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function next() {
    setShown(count => Math.min(steps.length, count + 1));
    setReady(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setReady(true), hintCooldown);
  }
  const more = shown < steps.length;
  return <div className={'hint-ladder' + (offer && shown === 0 ? ' is-offered' : '')}>
    {shown > 0 && <ol className="hint-steps" aria-live="polite">
      {steps.slice(0, shown).map((step, index) => <li key={index} className={index === steps.length - 1 ? 'is-example' : ''}>
        <span className="hint-level">{index === steps.length - 1 && steps.length > 3 ? 'Beispiel' : 'Tipp ' + (index + 1)}</span>{step}
      </li>)}
    </ol>}
    {more && <div className="hint-actions">
      <button type="button" className="hint-button" disabled={shown > 0 && !ready} onClick={next}>
        <Icon name="hint" size={24} />{shown === 0 ? (offer ? 'Brauchst du einen ' + label + '?' : label + ' anzeigen') : 'Nächster Tipp (' + (shown + 1) + ' von ' + steps.length + ')'}
      </button>
      {shown > 0 && !ready && <span className="hint-wait">Probiere den Tipp zuerst aus. Der nächste kommt gleich.</span>}
    </div>}
    {!more && <p className="hint-end">Mehr Tipps gibt es hier nicht. Versuche es mit dem Beispiel und frage sonst deine Lehrkraft.</p>}
  </div>;
}
