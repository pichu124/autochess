import { CLOUD_CONFIG } from '../../data';
import { EventBus } from '../../game/EventBus';
import { isCloudReady } from './cloudStore';
import { hasCoop, useCoopStore } from './coopStore';
import { useLadderStore } from './ladderStore';
import { usePackStore } from './packStore';
import { useMapStore } from './mapStore';

/** Tells the server how ranked fights and shared maps went. */
export function bindOnline(): () => void {
  const coop = hasCoop
    ? [
        EventBus.on('coop:pulse', (pulse) => useCoopStore.getState().tell(pulse)),
        useCoopStore.subscribe(({ mate }, before) => {
          if (mate !== before.mate) EventBus.emit('coop:heard', { mate });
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
