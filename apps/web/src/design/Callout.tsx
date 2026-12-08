import type { ReactNode } from 'react';
import { Icon } from './Icon.tsx';
import type { IconName } from './Icon.tsx';

/** Wiederkehrende Bausteine innerhalb eines Lernabschnitts. Gleiche Art, gleiches Symbol, gleiche Farbe. */
export const calloutKinds = {
  goal: { icon: 'goal', label: 'Ziel' },
  task: { icon: 'task', label: 'Aufgabe' },
  level: { icon: 'level', label: 'Dein Niveau' },
  product: { icon: 'product', label: 'Lernprodukt' },
  test: { icon: 'test', label: 'Test' },
  info: { icon: 'info', label: 'Hinweis' },
  hint: { icon: 'hint', label: 'Tipp' },
  bonus: { icon: 'badge', label: 'Zusatzaufgabe' },
} satisfies Record<string, { icon: IconName; label: string }>;

export type CalloutKind = keyof typeof calloutKinds;

export function Callout({ kind, title, children }: { kind: CalloutKind; title?: string; children: ReactNode }) {
  const { icon, label } = calloutKinds[kind];
  return <div className={'callout callout--' + kind}>
    <p className="callout-label"><Icon name={icon} size={20} />{title ?? label}</p>
    <div className="callout-body">{children}</div>
  </div>;
}

export function ExampleToggle({ summary, children }: { summary: string; children: ReactNode }) {
  return <details className="course-glossary">
    <summary><Icon name="example" size={20} />{summary}</summary>
    {children}
  </details>;
}
