"""Cuts the best takes out of the raw recordings and writes them into the game.

Usage: python finish.py <raw dir> <made dir> <clap dir> [sound ...]
The made dir comes from made.mjs. The clap dir holds audio_model.onnx, text_model.onnx and tokenizer.json of
huggingface.co/Xenova/clap-htsat-unfused, which listens to every candidate and says how well it fits its prompt.
Mode "mix" lays the made sound under the recording, so short blows keep their punch; "new" uses the recording alone.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, stft
from tokenizers import Tokenizer

RATE = 44100
HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'src' / 'game' / 'audio'
raw, made, clap = map(Path, sys.argv[1:4])
prompts = json.loads((HERE / 'prompts.json').read_text())
about = json.loads((made / 'about.json').read_text())
wanted = sys.argv[4:] or [name for name in prompts if (raw / f'{name}_2.wav').exists()]


def mels():
    """Slaney mel filters, the way CLAP was trained."""
    to_mel = lambda f: np.where(f < 1000, f * 3 / 200, 15 + 27 * np.log(np.maximum(f, 1e-9) / 1000) / np.log(6.4))
    to_hz = lambda m: np.where(m < 15, m * 200 / 3, 1000 * np.exp(np.log(6.4) * (m - 15) / 27))
    edges = to_hz(np.linspace(to_mel(np.array(50.0)), to_mel(np.array(14000.0)), 66))
    bins = np.linspace(0, 24000, 513)
    up = (bins[:, None] - edges[:-2]) / np.diff(edges)[:-1]
    down = (edges[2:] - bins[:, None]) / np.diff(edges)[1:]
    return np.maximum(0, np.minimum(up, down)) * 2 / (edges[2:] - edges[:-2])


FILTERS = mels()
calm = ort.SessionOptions()
calm.intra_op_num_threads = 1
# A candidate that fits its prompt worse than this is not what was asked for.
LEAST_FIT = 0.14
ears = ort.InferenceSession(str(clap / 'audio_model.onnx'), calm)
reader = ort.InferenceSession(str(clap / 'text_model.onnx'), calm)
words = Tokenizer.from_file(str(clap / 'tokenizer.json'))
unit = lambda v: v / np.linalg.norm(v)


def heard(wave):
    y = resample_poly(wave, 160, 147)
    gap = np.zeros(int(0.35 * 48000))
    y = np.concatenate([y, gap])
    y = np.tile(y, 480000 // len(y) + 1)[:480000]
    _, _, z = stft(np.pad(y, 512, mode='reflect'), nperseg=1024, noverlap=544, window='hann', boundary=None, padded=False)
    power = np.abs(z * 512) ** 2
    logs = 10 * np.log10(np.maximum(1e-10, power.T @ FILTERS))[:1001]
    return unit(ears.run(None, {ears.get_inputs()[0].name: logs[None, None].astype(np.float32)})[0][0])


def read(text):
    ids = words.encode(text.split(', game')[0]).ids
    feed = {'input_ids': np.array([ids]), 'attention_mask': np.ones((1, len(ids)), np.int64)}
    return unit(reader.run(None, {i.name: feed[i.name] for i in reader.get_inputs()})[0][0])


def envelope(y, step):
    return np.sqrt((y[: len(y) // step * step].reshape(-1, step) ** 2).mean(1) + 1e-12)


def candidates(name):
    """Every moment where something begins after quiet, with how long it lasts undisturbed and how strong it is."""
    keep = prompts[name]['keep']
    step = RATE // 100
    for seed in range(3):
        y = sf.read(raw / f'{name}_{seed}.wav')[0].mean(1)
        y = sosfilt(butter(2, 35, 'high', fs=RATE, output='sos'), y)
        e = envelope(y, step)
        e = e / e.max()
        starts = []
        for i in range(len(e)):
            quiet = e[max(0, i - 6) : i].min() if i else 0
            if e[i] > 0.25 and e[i] > 3 * quiet + 0.03 and (not starts or i - starts[-1] > 12):
                starts.append(i)
        for n, i in enumerate(starts):
            until = starts[n + 1] - 3 if n + 1 < len(starts) else len(e)
            lasts = min(keep, (until - i) / 100)
            if lasts < keep * 0.55:
                continue
            # Go back to where it leaves the quiet, but no farther than what still feels like an instant answer.
            back = i
            while back > max(0, i - (4 if keep < 1 else 12)) and e[back - 1] > 0.04:
                back -= 1
            yield seed, back / 100, y[back * step : back * step + int(lasts * RATE)], lasts / keep + 3 * e[i : i + 25].max()


def close(y):
    """Fades the tail out."""
    n = int(len(y) * 0.45)
    y = y.copy()
    y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return y


def prompt_start(y):
    """Cuts a slow beginning, so the sound is there together with the picture."""
    begin = max(0, int(np.argmax(np.abs(y) > 0.3 * np.abs(y).max())) - int(0.022 * RATE))
    y = y[begin:].copy()
    soft = int(0.012 * RATE)
    if begin:
        y[:soft] *= np.linspace(0, 1, soft)
    return y


def even(y, loud=0.22):
    w = int(0.04 * RATE)
    y = y * loud / np.sqrt(np.convolve(y**2, np.ones(w) / w, 'same')).max()
    return np.tanh(y / 0.8) * 0.8 if np.abs(y).max() > 0.8 else y


told = {name: read(entry['prompt']) for name, entry in prompts.items()}
OUT.mkdir(parents=True, exist_ok=True)
report = {}
for name in wanted:
    entry, found = prompts[name], []
    for seed, at, wave, whole in candidates(name):
        fit = float(heard(close(wave)) @ told[name])
        if fit >= LEAST_FIT:
            found.append((fit + 0.05 * float(whole), seed, at, close(wave)))
    found.sort(key=lambda f: -f[0])
    if 'first' in entry:
        seed, at = entry['first']['seed'], entry['first']['at']
        y = sf.read(raw / f'{name}_{seed}.wav')[0].mean(1)[int(at * RATE) : int((at + entry['keep']) * RATE)]
        found = [(1.0, seed, at, close(y))] + [f for f in found if f[1] != seed or abs(f[2] - at) > 0.2]
    takes, picked, seeds = about[name]['takes'], [], []
    for again in (False, True):
        for f in found:
            if len(picked) < takes and not any(f is p for p in picked) and (again or f[1] not in seeds):
                picked.append(f)
                seeds.append(f[1])
    for old in OUT.glob(f'{name}.*.mp3'):
        old.unlink()
    if not picked:
        print(f'{name}: nothing fits, the made sound stays')
        continue
    good = len(picked)
    # The pitch still shifts a little each time, so the best take may stand in for a missing one.
    picked += [picked[i % good] for i in range(takes - good)]
    for take, (score, seed, at, wave) in enumerate(picked):
        on = int(np.argmax(np.abs(wave) > 0.12 * np.abs(wave).max()))
        wave = even(wave[max(0, on - 176) :] if entry['mode'] == 'mix' else prompt_start(wave))
        if entry['mode'] == 'mix':
            under = even(resample_poly(np.fromfile(made / f'{name}.{take}.f32', np.float32), 441, 320))
            both = np.zeros(max(len(under), len(wave)))
            both[: len(under)] += 0.55 * under
            both[: len(wave)] += 0.75 * wave
            wave = even(both)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-ac', '1', '-b:a', '96k', '-map_metadata', '-1', str(OUT / f'{name}.{take}.mp3')], input=wave.astype(np.float32).tobytes(), check=True)
    ear = heard(picked[0][3])
    others = sorted(told, key=lambda n: -float(ear @ told[n]))
    report[name] = others.index(name) + 1
    print(f"{name}: {len(found)} fit, {good} of {takes} takes {[(round(s, 2), seed, at, round(len(w) / RATE, 2)) for s, seed, at, w in picked]}, own prompt ranks {report[name]}, closest {others[:3]}", flush=True)
