import React, { useEffect, useRef } from 'react';
import { createPhaserGame } from '../../game/PhaserConfig';

export function PhaserGameHost(): React.ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const game = createPhaserGame(el);

    return () => {
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="phaser-game-container"
      className="h-full w-full select-none touch-none overflow-hidden"
    />
  );
}
