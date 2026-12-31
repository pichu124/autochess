#!/bin/bash
# Fetches everything the repainting needs: about 21 GB on disk, 15 GB of memory. Safe to run again.
set -e
W=${PAINT_DIR:-$HOME/.cache/autochess-paint}; POSES=a5a8ab381e260428b7c9cf63fb3d716e53693522
cd "$(dirname "$0")/../.."; mkdir -p "$W/model" "$W/poses"
# The Blender characters give the pose. They are taken from before the repainting, or a second run would paint over paint.
git cat-file -e $POSES 2>/dev/null || git fetch -q --depth 1 origin $POSES
git archive $POSES src/game/art/baked | tar -x -C "$W/poses" --strip-components=4 --exclude='*/films/*'
cd "$W"
get() { [ -s "$2" ] || { mkdir -p "$(dirname "$2")"; curl -fsSL -o "$2.part" "$1" && mv "$2.part" "$2"; }; }
H=https://huggingface.co; Z=$H/Tongyi-MAI/Z-Image-Turbo/resolve/main
get $H/Comfy-Org/z_image_turbo/resolve/main/split_files/diffusion_models/z_image_turbo_bf16.safetensors model/painter.safetensors &
get $H/onnx-community/BiRefNet_lite-ONNX/resolve/main/onnx/model.onnx model/backdrop.onnx &
for f in transformer/config.json scheduler/scheduler_config.json vae/config.json vae/diffusion_pytorch_model.safetensors \
  tokenizer/{merges.txt,tokenizer.json,tokenizer_config.json,vocab.json} \
  text_encoder/{config.json,generation_config.json,model.safetensors.index.json,model-0000{1,2,3}-of-00003.safetensors}; do get $Z/$f model/$f & done
wait
# From conda-forge, because the PyTorch site is closed to some sandboxes and the PyPI build is several GB of GPU code.
if [ ! -x env/bin/python ]; then
  get https://github.com/mamba-org/micromamba-releases/releases/latest/download/micromamba-linux-64 micromamba; chmod +x micromamba
  ./micromamba create -y -q -r "$W/mamba" -p "$W/env" -c conda-forge python=3.12 'pytorch=*=cpu*' diffusers transformers accelerate \
    safetensors pillow scipy scikit-image opencv onnxruntime
fi
echo "ready in $W; run the scripts with $W/env/bin/python"
