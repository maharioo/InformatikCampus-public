/**
 * Avatarbaukasten. Gespeichert wird nur die Auswahl je Baustein (IDs), kein Bild und keine Personendaten.
 * Regel: Merkmale der Identität (Hautton, Frisur, Kopftuch, natürliche Haarfarben, Gesicht) sind nie gesperrt.
 * Freischaltbar sind nur Extras: Muster, Fantasiefarben, Accessoires, Kopfbedeckungen und Rahmen
 * (über Stufe, Abzeichen oder eine Zusatzaufgabe „Einheit:Aufgabe“).
 */
export type Unlock = { level?: number; badge?: string; bonus?: string };
export type AvatarOption = { id: string; label: string; color?: string; unlock?: Unlock };
export type AvatarPart = { id: PartId; label: string; identity: boolean; options: AvatarOption[] };
export type PartId = 'skin' | 'hair' | 'hairColor' | 'eyes' | 'eyeColor' | 'brows' | 'mouth' | 'details'
  | 'shirt' | 'background' | 'pattern' | 'accessory' | 'hat' | 'frame';
export type AvatarConfig = Record<PartId, string>;
export type UnlockState = { level: number; badges: ReadonlySet<string>; bonuses?: ReadonlySet<string> };
/** Bausteine, deren Vorschau einen vergrößerten Gesichtsausschnitt zeigt. */
export const faceParts: PartId[] = ['eyes', 'eyeColor', 'brows', 'mouth', 'details'];

export const avatarParts: AvatarPart[] = [
  { id: 'skin', label: 'Hautton', identity: true, options: [
    { id: 'hell', label: 'Hell', color: '#f6d7c3' },
    { id: 'rosig', label: 'Rosig', color: '#eebd9d' },
    { id: 'oliv', label: 'Oliv', color: '#d39b74' },
    { id: 'braun', label: 'Braun', color: '#a86b48' },
    { id: 'dunkel', label: 'Dunkel', color: '#7b4a2e' },
    { id: 'tief', label: 'Tiefdunkel', color: '#4f2f1f' },
  ] },
  { id: 'hair', label: 'Frisur', identity: true, options: [
    { id: 'kurz', label: 'Kurz' },
    { id: 'locken', label: 'Locken' },
    { id: 'lang', label: 'Lang' },
    { id: 'dutt', label: 'Dutt' },
    { id: 'zoepfe', label: 'Zöpfe' },
    { id: 'kopftuch', label: 'Kopftuch' },
    { id: 'rasiert', label: 'Sehr kurz' },
    { id: 'iro', label: 'Irokese', unlock: { level: 3 } },
  ] },
  { id: 'hairColor', label: 'Haar- und Tuchfarbe', identity: false, options: [
    { id: 'schwarz', label: 'Schwarz', color: '#2b1d16' },
    { id: 'dunkelbraun', label: 'Dunkelbraun', color: '#5a3825' },
    { id: 'braun', label: 'Hellbraun', color: '#a5682f' },
    { id: 'blond', label: 'Blond', color: '#d9a441' },
    { id: 'rot', label: 'Rot', color: '#b0392f' },
    { id: 'grau', label: 'Grau', color: '#b9b4ab' },
    { id: 'blau', label: 'Blau', color: '#3b6fd8', unlock: { level: 2 } },
    { id: 'pink', label: 'Pink', color: '#d64c9a', unlock: { level: 2 } },
    { id: 'gruen', label: 'Grün', color: '#2e9e78', unlock: { level: 3 } },
  ] },
  { id: 'eyes', label: 'Augen', identity: true, options: [
    { id: 'rund', label: 'Rund' },
    { id: 'gross', label: 'Groß' },
    { id: 'mandel', label: 'Mandelform' },
    { id: 'froh', label: 'Fröhlich' },
    { id: 'zwinkern', label: 'Zwinkern' },
    { id: 'wimpern', label: 'Mit Wimpern' },
  ] },
  { id: 'eyeColor', label: 'Augenfarbe', identity: true, options: [
    { id: 'braun', label: 'Braun', color: '#7a4a24' },
    { id: 'dunkel', label: 'Dunkelbraun', color: '#3b2416' },
    { id: 'blau', label: 'Blau', color: '#3d7bd9' },
    { id: 'gruen', label: 'Grün', color: '#3f9b55' },
    { id: 'grau', label: 'Grau', color: '#7d8798' },
    { id: 'bernstein', label: 'Bernstein', color: '#c48a1c' },
  ] },
  { id: 'brows', label: 'Augenbrauen', identity: true, options: [
    { id: 'gerade', label: 'Gerade' },
    { id: 'hoch', label: 'Hochgezogen' },
    { id: 'entschlossen', label: 'Entschlossen' },
    { id: 'buschig', label: 'Buschig' },
    { id: 'frech', label: 'Frech' },
    { id: 'keine', label: 'Kaum sichtbar' },
  ] },
  { id: 'mouth', label: 'Mund', identity: true, options: [
    { id: 'laecheln', label: 'Lächeln' },
    { id: 'grinsen', label: 'Grinsen' },
    { id: 'lachen', label: 'Lachen' },
    { id: 'zahnluecke', label: 'Zahnlücke' },
    { id: 'ruhig', label: 'Ruhig' },
    { id: 'staunen', label: 'Staunen' },
    { id: 'zunge', label: 'Zunge raus' },
    { id: 'schief', label: 'Schiefes Lächeln' },
  ] },
  { id: 'details', label: 'Gesicht', identity: true, options: [
    { id: 'keine', label: 'Ohne' },
    { id: 'sommersprossen', label: 'Sommersprossen' },
    { id: 'rouge', label: 'Wangenröte' },
    { id: 'pflaster', label: 'Pflaster' },
    { id: 'muttermal', label: 'Muttermal' },
  ] },
  { id: 'shirt', label: 'Oberteil', identity: false, options: [
    { id: 'blau', label: 'Blau', color: '#2448be' },
    { id: 'petrol', label: 'Petrol', color: '#0f7a6c' },
    { id: 'orange', label: 'Orange', color: '#d9622b' },
    { id: 'violett', label: 'Violett', color: '#6c46c9' },
    { id: 'grau', label: 'Grau', color: '#5b6577' },
    { id: 'gelb', label: 'Gelb', color: '#e3aa22' },
  ] },
  { id: 'background', label: 'Hintergrund', identity: false, options: [
    { id: 'himmel', label: 'Himmel', color: '#cfe0ff' },
    { id: 'minze', label: 'Minze', color: '#c9efe3' },
    { id: 'sand', label: 'Sand', color: '#f5e2c0' },
    { id: 'flieder', label: 'Flieder', color: '#e3d9ff' },
    { id: 'koralle', label: 'Koralle', color: '#ffd5c8' },
    { id: 'nacht', label: 'Nacht', color: '#1f2c44' },
  ] },
  { id: 'pattern', label: 'Muster', identity: false, options: [
    { id: 'ohne', label: 'Ohne' },
    { id: 'punkte', label: 'Punkte' },
    { id: 'pixel', label: 'Pixel', unlock: { level: 2 } },
    { id: 'schaltkreis', label: 'Schaltkreis', unlock: { level: 3 } },
  ] },
  { id: 'accessory', label: 'Accessoire', identity: false, options: [
    { id: 'ohne', label: 'Ohne' },
    { id: 'brille-rund', label: 'Runde Brille' },
    { id: 'brille-eckig', label: 'Eckige Brille' },
    { id: 'kopfhoerer', label: 'Kopfhörer', unlock: { level: 2 } },
  ] },
  { id: 'hat', label: 'Kopfbedeckung', identity: false, options: [
    { id: 'ohne', label: 'Ohne' },
    { id: 'muetze', label: 'Mütze' },
    { id: 'cap', label: 'Cap', unlock: { level: 3 } },
    { id: 'krone', label: 'Code-Krone', unlock: { level: 5 } },
    { id: 'kletterhelm', label: 'Kletterhelm', unlock: { bonus: 'T2-T3:absage' } },
    { id: 'detektiv', label: 'Detektivmütze', unlock: { bonus: 'D1:einzeltreffer' } },
    { id: 'bauhelm', label: 'Bauhelm', unlock: { bonus: 'D2:drinnen' } },
    { id: 'tarnkappe', label: 'Tarnkappe', unlock: { bonus: 'D3:standort' } },
    { id: 'antenne', label: 'Funkantenne', unlock: { bonus: 'D4:abschalten' } },
    { id: 'barett', label: 'Malermütze', unlock: { bonus: 'T1:bereich' } },
    { id: 'propeller', label: 'Propellermütze', unlock: { bonus: 'P1:quadrat' } },
  ] },
  { id: 'frame', label: 'Rahmen', identity: false, options: [
    { id: 'ohne', label: 'Ohne' },
    { id: 'budget', label: 'Budgetprofi', color: '#f2b233', unlock: { badge: 'T2-T3' } },
    { id: 'suche', label: 'Suchprofi', color: '#2e9e78', unlock: { badge: 'D1' } },
    { id: 'berufe', label: 'Berufsscout', color: '#d9622b', unlock: { badge: 'D2' } },
    { id: 'daten', label: 'Datenschild', color: '#2448be', unlock: { badge: 'D3' } },
    { id: 'spuren', label: 'Spurenleser', color: '#0f7a6c', unlock: { badge: 'D4' } },
    { id: 'zellen', label: 'Zellprofi', color: '#e0453a', unlock: { badge: 'T1' } },
    { id: 'buehne', label: 'Objektprofi', color: '#4c97ff', unlock: { badge: 'P1' } },
    { id: 'stufe3', label: 'Werkstatt', color: '#6c46c9', unlock: { level: 3 } },
  ] },
];

export const defaultAvatar: AvatarConfig = {
  skin: 'oliv', hair: 'kurz', hairColor: 'dunkelbraun', eyes: 'rund', eyeColor: 'braun', brows: 'gerade',
  mouth: 'laecheln', details: 'keine', shirt: 'blau', background: 'himmel', pattern: 'ohne', accessory: 'ohne',
  hat: 'ohne', frame: 'ohne',
};

export function isUnlocked(option: AvatarOption, state: UnlockState) {
  if (!option.unlock) return true;
  const levelOk = option.unlock.level === undefined || state.level >= option.unlock.level;
  const badgeOk = option.unlock.badge === undefined || state.badges.has(option.unlock.badge);
  const bonusOk = option.unlock.bonus === undefined || !!state.bonuses?.has(option.unlock.bonus);
  return levelOk && badgeOk && bonusOk;
}

export function unlockHint(unlock: Unlock | undefined, badgeNames: Record<string, string>, bonusNames: Record<string, string> = {}) {
  if (!unlock) return '';
  if (unlock.bonus) return 'Zusatzaufgabe: ' + (bonusNames[unlock.bonus] ?? unlock.bonus);
  if (unlock.badge) return 'Mit Abzeichen „' + (badgeNames[unlock.badge] ?? unlock.badge) + '“';
  return 'Ab Stufe ' + unlock.level;
}

/** Ersetzt unbekannte oder (noch) gesperrte Auswahl durch die Grundeinstellung. */
export function resolveAvatar(stored: Partial<AvatarConfig> & { face?: string }, state: UnlockState): AvatarConfig {
  const result = { ...defaultAvatar };
  // Frühere Auswahl übernehmen: Ausdruck → Mund/Augen, Cap und Krone → Kopfbedeckung.
  const config: Partial<AvatarConfig> = { ...stored };
  if (stored.face && !stored.mouth) config.mouth = stored.face === 'zwinkern' ? 'laecheln' : stored.face;
  if (stored.face === 'zwinkern' && !stored.eyes) config.eyes = 'zwinkern';
  if ((stored.accessory === 'cap' || stored.accessory === 'krone') && !stored.hat) { config.hat = stored.accessory; config.accessory = 'ohne'; }
  for (const part of avatarParts) {
    const option = part.options.find(item => item.id === config[part.id]);
    if (option && isUnlocked(option, state)) result[part.id] = option.id;
  }
  return result;
}

export function optionOf(config: AvatarConfig, part: PartId) {
  const options = avatarParts.find(item => item.id === part)!.options;
  return options.find(item => item.id === config[part]) ?? options[0];
}
