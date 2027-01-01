import type Phaser from 'phaser';
import React, { useEffect, useRef, useState } from 'react';
import { REGION_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

type LoadState = 'loading' | 'ready' | 'failed';

/** The page shows a cover of its own until there is something to see. */
function liftCover(): void {
  const cover = document.getElementById('splash');
  cover?.classList.add('gone');
  window.setTimeout(() => cover?.remove(), 400);
}

export function PhaserGameHost(): React.ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let game: Phaser.Game | null = null;
    let disposed = false;
    const offReady = EventBus.on('game:ready', liftCover);

    // Phaser is by far the largest dependency, so it loads after the first paint.
    import('../../game/PhaserConfig')
      .then(({ createPhaserGame }) => {
        if (disposed) return;
        const { saveState, takeSavedRun } = useGameStore.getState();
        const { settings, regions } = saveState;
        // Also right after a region was freed, when no run is under way in the next one yet.
        const place = settings.rpg && regions.at && REGION_MAP[regions.at] ? regions.at : undefined;
        game = createPhaserGame(el, settings.sharp, takeSavedRun(), place);
        setLoadState('ready');
      })
      .catch((error: unknown) => {
        console.error('Failed to load the game', error);
        if (disposed) return;
        setLoadState('failed');
        liftCover();
      });

    return () => {
      disposed = true;
      offReady();
      game?.destroy(true);
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        id="phaser-game-container"
        className="game-picture h-full w-full select-none touch-none overflow-hidden"
      />
      {loadState !== 'ready' && (
        <div
          role="status"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-8 text-center text-sm text-slate-300"
        >
          <p>{t(loadState === 'loading' ? 'game.loading' : 'game.loadFailed')}</p>
          {loadState === 'failed' && (
            <button
              type="button"
              id="btn-reload-game"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-amber-500 px-5 py-2 font-bold text-slate-950"
            >
              {t('game.reload')}
            </button>
          )}
        </div>
      )}
    </>
  );
}
