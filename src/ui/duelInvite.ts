import { encodeDuel } from '../core/duel';
import type { Duel } from '../core/types';
import { CHALLENGE_CONFIG, CLOUD_CONFIG, SHARE_LINK, STAGE_MAP, t } from '../data';
import { sendText } from './sendText';
import { useGameStore } from './store/useGameStore';

const LINK_KEY = 'thi';
const ARMY_KEY = 'doi';
const MAP_KEY = 'man';
const PACK_KEY = 'san';
const BOSS_KEY = 'trum';

async function send(text: string): Promise<void> {
  const result = await sendText(text);
  if (result !== 'sent') useGameStore.getState().pushToast(t(`duel.${result}`), result === 'copied' ? 'info' : 'warning');
}

/** Sends a squad for friends to fight. */
export function inviteToMatch(code: string): Promise<void> {
  return send(t('army.invite', { code, link: `https://${SHARE_LINK}/#${ARMY_KEY}=${code}` }));
}

/** Tells friends how the puzzle of the day went, without giving it away. */
export function sharePuzzle(dayKey: string, marks: readonly boolean[]): Promise<void> {
  const [, month, day] = dayKey.split('-');
  return send(t('puzzle.share', { day: `${Number(day)}/${Number(month)}`, marks: marks.map((won) => (won ? '🟩' : '🟥')).join(''), link: `https://${SHARE_LINK}/` }));
}

/** Sends a map for friends to play. */
export function inviteToMap(code: string): Promise<void> {
  return send(t('workshop.invite', { code, link: `https://${SHARE_LINK}/#${MAP_KEY}=${code}` }));
}

/** Sends a boss the player built and beat. */
export function inviteToBoss(code: string, sec: number): Promise<void> {
  return send(t('forge.invite', { sec, code, link: `https://${SHARE_LINK}/#${BOSS_KEY}=${code}` }));
}

/** Asks friends into the group that hunts together. */
export function inviteToPack(code: string): Promise<void> {
  return send(t('pack.inviteText', { code, link: `https://${SHARE_LINK}/#${PACK_KEY}=${code}` }));
}

/** Sends a duel to friends; its target is the score they have to beat. */
export async function inviteToDuel(duel: Duel): Promise<void> {
  const code = encodeDuel(duel, CHALLENGE_CONFIG);
  const text = t(duel.target > 0 ? 'duel.invite.score' : 'duel.invite', {
    rule: t(`challenge.rule.${duel.ruleId}.name`),
    stage: t(STAGE_MAP[duel.stageId]!.nameKey),
    score: duel.target,
    code,
    link: `https://${SHARE_LINK}/#${LINK_KEY}=${code}`,
  });
  await send(text);
}

/** Opens the invitation a link was followed for. */
export function openDuelLink(): void {
  const link = new URLSearchParams(window.location.hash.slice(1));
  const code = link.get(LINK_KEY);
  const army = link.get(ARMY_KEY);
  const map = link.get(MAP_KEY);
  const boss = link.get(BOSS_KEY);
  const pack = CLOUD_CONFIG.packs ? link.get(PACK_KEY) : null;
  if (!code && !army && !map && !boss && !pack) return;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  if (code) useGameStore.getState().offerDuel(code);
  else if (army) useGameStore.getState().offerArmy(army);
  else if (map) useGameStore.getState().offerMap(map);
  else if (boss) useGameStore.getState().offerBoss(boss);
  else useGameStore.getState().offerPack(pack!);
}
