const outs = new WeakMap<AudioContext, GainNode>();
let current: AudioContext | null = null;

/** Null until something was heard. */
export const currentAudio = (): AudioContext | null => current;

/** The last stop of everything that is heard, so a video can listen in. */
export function audioOut(audio: AudioContext): GainNode {
  let out = outs.get(audio);
  if (!out) {
    out = audio.createGain();
    out.connect(audio.destination);
    outs.set(audio, out);
  }
  current = audio;
  return out;
}
