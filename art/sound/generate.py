"""Asks Stable Audio 3 (small, sound effects) for raw recordings of every prompt in prompts.json.

Usage: python generate.py <model dir> <out dir> [sound ...]
The model dir holds these files of huggingface.co/stabilityai/stable-audio-3-optimized: dit.onnx (onnx/sa3-sm-sfx),
t5.onnx (onnx/t5gemma/encoder.onnx), dec.onnx (onnx/same-s/dec_bf16.onnx) and tokenizer.json (tensorRT/sm_90/t5gemma).
Needs onnxruntime, numpy, soundfile and tokenizers<1.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf
from tokenizers import Tokenizer

RATE, BLOCK, STEPS, SEEDS = 44100, 4096, 8, 3

model, out = Path(sys.argv[1]), Path(sys.argv[2])
prompts = json.loads((Path(__file__).parent / 'prompts.json').read_text())
wanted = sys.argv[3:] or list(prompts)
out.mkdir(parents=True, exist_ok=True)


def load(name):
    return ort.InferenceSession(str(model / f'{name}.onnx'), providers=['CPUExecutionProvider'])


words, told = Tokenizer.from_file(str(model / 'tokenizer.json')), {}
encoder = load('t5')
for name in wanted:
    line = words.encode(prompts[name]['prompt'])
    ids = [i for i, real in zip(line.ids, line.attention_mask) if real][:256]
    tokens, mask = np.zeros((1, 256), np.int64), np.zeros((1, 256), np.int64)
    tokens[0, : len(ids)], mask[0, : len(ids)] = ids, 1
    told[name] = (encoder.run(None, {'input_ids': tokens, 'attention_mask': mask})[0], mask.astype(np.float32))
del encoder

dit, decoder = load('dit'), load('dec')
noise = 1 / (1 + np.exp(np.linspace(-6.2, 2.0, STEPS + 1)))
noise[0], noise[-1] = 1, 0
for name in wanted:
    sec = prompts[name]['sec']
    length = int(np.ceil(sec * RATE / BLOCK)) + 1
    length += length % 2
    for seed in range(SEEDS):
        path = out / f'{name}_{seed}.wav'
        if path.exists():
            continue
        rng = np.random.default_rng(seed * 97 + 11)
        x = rng.standard_normal((1, 256, length)).astype(np.float32)
        for now, then in zip(noise[:-1], noise[1:]):
            flow = dit.run(None, {
                'x': x, 't': np.array([now], np.float32), 't5_hidden': told[name][0], 't5_mask': told[name][1],
                'seconds_total': np.array([sec], np.float32), 'local_add_cond': np.zeros((1, 257, length), np.float32),
            })[0]
            x = ((1 - then) * (x - now * flow) + then * rng.standard_normal(x.shape)).astype(np.float32)
        wave = decoder.run(None, {'latent': x})[0][0]
        sf.write(path, (wave / 32768.0)[: sec * RATE], RATE)
        print(name, seed, flush=True)
