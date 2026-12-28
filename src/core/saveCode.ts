import { migrateSaveState } from './saveManager';
import type { SaveState } from './types';

const PREFIX = 'AC1';

/** FNV-1a, enough to notice a code that was cut short or mistyped. */
function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(36);
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** The whole progress as text to copy. Items are packed tightly, as they make up most of it. */
export function encodeSave(saveState: SaveState): string {
  const inventory = saveState.inventory.map(({ templateId, rarity, enhanceLevel, equippedBy }) => [
    templateId,
    rarity,
    enhanceLevel,
    equippedBy,
  ]);
  const body = toBase64Url(JSON.stringify({ ...saveState, inventory }));
  return `${PREFIX}.${body}.${checksum(body)}`;
}

/** Null when the text is not a complete code. The result counts as saved `now`, so a code earns no idle rewards. */
export function decodeSave(text: string, now: number): SaveState | null {
  const [prefix, body, sum, ...rest] = text.replace(/\s+/g, '').split('.');
  if (prefix !== PREFIX || !body || rest.length > 0 || sum !== checksum(body)) return null;
  try {
    const raw = JSON.parse(fromBase64Url(body)) as Record<string, unknown>;
    const packed = Array.isArray(raw['inventory']) ? raw['inventory'] : [];
    const inventory = packed.filter(Array.isArray).map(([templateId, rarity, enhanceLevel, equippedBy], index) => ({
      instanceId: `code_${now.toString(36)}_${index}`,
      templateId,
      rarity,
      enhanceLevel,
      equippedBy,
    }));
    return { ...migrateSaveState({ ...raw, inventory }, now), lastActiveTimestamp: now };
  } catch {
    return null;
  }
}
