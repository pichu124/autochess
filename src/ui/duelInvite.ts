import { encodeDuel } from '../core/duel';
import type { Duel } from '../core/types';
import { CHALLENGE_CONFIG, SHARE_LINK, STAGE_MAP, t } from '../data';
import { sendText } from './sendText';
import { useGameStore } from './store/useGameStore';

const LINK_KEY = 'thi';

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
  const result = await sendText(text);
  if (result !== 'sent') useGameStore.getState().pushToast(t(`duel.${result}`), result === 'copied' ? 'info' : 'warning');
}

/** Opens the invitation a link was followed for. */
export function openDuelLink(): void {
  const code = new URLSearchParams(window.location.hash.slice(1)).get(LINK_KEY);
  if (!code) return;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  useGameStore.getState().offerDuel(code);
}
