import { CLOUD_CONFIG } from '../../data';
import { EventBus } from '../../game/EventBus';
import { isCloudReady } from './cloudStore';
import { useLadderStore } from './ladderStore';
import { useMapStore } from './mapStore';

/** Tells the server how ranked fights and shared maps went. */
export function bindOnline(): () => void {
  if (!isCloudReady) return () => {};
  const offs = [
    EventBus.on('game:resetStage', ({ workshop }) => {
      if (workshop && CLOUD_CONFIG.maps) useMapStore.getState().note(workshop, 'play');
    }),
    EventBus.on('run:ended', ({ match, workshop, victory }) => {
      if (match?.ladder) void useLadderStore.getState().finish(match.ladder.week, victory);
      if (workshop && victory && CLOUD_CONFIG.maps) useMapStore.getState().note(workshop, 'win');
    }),
  ];
  return () => offs.forEach((off) => off());
}
