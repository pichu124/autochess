import type { AttackMotion, BoneName, BonePose, RigClipKey, RigProfile, RootPose } from './types';

export const BONES: readonly BoneName[] = [
  'cloak', 'tail', 'wingB', 'wingF', 'legB', 'legF', 'body', 'head', 'jaw', 'armB', 'armF', 'orb',
];

/** A clip being played: its keys and how far along it is, 0 to 1. */
export interface PlayingClip {
  keys: readonly RigClipKey[];
  progress: number;
}

export interface RigInput {
  timeSec: number;
  /** 0 = standing, 1 = full stride. */
  walk: number;
  stepPhase: number;
  clips: readonly PlayingClip[];
}

export interface RigPose {
  root: Required<RootPose>;
  bones: Record<BoneName, Required<BonePose>>;
}

const smooth = (p: number) => p * p * (3 - 2 * p);

function mix(a: number | undefined, b: number | undefined, p: number): number {
  return (a ?? 0) + ((b ?? 0) - (a ?? 0)) * p;
}

/** The clip's pose at `progress`. A clip with no key at 0 eases in from rest. */
export function sampleClip(
  keys: readonly RigClipKey[],
  progress: number,
): { root: RootPose; bones: Partial<Record<BoneName, BonePose>> } {
  const next = keys.find((key) => key.at >= progress) ?? keys.at(-1) ?? { at: 1 };
  const prev = keys[keys.indexOf(next) - 1] ?? (next.at > 0 ? { at: 0 } : next);
  const span = next.at - prev.at;
  const p = span > 0 ? smooth(Math.min(1, Math.max(0, (progress - prev.at) / span))) : 1;

  const root: RootPose = {
    x: mix(prev.root?.x, next.root?.x, p),
    y: mix(prev.root?.y, next.root?.y, p),
    rot: mix(prev.root?.rot, next.root?.rot, p),
    sx: mix(prev.root?.sx, next.root?.sx, p),
    sy: mix(prev.root?.sy, next.root?.sy, p),
  };
  const bones: Partial<Record<BoneName, BonePose>> = {};
  for (const bone of BONES) {
    const a = prev.bones?.[bone];
    const b = next.bones?.[bone];
    if (!a && !b) continue;
    bones[bone] = { rot: mix(a?.rot, b?.rot, p), x: mix(a?.x, b?.x, p), y: mix(a?.y, b?.y, p) };
  }
  return { root, bones };
}

/**
 * Where every part of a character is right now: breathing + walking + clips, added up.
 * Angles are degrees, clockwise; distances are drawing units; `sx`/`sy` are added to a scale of 1.
 * The character faces right.
 */
export function poseRig(profile: Pick<RigProfile, 'gait'> & { attack?: AttackMotion }, input: RigInput): RigPose {
  const root = { x: 0, y: 0, rot: 0, sx: 0, sy: 0 };
  const bones = Object.fromEntries(BONES.map((bone) => [bone, { rot: 0, x: 0, y: 0 }])) as RigPose['bones'];
  const { timeSec: time, stepPhase: phase } = input;
  const walk = Math.min(1, Math.max(0, input.walk));

  // Breathing
  const breath = Math.sin(time * 2.6);
  root.sy += breath * 0.018;
  root.sx -= breath * 0.008;
  bones.head.y += Math.sin(time * 2.6 - 0.6) * 0.9;
  bones.armF.rot += Math.sin(time * 2.6 - 0.9) * 2.2;
  bones.armB.rot -= Math.sin(time * 2.6 - 0.9) * 2.2;
  bones.cloak.rot += Math.sin(time * 1.9) * 2.4;
  bones.tail.rot += Math.sin(time * 2.4) * 5;
  bones.wingB.rot += Math.sin(time * 2.2) * 5;
  bones.wingF.rot -= Math.sin(time * 2.2) * 5;
  bones.orb.y += Math.sin(time * 2.9 + 1) * 3;

  // Moving
  const step = Math.sin(phase);
  if (profile.gait === 'walk') {
    bones.legF.rot += step * 27 * walk;
    bones.legB.rot -= step * 27 * walk;
    bones.armF.rot -= step * 8 * walk;
    bones.armB.rot += step * 14 * walk;
    bones.body.rot += 4 * walk;
    bones.head.rot += Math.cos(phase) * 2 * walk;
    bones.cloak.rot += (10 + step * 5) * walk;
    bones.tail.rot += step * 9 * walk;
    root.y -= Math.abs(step) * 4.5 * walk;
    root.rot += step * 2 * walk;
  } else if (profile.gait === 'hover') {
    root.y += -5 + Math.sin(time * 2.1) * 3.5;
    root.rot += 8 * walk;
    bones.tail.rot += 12 * walk;
    bones.cloak.rot += 8 * walk;
  } else {
    const hop = Math.abs(step);
    root.y -= hop * 13 * walk;
    root.sy += (hop * 0.2 - 0.1) * walk;
    root.sx -= (hop * 0.16 - 0.08) * walk;
  }

  for (const clip of input.clips) {
    const pose = sampleClip(clip.keys, clip.progress);
    root.x += pose.root.x ?? 0;
    root.y += pose.root.y ?? 0;
    root.rot += pose.root.rot ?? 0;
    root.sx += pose.root.sx ?? 0;
    root.sy += pose.root.sy ?? 0;
    for (const bone of BONES) {
      const add = pose.bones[bone];
      if (!add) continue;
      bones[bone].rot += add.rot ?? 0;
      bones[bone].x += add.x ?? 0;
      bones[bone].y += add.y ?? 0;
    }
  }
  return { root, bones };
}
