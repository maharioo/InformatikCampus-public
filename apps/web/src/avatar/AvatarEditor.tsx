import { useEffect, useRef, useState } from 'react';
import { Icon } from '../design/Icon.tsx';
import { Avatar } from './Avatar.tsx';
import { avatarParts, faceParts, isUnlocked, unlockHint } from './avatar.ts';
import type { AvatarConfig, PartId, UnlockState } from './avatar.ts';

const colorParts: PartId[] = ['skin', 'hairColor', 'shirt', 'background'];

export function AvatarEditor({ open, value, unlocks, badgeNames, bonusNames = {}, onSave, onClose }: {
  open: boolean; value: AvatarConfig; unlocks: UnlockState; badgeNames: Record<string, string>; bonusNames?: Record<string, string>;
  onSave: (config: AvatarConfig) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const [tab, setTab] = useState<PartId>('skin');
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { setDraft(value); element.showModal(); }
    if (!open && element.open) element.close();
  }, [open, value]);
  const part = avatarParts.find(item => item.id === tab)!;
  const lockedCount = avatarParts.flatMap(item => item.options).filter(option => !isUnlocked(option, unlocks)).length;

  return <dialog ref={dialog} className="avatar-editor" aria-labelledby="avatar-editor-title" onClose={onClose}>
    <form method="dialog" className="avatar-editor-inner" onSubmit={() => onSave(draft)}>
      <div className="avatar-editor-head">
        <h2 id="avatar-editor-title">Avatar gestalten</h2>
        <button type="button" className="course-toggle" onClick={onClose}>Abbrechen</button>
      </div>
      <div className="avatar-editor-body">
        <div className="avatar-stage">
          <Avatar config={draft} size={160} label="Vorschau deines Avatars" />
          <p className="course-note">{lockedCount
            ? <><Icon name="lock" size={16} /> {lockedCount} Extras warten auf neue Stufen, Abzeichen und Zusatzaufgaben.</>
            : <><Icon name="badge" size={16} /> Alles freigeschaltet.</>}</p>
        </div>
        <div className="avatar-controls">
          <div className="avatar-tabs" role="tablist" aria-label="Bausteine">
            {avatarParts.map(item => <button key={item.id} type="button" role="tab" id={'avatar-tab-' + item.id}
              aria-selected={tab === item.id} aria-controls="avatar-panel" onClick={() => setTab(item.id)}>{item.label}</button>)}
          </div>
          <fieldset id="avatar-panel" role="tabpanel" aria-labelledby={'avatar-tab-' + tab} className="avatar-options">
            <legend className="visually-hidden">{part.label}</legend>
            {part.options.map(option => {
              const unlocked = isUnlocked(option, unlocks);
              const preview = { ...draft, [part.id]: option.id };
              return <label key={option.id} className={'avatar-option' + (unlocked ? '' : ' is-locked')}>
                <input type="radio" name={'avatar-' + part.id} className="visually-hidden" value={option.id}
                  checked={draft[part.id] === option.id} disabled={!unlocked}
                  onChange={() => setDraft(preview)} />
                {colorParts.includes(part.id)
                  ? <span className="avatar-swatch" style={{ background: option.color }} aria-hidden="true" />
                  : <Avatar config={preview} size={64} view={faceParts.includes(part.id) ? 'face' : 'full'} />}
                <span className="avatar-option-label">{option.label}</span>
                {!unlocked && <span className="avatar-option-lock"><Icon name="lock" size={14} />{unlockHint(option.unlock, badgeNames, bonusNames)}</span>}
              </label>;
            })}
          </fieldset>
          {part.identity && <p className="course-note">Diese Auswahl steht dir immer vollständig zur Verfügung.</p>}
        </div>
      </div>
      <div className="avatar-editor-actions">
        <button type="button" onClick={() => setDraft(value)}>Zurücksetzen</button>
        <button type="submit" className="primary">Avatar übernehmen</button>
      </div>
    </form>
  </dialog>;
}
