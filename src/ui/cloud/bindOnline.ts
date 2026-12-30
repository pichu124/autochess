import { isJointWin, recordCoopWin } from '../../core/coop';
import { getDayKey } from '../../core/quests';
import { CLOUD_CONFIG, COOP_CONFIG } from '../../data';
import { EventBus } from '../../game/EventBus';
import { isCloudReady } from './cloudStore';
import { hasCoop, useCoopStore } from './coopStore';
import { useLadderStore } from './ladderStore';
import { usePackStore } from './packStore';
import { useGameStore } from '../store/useGameStore';
import { useMapStore } from './mapStore';

/** The win may come after this side is through, from what the friend still does. */
function payCoopWin(): void {
  const { run, mate, gems } = useCoopStore.getState();
  const { runEnded, saveState, commitSave } = useGameStore.getState();
  if (!run || gems !== null || !runEnded?.coop) return;
  if (!runEnded.victory && !isJointWin(runEnded.coop.damage, mate.pulse?.dealt ?? 0, run.hp)) return;
  const win = recordCoopWin(saveState, getDayKey(Date.now()), COOP_CONFIG);
  useCoopStore.setState({ gems: win.gems });
  commitSave(win.saveState);
}

/** Tells the server how ranked fights and shared maps went. */
export function bindOnline(): () => void {
  const coop = hasCoop
    ? [
        EventBus.on('coop:pulse', (pulse) => useCoopStore.getState().tell(pulse)),
        useCoopStore.subscribe(({ mate }, before) => {
          if (mate !== before.mate) {
            EventBus.emit('coop:heard', { mate });
            payCoopWin();
          }
        }),
        useGameStore.subscribe(({ runEnded }, before) => {
          if (runEnded !== before.runEnded) payCoopWin();
        }),
      ]
    : [];
  if (!isCloudReady) return () => coop.forEach((off) => off());
  const offs = [
    ...coop,
    EventBus.on('game:resetStage', ({ workshop }) => {
      if (workshop && CLOUD_CONFIG.maps) useMapStore.getState().note(workshop, 'play');
    }),
    EventBus.on('run:ended', ({ hunt, match, workshop, victory }) => {
      if (hunt && CLOUD_CONFIG.packs) void usePackStore.getState().sync();
      if (match?.ladder) void useLadderStore.getState().finish(match.ladder.week, victory);
      if (workshop && victory && CLOUD_CONFIG.maps) useMapStore.getState().note(workshop, 'win');
    }),
  ];
  return () => offs.forEach((off) => off());
}
