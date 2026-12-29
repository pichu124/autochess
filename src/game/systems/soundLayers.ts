import type { SoundLayer } from '../../core/types';

const SILENCE = 0.0001;
const ATTACK_SEC = 0.008;

/** A second of static, the raw material of wind, cracks and rustling. */
export function makeNoise(audio: AudioContext): AudioBuffer {
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  return noise;
}

/** One layer of a sound, sent to `out`. */
export function playLayer(audio: AudioContext, layer: SoundLayer, noiseBuffer: () => AudioBuffer, out: AudioNode = audio.destination): void {
  const start = audio.currentTime + (layer.delaySec ?? 0);
  const end = start + layer.durationSec;

  const volume = audio.createGain();
  volume.gain.setValueAtTime(SILENCE, start);
  volume.gain.exponentialRampToValueAtTime(layer.gain, start + (layer.attackSec ?? ATTACK_SEC));
  volume.gain.exponentialRampToValueAtTime(SILENCE, end);
  volume.connect(out);

  let source: AudioScheduledSourceNode;
  let pitch: AudioParam;
  if (layer.wave === 'noise') {
    const noise = audio.createBufferSource();
    noise.buffer = noiseBuffer();
    noise.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    noise.connect(filter);
    filter.connect(volume);
    source = noise;
    pitch = filter.frequency;
  } else {
    const tone = audio.createOscillator();
    tone.type = layer.wave;
    tone.connect(volume);
    source = tone;
    pitch = tone.frequency;
  }
  pitch.setValueAtTime(layer.from, start);
  pitch.exponentialRampToValueAtTime(layer.to, end);
  source.start(start);
  source.stop(end + 0.02);
}
