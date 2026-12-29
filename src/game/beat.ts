import { judgeBeat, pulseSec } from '../core/rhythm';
import type { BeatVerdict } from '../core/types';
import { RHYTHM_CONFIG } from '../data';

/** Smaller corrections come from a coarse audio clock and would only make the picture jitter. */
const DRIFT_SEC = 0.03;

const nowSec = () => performance.now() / 1000;

/** The beat as it is heard. It keeps going in silence, so the game plays the same without music. */
class BeatClock {
  private bpm = RHYTHM_CONFIG.restBpm;
  private beatAt = 0;

  /** Called by whoever plays the music: a beat was or will be heard at `atSec` on the page's clock. */
  sync(bpm: number, atSec: number): void {
    const pulse = pulseSec(bpm, RHYTHM_CONFIG);
    const off = (((atSec - this.beatAt) % pulse) + pulse) % pulse;
    if (bpm === this.bpm && Math.min(off, pulse - off) < DRIFT_SEC) return;
    this.bpm = bpm;
    this.beatAt = atSec;
  }

  get pulse(): number {
    return pulseSec(this.bpm, RHYTHM_CONFIG);
  }

  /** 0 right on a beat, 0.5 halfway to the next. */
  phase(at = nowSec()): number {
    const { pulse } = this;
    return ((((at - this.beatAt) % pulse) + pulse) % pulse) / pulse;
  }

  judge(at = nowSec()): BeatVerdict {
    return judgeBeat(at - this.beatAt, this.pulse, RHYTHM_CONFIG);
  }
}

export const beatClock = new BeatClock();
