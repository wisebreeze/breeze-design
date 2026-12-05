/**
 * Minimal software renderer for Minecraft-style 64×64 skins.
 *
 * Pure Canvas 2D + math — no 3D library and no runtime dependencies.
 * Each body part is a textured cuboid; faces are projected orthographically,
 * back-face culled and painted far-to-near with an affine texture transform.
 */

export type SkinModel = "classic" | "slim";
export type SkinPose = "none" | "idle" | "walk" | "run" | "wave" | "sneak";

type Vec3 = [number, number, number];
type Vec2 = [number, number];
/** u, v, width, height in 64×64 texture space, plus an optional horizontal
 * flip used by the old 32-pixel-tall layout where the left limbs mirror the
 * right ones. */
type UV = [number, number, number, number, boolean?];
type FaceName = "top" | "bottom" | "front" | "back" | "left" | "right";
type UVSet = Record<FaceName, UV>;
type PartId = "head" | "body" | "rightArm" | "leftArm" | "rightLeg" | "leftLeg";

interface Box {
  center: Vec3;
  size: Vec3;
  uv: UVSet;
}

export interface PartDef {
  id: PartId;
  pivot: Vec3;
  base: Box;
  overlay: Box;
}

interface FaceDraw {
  corners: [Vec2, Vec2, Vec2, Vec2];
  uv: UV;
  depth: number;
}

const FACE_NAMES: FaceName[] = ["top", "bottom", "front", "back", "left", "right"];

// ── UV atlas ─────────────────────────────────────────────────────────

const UV_BASE: Record<PartId, UVSet> = {
  head: {
    top: [8, 0, 8, 8], bottom: [16, 0, 8, 8],
    right: [0, 8, 8, 8], front: [8, 8, 8, 8],
    left: [16, 8, 8, 8], back: [24, 8, 8, 8],
  },
  body: {
    top: [20, 16, 8, 4], bottom: [28, 16, 8, 4],
    right: [16, 20, 4, 8], front: [20, 20, 8, 8],
    left: [28, 20, 4, 8], back: [32, 20, 8, 8],
  },
  rightArm: {
    top: [44, 16, 4, 4], bottom: [48, 16, 4, 4],
    right: [40, 20, 4, 8], front: [44, 20, 4, 8],
    left: [48, 20, 4, 8], back: [52, 20, 4, 8],
  },
  leftArm: {
    // The 64×64 atlas gives the left arm its own strip in the lower half.
    top: [36, 48, 4, 4], bottom: [40, 48, 4, 4],
    right: [32, 52, 4, 8], front: [36, 52, 4, 8],
    left: [40, 52, 4, 8], back: [44, 52, 4, 8],
  },
  rightLeg: {
    top: [4, 16, 4, 4], bottom: [8, 16, 4, 4],
    right: [0, 20, 4, 8], front: [4, 20, 4, 8],
    left: [8, 20, 4, 8], back: [12, 20, 4, 8],
  },
  leftLeg: {
    top: [20, 48, 4, 4], bottom: [24, 48, 4, 4],
    right: [16, 52, 4, 8], front: [20, 52, 4, 8],
    left: [24, 52, 4, 8], back: [28, 52, 4, 8],
  },
};

const UV_OVERLAY: Record<PartId, UVSet> = {
  head: {
    top: [40, 0, 8, 8], bottom: [48, 0, 8, 8],
    right: [32, 8, 8, 8], front: [40, 8, 8, 8],
    left: [48, 8, 8, 8], back: [56, 8, 8, 8],
  },
  body: {
    top: [20, 32, 8, 4], bottom: [28, 32, 8, 4],
    right: [16, 36, 4, 8], front: [20, 36, 8, 8],
    left: [28, 36, 4, 8], back: [32, 36, 8, 8],
  },
  rightArm: {
    top: [44, 32, 4, 4], bottom: [48, 32, 4, 4],
    right: [40, 36, 4, 8], front: [44, 36, 4, 8],
    left: [48, 36, 4, 8], back: [52, 36, 4, 8],
  },
  leftArm: {
    top: [52, 48, 4, 4], bottom: [56, 48, 4, 4],
    right: [48, 52, 4, 8], front: [52, 52, 4, 8],
    left: [56, 52, 4, 8], back: [60, 52, 4, 8],
  },
  rightLeg: {
    top: [4, 32, 4, 4], bottom: [8, 32, 4, 4],
    right: [0, 36, 4, 8], front: [4, 36, 4, 8],
    left: [8, 36, 4, 8], back: [12, 36, 4, 8],
  },
  leftLeg: {
    top: [4, 48, 4, 4], bottom: [8, 48, 4, 4],
    right: [0, 52, 4, 8], front: [4, 52, 4, 8],
    left: [8, 52, 4, 8], back: [12, 52, 4, 8],
  },
};

// Slim arms are 3 pixels wide and use a different strip of the atlas.
const UV_SLIM_RIGHT: UVSet = {
  top: [44, 16, 3, 4], bottom: [47, 16, 3, 4],
  right: [40, 20, 4, 8], front: [43, 20, 3, 8],
  left: [46, 20, 3, 8], back: [49, 20, 3, 8],
};
const UV_SLIM_LEFT: UVSet = {
  top: [36, 48, 3, 4], bottom: [39, 48, 3, 4],
  right: [32, 52, 4, 8], front: [35, 52, 3, 8],
  left: [38, 52, 3, 8], back: [41, 52, 3, 8],
};
const UV_SLIM_RIGHT_OVERLAY: UVSet = {
  top: [44, 32, 3, 4], bottom: [47, 32, 3, 4],
  right: [40, 36, 4, 8], front: [43, 36, 3, 8],
  left: [46, 36, 3, 8], back: [49, 36, 3, 8],
};
const UV_SLIM_LEFT_OVERLAY: UVSet = {
  top: [52, 48, 3, 4], bottom: [55, 48, 3, 4],
  right: [48, 52, 4, 8], front: [51, 52, 3, 8],
  left: [54, 52, 3, 8], back: [57, 52, 3, 8],
};

// ── Geometry ─────────────────────────────────────────────────────────

const OVERLAY_GROW = 0.5; // 1/16 of the 8px head, as in the vanilla renderer.

/** Mirror every face of a UV set horizontally. */
function mirrorUVSet(set: UVSet): UVSet {
  const flip = (uv: UV): UV => [uv[0], uv[1], uv[2], uv[3], true];
  return {
    top: flip(set.top),
    bottom: flip(set.bottom),
    front: flip(set.front),
    back: flip(set.back),
    left: flip(set.left),
    right: flip(set.right),
  };
}

/** Swap the +X and -X faces of a UV set. The atlas names its right/left
 *  strips from the character's point of view (right = -X when facing +Z),
 *  while the geometry's "right" face is +X. */
function swapSides(set: UVSet): UVSet {
  return { ...set, right: set.left, left: set.right };
}

function makeParts(model: SkinModel, legacy: boolean): PartDef[] {
  const slim = model === "slim";
  const armW = slim ? 3 : 4;
  const armX = slim ? 5.5 : 6;

  const spec: Record<PartId, { center: Vec3; size: Vec3; pivot: Vec3 }> = {
    head: { center: [0, 28, 0], size: [8, 8, 8], pivot: [0, 24, 0] },
    body: { center: [0, 18, 0], size: [8, 12, 4], pivot: [0, 12, 0] },
    // Facing +Z, the character's right hand is on -X (as in the vanilla
    // model). Getting this backwards mirrors the whole character and makes
    // the wave swing into the head instead of away from it.
    rightArm: { center: [-armX, 18, 0], size: [armW, 12, 4], pivot: [-armX, 24, 0] },
    leftArm: { center: [armX, 18, 0], size: [armW, 12, 4], pivot: [armX, 24, 0] },
    rightLeg: { center: [-2, 6, 0], size: [4, 12, 4], pivot: [-2, 12, 0] },
    leftLeg: { center: [2, 6, 0], size: [4, 12, 4], pivot: [2, 12, 0] },
  };

  const uvBase: Record<PartId, UVSet> = { ...UV_BASE };
  const uvOverlay: Record<PartId, UVSet> = { ...UV_OVERLAY };
  if (slim) {
    uvBase.rightArm = UV_SLIM_RIGHT;
    uvBase.leftArm = UV_SLIM_LEFT;
    uvOverlay.rightArm = UV_SLIM_RIGHT_OVERLAY;
    uvOverlay.leftArm = UV_SLIM_LEFT_OVERLAY;
  }
  if (legacy) {
    // The 64×32 layout stores only one arm and one leg; the other side is
    // sampled from the same pixels with the texture flipped.
    // Legacy skins predate slim arms, so mirror the classic 4px strip.
    uvBase.leftArm = mirrorUVSet(UV_BASE.rightArm);
    uvBase.leftLeg = mirrorUVSet(UV_BASE.rightLeg);
  }

  return (Object.keys(spec) as PartId[]).map((id) => {
    const s = spec[id];
    return {
      id,
      pivot: s.pivot,
      base: { center: s.center, size: s.size, uv: swapSides(uvBase[id]) },
      overlay: {
        center: s.center,
        size: [
          s.size[0] + OVERLAY_GROW,
          s.size[1] + OVERLAY_GROW,
          s.size[2] + OVERLAY_GROW,
        ],
        uv: swapSides(uvOverlay[id]),
      },
    };
  });
}

/** Corner list is ordered to match uv (u,v) → (u+w,v) → (u+w,v+h) → (u,v+h). */
function boxCorners(box: Box, face: FaceName): Vec3[] {
  const [cx, cy, cz] = box.center;
  const [w, h, d] = box.size;
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - h / 2, y1 = cy + h / 2;
  const z0 = cz - d / 2, z1 = cz + d / 2;
  switch (face) {
    case "front": return [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]];
    case "back": return [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]];
    case "right": return [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]];
    case "left": return [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]];
    case "top": return [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    case "bottom": return [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]];
  }
}

const FACE_NORMAL: Record<FaceName, Vec3> = {
  front: [0, 0, 1], back: [0, 0, -1],
  right: [1, 0, 0], left: [-1, 0, 0],
  top: [0, 1, 0], bottom: [0, -1, 0],
};

// ── Math ─────────────────────────────────────────────────────────────

function rotX(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
function rotY(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
function rotZ(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}
function transform(v: Vec3, pivot: Vec3, rz: number, rx: number, yaw: number, pitch: number): Vec3 {
  let p: Vec3 = [v[0] - pivot[0], v[1] - pivot[1], v[2] - pivot[2]];
  if (rz) p = rotZ(p, rz);
  if (rx) p = rotX(p, rx);
  p = [p[0] + pivot[0], p[1] + pivot[1], p[2] + pivot[2]];
  p = rotY(p, yaw);
  p = rotX(p, pitch);
  return p;
}

/** Per-part angles: [z-rotation, x-rotation]. */
function poseAngles(pose: SkinPose, time: number, id: PartId): [number, number] {
  const t = time;
  switch (pose) {
    case "walk": {
      const s = Math.sin(t * 7) * 0.55;
      if (id === "rightArm") return [0, -s];
      if (id === "leftArm") return [0, s];
      if (id === "rightLeg") return [0, s];
      if (id === "leftLeg") return [0, -s];
      return [0, 0];
    }
    case "run": {
      const s = Math.sin(t * 11) * 0.95;
      if (id === "rightArm") return [0, -s];
      if (id === "leftArm") return [0, s];
      if (id === "rightLeg") return [0, s];
      if (id === "leftLeg") return [0, -s];
      return [0, 0];
    }
    case "wave": {
      const w = Math.sin(t * 9) * 0.22;
      if (id === "rightArm") return [-2.35 + w, 0];
      if (id === "leftArm") return [0, -0.08];
      return [0, 0];
    }
    case "sneak": {
      // Lean the upper body forward but keep the legs planted. The body's
      // pivot is at the hips and its vertices sit above it, so a positive
      // angle tips the chest forward; the legs' vertices sit below their
      // hip pivots, so any non-zero angle would swing the feet forward.
      if (id === "head") return [0, 0.2];
      if (id === "body") return [0, 0.16];
      if (id === "rightArm" || id === "leftArm") return [0, 0.1];
      return [0, 0];
    }
    case "idle": {
      const b = Math.sin(t * 2) * 0.045;
      if (id === "rightArm") return [0, b];
      if (id === "leftArm") return [0, -b];
      return [0, 0];
    }
    case "none":
    default:
      return [0, 0];
  }
}

// ── Draw ─────────────────────────────────────────────────────────────

export interface DrawSkinOptions {
  model: SkinModel;
  pose: SkinPose;
  /** Animation clock in seconds. */
  time: number;
  yaw: number;
  pitch: number;
  /** Screen pixels per texture pixel. */
  scale: number;
  width: number;
  height: number;
  showOverlay: boolean;
  /** Old 64×32 texture: only the head has a second layer, and the left
   *  limbs mirror the right ones. */
  legacy?: boolean;
  /** Source texture width / 64 — maps 64×64 UVs onto HD textures. */
  textureScale?: number;
  dpr: number;
}

/**
 * Paint one frame. `image` must be fully loaded. The canvas is cleared and
 * drawn in device pixels; CSS size is expected to be width × height.
 */
export function drawSkin(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  opts: DrawSkinOptions,
): void {
  const { width, height, dpr, scale, yaw, pitch } = opts;
  const textureScale = opts.textureScale ?? 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width * dpr, height * dpr);
  ctx.imageSmoothingEnabled = false;

  const parts = makeParts(opts.model, opts.legacy === true);
  const draws: FaceDraw[] = [];

  for (const part of parts) {
    const [rz, rx] = poseAngles(opts.pose, opts.time, part.id);
    // The old layout has no body/clothing overlay — just the head layer.
    const hasOverlay = opts.showOverlay && (!opts.legacy || part.id === "head");
    const boxes = hasOverlay ? [part.base, part.overlay] : [part.base];
    for (const box of boxes) {
      for (const face of FACE_NAMES) {
        const corners = boxCorners(box, face);
        const world = corners.map((v) => transform(v, part.pivot, rz, rx, yaw, pitch));

        // Orthographic camera looks along -Z. Cull faces pointing away.
        const n = transform(FACE_NORMAL[face], [0, 0, 0], rz, rx, yaw, pitch);
        if (n[2] <= 0.001) continue;

        // Model spans y = 0 (feet) to y = 32 (head top); center the range
        // on the canvas so the whole character fits at the default scale.
        const project = (v: Vec3): Vec2 => [
          width / 2 + v[0] * scale,
          height / 2 - (v[1] - 16) * scale,
        ];
        const p = world.map(project) as [Vec2, Vec2, Vec2, Vec2];
        const depth =
          (world[0][2] + world[1][2] + world[2][2] + world[3][2]) / 4;
        draws.push({ corners: p, uv: box.uv[face], depth });
      }
    }
  }

  // Painter's algorithm: far faces first.
  draws.sort((a, b) => a.depth - b.depth);

  for (const draw of draws) {
    const [u, v, w, h, mirror] = draw.uv;
    const [p0, p1, p2, p3] = draw.corners;
    // A mirrored face maps the source rectangle right-to-left: swap the
    // top and bottom corner pairs so the texture flips without touching
    // the geometry or the back-face test.
    const q0 = mirror ? p1 : p0;
    const q1 = mirror ? p0 : p1;
    const q3 = mirror ? p2 : p3;

    const su = u * textureScale;
    const sv = v * textureScale;
    const sw = w * textureScale;
    const sh = h * textureScale;
    // Affine map from the source texture rectangle to the projected
    // parallelogram (orthographic projection preserves parallelograms).
    const a = (q1[0] - q0[0]) / sw;
    const b = (q1[1] - q0[1]) / sw;
    const c = (q3[0] - q0[0]) / sh;
    const d = (q3[1] - q0[1]) / sh;
    ctx.setTransform(
      a * dpr, b * dpr, c * dpr, d * dpr,
      q0[0] * dpr, q0[1] * dpr,
    );
    ctx.drawImage(image, su, sv, sw, sh, 0, 0, sw, sh);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
