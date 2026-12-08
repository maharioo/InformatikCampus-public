import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Icon } from '../design/Icon.tsx';

export type TaskStep = { id: string; title: string; done?: boolean; bonus?: boolean; content: ReactNode };

/**
 * Aufgaben eines Lernabschnitts nacheinander: Die Leiste zeigt alle Aufgaben mit Nummer und Haken,
 * sichtbar ist immer nur eine. Ausgeblendete Aufgaben bleiben erhalten (hidden), Eingaben gehen nicht verloren.
 */
export function TaskSteps({ steps, label }: { steps: TaskStep[]; label: string }) {
  const id = useId();
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState(steps[0]?.id);
  const index = Math.max(0, steps.findIndex(step => step.id === active));
  const current = steps[index];
  const next = steps[index + 1];
  const previous = steps[index - 1];
  function go(stepId: string, scroll = false) {
    setActive(stepId);
    if (scroll) requestAnimationFrame(() => nav.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }
  let number = 0;
  return <div className="task-steps">
    <nav ref={nav} aria-label={label}>
      <ol className="task-steps-list">{steps.map(step => {
        const shown = step.bonus ? null : ++number;
        return <li key={step.id}>
          <button type="button" aria-current={step.id === current.id ? 'step' : undefined} aria-controls={id + step.id}
            className={(step.done ? 'is-done' : '') + (step.bonus ? ' is-bonus' : '')} onClick={() => go(step.id)}>
            <span className="task-step-mark" aria-hidden="true">
              {step.done ? <Icon name="done" size={16} /> : step.bonus ? <Icon name="badge" size={16} /> : shown}
            </span>
            <span className="task-step-title">{step.title}</span>
            <span className="visually-hidden">{step.done ? ', erledigt' : ', offen'}</span>
          </button>
        </li>;
      })}</ol>
    </nav>
    {steps.map(step => <div key={step.id} id={id + step.id} role="group" aria-label={step.title} hidden={step.id !== current.id} className="task-step-panel">
      {step.content}
    </div>)}
    {steps.length > 1 && <div className="task-steps-footer">
      {previous ? <button type="button" onClick={() => go(previous.id, true)}>← {previous.title}</button> : <span />}
      {next && <button type="button" className="primary" onClick={() => go(next.id, true)}>Nächste Aufgabe: {next.title} →</button>}
    </div>}
  </div>;
}
