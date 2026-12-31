"""Paints characters and scenery anew over the pose of the old picture. Pictures that exist are skipped, so it can be stopped and run again.

    $PAINT_DIR/env/bin/python art/paint/paint.py                                  # everything that is missing
    ... paint.py unit_frost_fox_1 enemy_stone_golem_1                             # just these
    ... paint.py --seed 3 --strength 0.65 --again unit_frost_fox_1                # another try
    ... paint.py --share 2/3                                                      # the second third, for three machines
"""
import argparse
import gc
import time

import torch
from common import MODEL, PAINTED, SCENES, WORK, is_ground, looks, old_picture
from diffusers import AutoencoderKL, FlowMatchEulerDiscreteScheduler, ZImageImg2ImgPipeline, ZImagePipeline, ZImageTransformer2DModel
from PIL import Image
from transformers import AutoModel, AutoTokenizer

ask = argparse.ArgumentParser()
ask.add_argument('names', nargs='*')
ask.add_argument('--seed', type=int, default=7)
ask.add_argument('--strength', type=float, default=0.75, help='higher is freer; from about 0.85 on the pose no longer fits the joints')
ask.add_argument('--again', action='store_true')
ask.add_argument('--over', help='start from this 512 px picture instead of the old one, for two pictures that must match')
ask.add_argument('--share', default='1/1')
args = ask.parse_args()

prompts = dict(looks())
unknown = [name for name in args.names if name not in prompts]
if unknown:
    ask.error(f'not in characters.json: {unknown}')
nth, of = map(int, args.share.split('/'))
PAINTED.mkdir(parents=True, exist_ok=True)
todo = [name for name in (args.names or prompts) if args.again or not (PAINTED / f'{name}.png').exists()][nth - 1 :: of]

# The reader and the painter do not fit in memory together, so all texts are read first and kept.
kept_at = WORK / 'read.pt'
kept = torch.load(kept_at) if kept_at.exists() else {}
fresh = [name for name in todo if kept.get(name, ('',))[0] != prompts[name]]
if fresh:
    reader = AutoModel.from_pretrained(MODEL / 'text_encoder', dtype=torch.bfloat16)
    pipe = ZImagePipeline(scheduler=None, vae=None, transformer=None, text_encoder=reader, tokenizer=AutoTokenizer.from_pretrained(MODEL / 'tokenizer'))
    with torch.inference_mode():
        for name in fresh:
            read, _ = pipe.encode_prompt(prompts[name], device='cpu', do_classifier_free_guidance=False)
            kept[name] = (prompts[name], [part.clone() for part in read])
    torch.save(kept, kept_at)
    del reader, pipe
    gc.collect()

# bfloat16 is what makes this quick: it uses the AMX unit of the processor.
painter = ZImageTransformer2DModel.from_single_file(str(MODEL / 'painter.safetensors'), config=str(MODEL / 'transformer'), torch_dtype=torch.bfloat16)
pipe = ZImageImg2ImgPipeline(
    scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(MODEL / 'scheduler'),
    vae=AutoencoderKL.from_pretrained(MODEL / 'vae', torch_dtype=torch.bfloat16),
    text_encoder=None, tokenizer=None, transformer=painter,
)
pipe.set_progress_bar_config(disable=True)
for n, name in enumerate(todo, 1):
    began = time.time()
    old = Image.open(args.over).convert('RGB') if args.over else old_picture(name)[0]
    # A whole scene keeps its composition; a ground has none to keep.
    strength = 0.92 if is_ground(name) else min(args.strength, 0.68) if name in SCENES else args.strength
    with torch.inference_mode():
        picture = pipe(
            prompt=None, prompt_embeds=kept[name][1], image=old, strength=strength, height=old.height, width=old.width,
            num_inference_steps=9, guidance_scale=0.0, generator=torch.Generator().manual_seed(args.seed),
        ).images[0]
    picture.save(PAINTED / f'{name}.png')
    print(f'{n}/{len(todo)} {name} {time.time() - began:.0f}s', flush=True)
