import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

sharp.cache(false);
sharp.concurrency(2);

const ARTIFACT_DIR = 'C:/Users/intex/.gemini/antigravity/brain/7890fa28-71bd-4c74-9a52-fb45fa2e8501';
const PUBLIC_DIR = path.resolve('public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const PROCESS_DIR = path.join(PUBLIC_DIR, 'frames', 'process');
const JAR_DIR = path.join(PUBLIC_DIR, 'frames', 'jar');

for (const dir of [ASSETS_DIR, PROCESS_DIR, JAR_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const CREAM = [255, 243, 223]; // #FFF3DF
const RED = [168, 22, 26];     // #A8161A

function clamp(v, lo = 0, hi = 255) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Sample median RGB from the 4 corners (excluding edges with subjects if needed).
 */
function sampleCornerColor(data, w, h, channels = 3) {
  const pts = [
    [16, 16],
    [w - 17, 16],
    [32, 32],
    [w - 33, 32],
  ];
  let rs = 0, gs = 0, bs = 0;
  for (const [x, y] of pts) {
    const i = (y * w + x) * channels;
    rs += data[i];
    gs += data[i + 1];
    bs += data[i + 2];
  }
  return [rs / pts.length, gs / pts.length, bs / pts.length];
}

/**
 * Grade warm cream studio photo so outer perimeter matches exact #FFF3DF
 * while preserving crate plastic and soft ground contact shadow.
 */
async function loadCalibratedCream(filename, outW = 1280, outH = 720) {
  const { data, info } = await sharp(path.join(ARTIFACT_DIR, filename))
    .resize(outW, outH, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bg = sampleCornerColor(data, outW, outH, 3);
  const out = Buffer.alloc(outW * outH * 3);

  const cx = outW * 0.5;
  const cy = outH * 0.56;
  const rx = outW * 0.41;
  const ry = outH * 0.36;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const i = (y * outW + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];

      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const outerFade = smoothstep(0.92, 1.32, dist);

      // Is this pixel cream studio backdrop / soft shadow?
      const isWarmCream = r > 180 && g > 160 && b > 130 && (r - b) < 62 && (r - g) < 35;

      if (isWarmCream) {
        // Ratio-grade toward #FFF3DF smoothly
        const gradedR = clamp(r * (CREAM[0] / Math.max(bg[0], 1)));
        const gradedG = clamp(g * (CREAM[1] / Math.max(bg[1], 1)));
        const gradedB = clamp(b * (CREAM[2] / Math.max(bg[2], 1)));
        // Blend into flat #FFF3DF at perimeter
        const t = outerFade;
        out[i] = Math.round(lerp(gradedR, CREAM[0], t));
        out[i + 1] = Math.round(lerp(gradedG, CREAM[1], t));
        out[i + 2] = Math.round(lerp(gradedB, CREAM[2], t));
      } else {
        out[i] = Math.round(lerp(r, CREAM[0], outerFade));
        out[i + 1] = Math.round(lerp(g, CREAM[1], outerFade));
        out[i + 2] = Math.round(lerp(b, CREAM[2], outerFade));
      }
    }
  }
  return out;
}

/**
 * Grade chilli-red studio photo so outer perimeter matches exact #A8161A
 * while preserving subject highlights, mangoes, salt, spices, oil, and shadows.
 */
async function loadCalibratedRed(filename, outW, outH, ellipse, options = {}) {
  const { data } = await sharp(path.join(ARTIFACT_DIR, filename))
    .resize(outW, outH, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bg = sampleCornerColor(data, outW, outH, 3);
  const out = Buffer.alloc(outW * outH * 3);
  const { cx, cy, rx, ry } = ellipse;
  const preserveDarkSubject = options.preserveDarkSubject ?? false;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const i = (y * outW + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];

      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const outerFade = smoothstep(0.88, 1.24, dist);

      // Pure studio red backdrop pixel test (never touches green, white, yellow, or glass highlights)
      const isBackdropRed =
        r > 70 &&
        r < 205 &&
        g < 56 &&
        b < 56 &&
        r > g * 2.1 &&
        r > b * 2.1;

      if (isBackdropRed) {
        // Smooth luminance-preserving shift from measured studio red to #A8161A.
        // When preserveDarkSubject is true, protect the interior subject (crate / jar masala) smoothly
        // from dist=0.62 to 1.02 so there is zero sharp oval edge and zero interior color shift.
        const subjectProtect = preserveDarkSubject ? smoothstep(0.62, 1.02, dist) : 1;
        const lumRatio = r / Math.max(bg[0], 1);
        const shadowKeep = preserveDarkSubject ? smoothstep(0.58, 1.12, dist) : outerFade;
        const gradedR = clamp(RED[0] * lerp(lumRatio, 1, 0.72));
        const gradedG = clamp(RED[1] * lerp(lumRatio, 1, 0.82));
        const gradedB = clamp(RED[2] * lerp(lumRatio, 1, 0.82));
        const t = Math.max(outerFade, shadowKeep * 0.75);
        const targetR = lerp(gradedR, RED[0], t);
        const targetG = lerp(gradedG, RED[1], t);
        const targetB = lerp(gradedB, RED[2], t);
        out[i] = Math.round(lerp(r, targetR, subjectProtect));
        out[i + 1] = Math.round(lerp(g, targetG, subjectProtect));
        out[i + 2] = Math.round(lerp(b, targetB, subjectProtect));
      } else {
        out[i] = Math.round(lerp(r, RED[0], outerFade));
        out[i + 1] = Math.round(lerp(g, RED[1], outerFade));
        out[i + 2] = Math.round(lerp(b, RED[2], outerFade));
      }
    }
  }
  return out;
}

/**
 * Extract transparent foreground PNG from cream-calibrated crate buffer.
 * Keeps red crate, green mangoes, and soft ground contact shadow as semi-transparent alpha!
 */
function extractCreamForegroundRGBA(rgbBuf, w, h, cropTopY = 0) {
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 3;
      const di = (y * w + x) * 4;
      if (y < cropTopY) {
        rgba[di + 3] = 0;
        continue;
      }
      const r = rgbBuf[si], g = rgbBuf[si + 1], b = rgbBuf[si + 2];
      // Distance from exact #FFF3DF
      const dr = CREAM[0] - r;
      const dg = CREAM[1] - g;
      const db = CREAM[2] - b;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      // Also check if pixel is bright cream background or soft floor shadow
      const isBg = r > 224 && g > 208 && b > 182 && dist < 44;
      let alpha = 255;
      if (isBg) {
        alpha = 0;
      } else if (dist < 68 && r > 188 && g > 168 && b > 138 && (r - b) < 58) {
        // Soft ground contact shadow -> smooth partial alpha
        alpha = Math.round(smoothstep(18, 68, dist) * 185);
      }

      // Un-premultiply slight cream halo at semi-transparent edges
      if (alpha > 0 && alpha < 255) {
        const a = alpha / 255;
        rgba[di] = Math.round(clamp((r - CREAM[0] * (1 - a)) / a));
        rgba[di + 1] = Math.round(clamp((g - CREAM[1] * (1 - a)) / a));
        rgba[di + 2] = Math.round(clamp((b - CREAM[2] * (1 - a)) / a));
      } else {
        rgba[di] = r;
        rgba[di + 1] = g;
        rgba[di + 2] = b;
      }
      rgba[di + 3] = alpha;
    }
  }
  return rgba;
}

/**
 * Extract the 3 isolated raw green mangoes from mango_single_cream_v2_1796304428089.jpg
 * and optionally tint/grade lighting slightly for cream or red studio scenes.
 */
async function extractMangoSprites() {
  const srcPath = path.join(ARTIFACT_DIR, 'mango_single_cream_v2_1796304428089.jpg');
  const boxes = [
    { name: 'mango-sprite-1.png', left: 30, top: 125, width: 455, height: 345, clipCornerBR: true },
    { name: 'mango-sprite-2.png', left: 312, top: 290, width: 372, height: 480, clipCornerTL: true },
    { name: 'mango-sprite-3.png', left: 682, top: 265, width: 278, height: 530 },
  ];

  const sprites = [];
  for (const box of boxes) {
    const { data, info } = await sharp(srcPath)
      .extract({ left: box.left, top: box.top, width: box.width, height: box.height })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const rgba = Buffer.alloc(info.width * info.height * 4);
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 3;
        const j = (y * info.width + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];

        // Exclude neighboring mango corner overlap between sprite 1 and sprite 2
        if (box.clipCornerBR && x + y * 1.15 > info.width + 175) {
          rgba[j + 3] = 0;
          continue;
        }
        if (box.clipCornerTL && x + y < 165) {
          rgba[j + 3] = 0;
          continue;
        }

        // Cream studio backdrop & warm tan shadow always have r > g + 5,
        // while fresh raw green mango skin & stem have g >= r - 4 and strong green-minus-blue.
        const gMinusB = g - b;
        const rMinusG = r - g;
        const isCreamOrShadow =
          (r > 130 && rMinusG > 6) ||
          (r > 195 && g > 180 && b > 145);

        let alpha = 255;
        if (isCreamOrShadow) {
          alpha = 0;
        } else if (rMinusG > 0 && r > 125) {
          alpha = Math.round((1 - smoothstep(0, 6, rMinusG)) * 255);
        } else if (gMinusB < 26 && r > 145) {
          alpha = Math.round(smoothstep(12, 26, gMinusB) * 255);
        }

        rgba[j] = r;
        rgba[j + 1] = g;
        rgba[j + 2] = b;
        rgba[j + 3] = alpha;
      }
    }

    // Save trimmed high-res PNG
    const outPath = path.join(ASSETS_DIR, box.name);
    const trimmed = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
      .trim({ threshold: 12 })
      .png()
      .toBuffer({ resolveWithObject: true });

    await sharp(trimmed.data).toFile(outPath);
    sprites.push({
      path: outPath,
      width: trimmed.info.width,
      height: trimmed.info.height,
    });
  }
  return sprites;
}

/**
 * Extract hanging mango with stem, leaf & twine on transparent alpha
 * from s3_hanging_mango_1796304413382.jpg.
 */
async function extractHangingMango() {
  const srcPath = path.join(ARTIFACT_DIR, 's3_hanging_mango_1796304413382.jpg');
  const { data, info } = await sharp(srcPath).raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const si = (y * info.width + x) * 3;
      const di = (y * info.width + x) * 4;
      const r = data[si], g = data[si + 1], b = data[si + 2];

      // Background is pure crimson studio red (high R, very low G and B)
      const redDominance = r - Math.max(g, b);
      const isRedBg = r > 55 && g < 55 && b < 55 && redDominance > 42;
      let alpha = 255;
      if (isRedBg) {
        // Keep twine / stem edge soft
        alpha = Math.round((1 - smoothstep(42, 74, redDominance)) * 255);
      }

      // Despill red bounce on edge pixels
      if (alpha > 0 && alpha < 255) {
        rgba[di] = Math.round(Math.min(r, Math.max(g, b) + 18));
        rgba[di + 1] = g;
        rgba[di + 2] = b;
      } else {
        rgba[di] = r;
        rgba[di + 1] = g;
        rgba[di + 2] = b;
      }
      rgba[di + 3] = alpha;
    }
  }

  const outPath = path.join(ASSETS_DIR, 'hanging-mango.png');
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(672, 900)
    .png()
    .toFile(outPath);
}

/**
 * Blend two equal-size RGB buffers with weight t in [0, 1].
 */
function blendRGB(bufA, bufB, t) {
  const out = Buffer.allocUnsafe(bufA.length);
  const inv = 1 - t;
  for (let i = 0; i < bufA.length; i++) {
    out[i] = Math.round(bufA[i] * inv + bufB[i] * t);
  }
  return out;
}

/**
 * Composite an RGBA sprite onto an RGB canvas buffer at (cx, cy) with scale and rotation (radians).
 */
function blitSpriteRGB(destRGB, destW, destH, spriteRGBA, sw, sh, cx, cy, scale, angleRad, opacity = 1, redRimTint = false) {
  const cos = Math.cos(-angleRad);
  const sin = Math.sin(-angleRad);
  const invScale = 1 / scale;
  const halfDiag = Math.ceil(Math.sqrt(sw * sw + sh * sh) * scale * 0.52);

  const minX = Math.max(0, Math.floor(cx - halfDiag));
  const maxX = Math.min(destW - 1, Math.ceil(cx + halfDiag));
  const minY = Math.max(0, Math.floor(cy - halfDiag));
  const maxY = Math.min(destH - 1, Math.ceil(cy + halfDiag));

  for (let dy = minY; dy <= maxY; dy++) {
    const ry = (dy - cy) * invScale;
    for (let dx = minX; dx <= maxX; dx++) {
      const rx = (dx - cx) * invScale;
      const sx = rx * cos - ry * sin + sw * 0.5;
      const sy = rx * sin + ry * cos + sh * 0.5;

      if (sx < 0 || sx >= sw - 1 || sy < 0 || sy >= sh - 1) continue;

      const x0 = sx | 0;
      const y0 = sy | 0;
      const fx = sx - x0;
      const fy = sy - y0;

      const i00 = (y0 * sw + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + sw * 4;
      const i11 = i01 + 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const a = (spriteRGBA[i00 + 3] * w00 + spriteRGBA[i10 + 3] * w10 + spriteRGBA[i01 + 3] * w01 + spriteRGBA[i11 + 3] * w11) / 255 * opacity;
      if (a <= 0.01) continue;

      let sr = spriteRGBA[i00] * w00 + spriteRGBA[i10] * w10 + spriteRGBA[i01] * w01 + spriteRGBA[i11] * w11;
      let sg = spriteRGBA[i00 + 1] * w00 + spriteRGBA[i10 + 1] * w10 + spriteRGBA[i01 + 1] * w01 + spriteRGBA[i11 + 1] * w11;
      let sb = spriteRGBA[i00 + 2] * w00 + spriteRGBA[i10 + 2] * w10 + spriteRGBA[i01 + 2] * w01 + spriteRGBA[i11 + 2] * w11;

      if (redRimTint) {
        // Subtle warm studio red rim bounce so cream-shot mangoes belong in the #A8161A studio
        const edge = 1 - smoothstep(0.35, 0.98, a);
        sr = lerp(sr, Math.min(255, sr * 1.04 + 14), 0.35 + edge * 0.45);
        sg = lerp(sg, sg * 0.94, 0.35);
        sb = lerp(sb, sb * 0.88, 0.35);
      }

      const di = (dy * destW + dx) * 3;
      destRGB[di] = Math.round(lerp(destRGB[di], sr, a));
      destRGB[di + 1] = Math.round(lerp(destRGB[di + 1], sg, a));
      destRGB[di + 2] = Math.round(lerp(destRGB[di + 2], sb, a));
    }
  }
}

/**
 * Create soft-zoomed crop/scale buffer of an RGB image (center-weighted).
 */
function zoomRGB(srcRGB, w, h, scale, offsetY = 0) {
  if (Math.abs(scale - 1) < 0.001 && Math.abs(offsetY) < 0.5) return Buffer.from(srcRGB);
  const out = Buffer.allocUnsafe(w * h * 3);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const inv = 1 / scale;

  for (let y = 0; y < h; y++) {
    const sy = clamp((y - cy - offsetY) * inv + cy, 0, h - 1.001);
    const y0 = sy | 0;
    const fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = clamp((x - cx) * inv + cx, 0, w - 1.001);
      const x0 = sx | 0;
      const fx = sx - x0;

      const i00 = (y0 * w + x0) * 3;
      const i10 = i00 + 3;
      const i01 = i00 + w * 3;
      const i11 = i01 + 3;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const di = (y * w + x) * 3;
      out[di] = Math.round(srcRGB[i00] * w00 + srcRGB[i10] * w10 + srcRGB[i01] * w01 + srcRGB[i11] * w11);
      out[di + 1] = Math.round(srcRGB[i00 + 1] * w00 + srcRGB[i10 + 1] * w10 + srcRGB[i01 + 1] * w01 + srcRGB[i11 + 1] * w11);
      out[di + 2] = Math.round(srcRGB[i00 + 2] * w00 + srcRGB[i10 + 2] * w10 + srcRGB[i01 + 2] * w01 + srcRGB[i11 + 2] * w11);
    }
  }
  return out;
}

/**
 * Generate Section 2 (96 frames, 1280x720 WebP):
 * Picked green (crate + leaping mangoes) -> Cut fresh (mid-air slices -> cubes pile) -> Spiced and oiled (dynamic spice & oil pour -> coated)
 */
async function buildProcessFrames(spritesRaw) {
  const W = 1280, H = 720;

  const crateRed = await loadCalibratedRed('s2_crate_red_1796304423301.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.62, rx: W * 0.42, ry: H * 0.34
  }, { preserveDarkSubject: true });

  const midairSlice = await loadCalibratedRed('s2_midair_slice_1796304422457.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.5, rx: W * 0.42, ry: H * 0.42
  });

  const cubesPile = await loadCalibratedRed('s2_cubes_pile_1796304426126.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.60, rx: W * 0.38, ry: H * 0.34
  }, { preserveDarkSubject: true });

  const cubesSeasoned = await loadCalibratedRed('s2_cubes_seasoned_1796304496838.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.52, rx: W * 0.44, ry: H * 0.46
  }, { preserveDarkSubject: true });

  // Pre-build 3 flying mango trajectories
  const flyers = [
    { spriteIdx: 0, x0: 480, y0: 360, vx: -140, vy: -520, rot0: -0.3, vRot: 2.8, scale: 0.46, delay: 0.08 },
    { spriteIdx: 1, x0: 640, y0: 340, vx: 35, vy: -610, rot0: 0.2, vRot: -2.2, scale: 0.44, delay: 0.0 },
    { spriteIdx: 2, x0: 810, y0: 370, vx: 155, vy: -500, rot0: 0.45, vRot: 3.1, scale: 0.42, delay: 0.14 },
  ];

  const TOTAL = 96;
  for (let f = 0; f < TOTAL; f++) {
    const p = f / (TOTAL - 1);
    let frame;

    if (p < 0.31) {
      // Clip 1: Crate + Mangoes leaping upward (0.00 -> 0.31)
      const local = p / 0.31;
      const zoom = 1 + smoothstep(0.15, 1.0, local) * 0.05;
      frame = zoomRGB(crateRed, W, H, zoom, smoothstep(0.2, 1.0, local) * 42);

      // Draw leaping mangoes once local > 0.12
      if (local > 0.08) {
        for (const fl of flyers) {
          const t = Math.max(0, (local - 0.08 - fl.delay) / 0.85);
          if (t <= 0) continue;
          const x = fl.x0 + fl.vx * t;
          const y = fl.y0 + fl.vy * t + 140 * t * t; // upward leap with gravity
          const rot = fl.rot0 + fl.vRot * t;
          const sc = fl.scale * (1 + t * 0.18);
          const op = smoothstep(0, 0.15, t) * (1 - smoothstep(0.82, 1.0, local));
          const sp = spritesRaw[fl.spriteIdx];
          blitSpriteRGB(frame, W, H, sp.data, sp.w, sp.h, x, y, sc, rot, op, true);
        }
      }

      // Cross-dissolve into midairSlice near end of Clip 1 (0.24 -> 0.31)
      if (p > 0.23) {
        const d = smoothstep(0.23, 0.31, p);
        const sliceIn = zoomRGB(midairSlice, W, H, 0.94 + d * 0.06, -24 * (1 - d));
        frame = blendRGB(frame, sliceIn, d);
      }
    } else if (p < 0.60) {
      // Clip 2: Mid-air sliced mango cubes -> falling downward into cubes pile (0.31 -> 0.60)
      const local = (p - 0.31) / 0.29;
      if (local < 0.48) {
        const t = local / 0.48;
        const sc = 1.0 + Math.sin(t * Math.PI * 0.6) * 0.04;
        const fallY = smoothstep(0.25, 1.0, t) * 76;
        frame = zoomRGB(midairSlice, W, H, sc, fallY);
      } else {
        // Short photographic dissolve from falling slice into landing cubes pile + settle bounce
        const t = (local - 0.48) / 0.52;
        const d = smoothstep(0.0, 0.42, t);
        const dropSlice = zoomRGB(midairSlice, W, H, 1.02, 76 + t * 90);
        // Subtle squash-settle on landing pile
        const settleOffset = (1 - smoothstep(0.15, 0.7, t)) * -18;
        const landedPile = zoomRGB(cubesPile, W, H, 1 + (1 - d) * 0.02, settleOffset);
        frame = blendRGB(dropSlice, landedPile, d);
      }
    } else {
      // Clip 3: Pile of green cubes -> Chilli powder, salt, mustard seeds & golden oil pouring from top -> Coated (0.60 -> 1.00)
      const local = (p - 0.60) / 0.40;
      frame = Buffer.from(cubesPile);

      if (local > 0.06) {
        // Descending spice & oil pour curtain + spice coating blend
        const pourProgress = smoothstep(0.06, 0.68, local);
        const coatProgress = smoothstep(0.32, 0.95, local);
        const wipeY = pourProgress * (H * 1.15);

        for (let y = 0; y < H; y++) {
          // Top falling stream arrives earlier than bottom; cubes coat gradually
          const curtain = 1 - smoothstep(wipeY - 140, wipeY + 35, y);
          // Also boost saturation & richness slightly at end
          const rowWeight = y < H * 0.36 ? curtain : Math.max(curtain * 0.65, coatProgress);
          if (rowWeight <= 0.002) continue;

          const rowStart = y * W * 3;
          const rowEnd = rowStart + W * 3;
          for (let i = rowStart; i < rowEnd; i += 3) {
            const sr = cubesSeasoned[i];
            const sg = cubesSeasoned[i + 1];
            const sb = cubesSeasoned[i + 2];
            // Keep falling stream bright against red backdrop, blend cube coating smoothly
            frame[i] = Math.round(lerp(frame[i], sr, rowWeight));
            frame[i + 1] = Math.round(lerp(frame[i + 1], sg, rowWeight));
            frame[i + 2] = Math.round(lerp(frame[i + 2], sb, rowWeight));
          }
        }
      }
    }

    const outPath = path.join(PROCESS_DIR, `${String(f).padStart(4, '0')}.webp`);
    await sharp(frame, { raw: { width: W, height: H, channels: 3 } })
      .webp({ quality: 84 })
      .toFile(outPath);
    if ((f + 1) % 24 === 0) console.log(`  process frames: ${f + 1}/${TOTAL}`);
  }
  return TOTAL;
}

/**
 * Create a photorealistic brushed-gold screw lid buffer matching the jar width & studio lighting
 * (left & right softbox specular bands, warm #F2B53A / champagne gold metallic tones, knurled rim).
 */
async function createGoldLidRGBA(lidWidth, lidHeight) {
  // Render via clean high-res SVG gradient + fine vertical brushed metallic shading
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${lidWidth}" height="${lidHeight}" viewBox="0 0 ${lidWidth} ${lidHeight}">
    <defs>
      <linearGradient id="goldBody" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#8A5E14"/>
        <stop offset="8%" stop-color="#E7B94B"/>
        <stop offset="16%" stop-color="#FFF0BA"/>
        <stop offset="25%" stop-color="#C9922B"/>
        <stop offset="48%" stop-color="#E4B347"/>
        <stop offset="72%" stop-color="#B07A1D"/>
        <stop offset="85%" stop-color="#F8DA85"/>
        <stop offset="93%" stop-color="#D49C33"/>
        <stop offset="100%" stop-color="#764F0E"/>
      </linearGradient>
      <linearGradient id="goldTop" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#B88324"/>
        <stop offset="22%" stop-color="#FCE49B"/>
        <stop offset="52%" stop-color="#EAB949"/>
        <stop offset="82%" stop-color="#FFF2C4"/>
        <stop offset="100%" stop-color="#9A6B19"/>
      </linearGradient>
      <linearGradient id="goldSheen" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="rgba(255,255,255,0.45)"/>
        <stop offset="22%" stop-color="rgba(255,255,255,0.06)"/>
        <stop offset="78%" stop-color="rgba(0,0,0,0.05)"/>
        <stop offset="100%" stop-color="rgba(40,18,0,0.42)"/>
      </linearGradient>
    </defs>
    <!-- Top bevel -->
    <rect x="6" y="4" width="${lidWidth - 12}" height="18" rx="9" fill="url(#goldTop)"/>
    <!-- Main cylindrical screw cap -->
    <rect x="2" y="12" width="${lidWidth - 4}" height="${lidHeight - 16}" rx="10" fill="url(#goldBody)"/>
    <!-- Vertical lighting sheen -->
    <rect x="2" y="12" width="${lidWidth - 4}" height="${lidHeight - 16}" rx="10" fill="url(#goldSheen)"/>
    <!-- Top rim highlight -->
    <rect x="14" y="8" width="${lidWidth - 28}" height="3" rx="1.5" fill="rgba(255,252,235,0.75)"/>
    <!-- Subtle bottom bead lip -->
    <rect x="0" y="${lidHeight - 13}" width="${lidWidth}" height="9" rx="4.5" fill="url(#goldBody)"/>
    <rect x="0" y="${lidHeight - 13}" width="${lidWidth}" height="9" rx="4.5" fill="url(#goldSheen)"/>
  </svg>`;

  return sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

/**
 * Generate Section 3 (72 frames, 672x900 WebP):
 * Empty clear glass jar -> Thick oily red mango pickle fills up with oil meniscus -> Gold lid descends & seals
 */
async function buildJarFrames() {
  const W = 672, H = 900; // exact 3:4 aspect scaled from 896x1200 (0.75x)

  const jarEmpty = await loadCalibratedRed('s3_jar_empty_1796304430005.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.56, rx: W * 0.36, ry: H * 0.38
  }, { preserveDarkSubject: true });

  const jarFull = await loadCalibratedRed('s3_jar_half_full_1796304560146.jpg', W, H, {
    cx: W * 0.5, cy: H * 0.56, rx: W * 0.36, ry: H * 0.38
  }, { preserveDarkSubject: true });

  // Scaled coordinates (0.75 * original 896x1200):
  // Rim top: ~290, Jar neck bottom / shoulder: ~375, Current pickle top: ~424, Interior bottom: ~746
  const cavityLeft = Math.round(236 * 0.75);  // 177
  const cavityRight = Math.round(658 * 0.75); // 494
  const cavityBottom = Math.round(1015 * 0.75); // 761
  const naturalFillTop = Math.round(560 * 0.75); // 420 (top of oil meniscus in s3_jar_half_full)
  const shoulderTop = Math.round(496 * 0.75); // 372 (full up to shoulder)

  // Build a seamless full-shoulder pickle image using interior pickle texture strictly below the original meniscus
  // (y = 465..565) so there is zero double-meniscus artifact, while preserving curved glass highlights.
  const jarShoulderFull = Buffer.from(jarFull);
  for (let y = shoulderTop; y < naturalFillTop + 56; y++) {
    const srcY = naturalFillTop + 46 + ((y - shoulderTop) % 92);
    for (let x = cavityLeft + 6; x < cavityRight - 6; x++) {
      const di = (y * W + x) * 3;
      const si = (srcY * W + x) * 3;
      const edgeDist = Math.min(x - (cavityLeft + 6), (cavityRight - 6) - x);
      const edgeMask = smoothstep(0, 12, edgeDist);
      const topMask = smoothstep(shoulderTop - 2, shoulderTop + 10, y);
      const blend = edgeMask * topMask * (1 - smoothstep(naturalFillTop + 26, naturalFillTop + 56, y));
      const highlight = Math.max(0, (jarEmpty[di + 1] + jarEmpty[di + 2]) * 0.5 - 35) / 220;
      const pr = clamp(jarFull[si] + highlight * 95);
      const pg = clamp(jarFull[si + 1] + highlight * 95);
      const pb = clamp(jarFull[si + 2] + highlight * 95);
      jarShoulderFull[di] = Math.round(lerp(jarShoulderFull[di], pr, blend));
      jarShoulderFull[di + 1] = Math.round(lerp(jarShoulderFull[di + 1], pg, blend));
      jarShoulderFull[di + 2] = Math.round(lerp(jarShoulderFull[di + 2], pb, blend));
    }
  }

  // Brushed gold screw lid sized cleanly to jar threads (rim width ~ 390*0.75 = 293px -> lid 312x78)
  const lidW = 314, lidH = 82;
  const lid = await createGoldLidRGBA(lidW, lidH);

  const TOTAL = 72;
  for (let f = 0; f < TOTAL; f++) {
    const p = f / (TOTAL - 1);
    const frame = Buffer.from(jarEmpty);

    // Fill progress: 0.0 -> 0.70
    const fillP = smoothstep(0.04, 0.70, p);
    const fillY = lerp(cavityBottom + 6, shoulderTop + 4, fillP);

    if (fillP > 0.005) {
      // Composite rising pickle inside the rounded glass cavity
      for (let y = Math.max(shoulderTop - 6, Math.floor(fillY - 8)); y <= cavityBottom; y++) {
        // Taper inward at the rounded glass heel and upper shoulder so zero pixels spill outside glass walls
        const bottomInset = y > 690 ? Math.pow((y - 690) / (cavityBottom - 690), 2) * 34 : 0;
        const topInset = y < 405 ? Math.pow((405 - y) / (405 - shoulderTop + 6), 2) * 16 : 0;
        const rowLeft = Math.round(cavityLeft + 4 + bottomInset + topInset);
        const rowRight = Math.round(cavityRight - 4 - bottomInset - topInset);

        for (let x = rowLeft; x <= rowRight; x++) {
          // Slight curved meniscus (edges slightly higher by ~3px)
          const nx = (x - (cavityLeft + cavityRight) * 0.5) / ((cavityRight - cavityLeft) * 0.5);
          const meniscusY = fillY - (1 - nx * nx * 0.8) * 3;
          const fillAlpha = smoothstep(meniscusY - 3, meniscusY + 7, y);
          if (fillAlpha <= 0.01) continue;

          const i = (y * W + x) * 3;
          let pr = jarShoulderFull[i];
          let pg = jarShoulderFull[i + 1];
          let pb = jarShoulderFull[i + 2];

          // Glistening golden sesame-oil meniscus rim right at the rising top surface
          const rimBand = Math.exp(-Math.pow((y - (meniscusY + 5)) / 5.5, 2));
          if (rimBand > 0.05) {
            pr = clamp(pr + rimBand * 52);
            pg = clamp(pg + rimBand * 36);
            pb = clamp(pb + rimBand * 8);
          }

          frame[i] = Math.round(lerp(frame[i], pr, fillAlpha));
          frame[i + 1] = Math.round(lerp(frame[i + 1], pg, fillAlpha));
          frame[i + 2] = Math.round(lerp(frame[i + 2], pb, fillAlpha));
        }
      }

      // Subtle glossy red-gold pickle/oil pour stream entering open rim while filling (0.06 -> 0.65)
      const streamOp = smoothstep(0.04, 0.14, p) * (1 - smoothstep(0.58, 0.68, p));
      if (streamOp > 0.01) {
        const streamTop = Math.round(smoothstep(0.04, 0.12, p) * 0);
        const streamBottom = Math.min(cavityBottom, Math.round(fillY + 12));
        const cx = W * 0.5 + Math.sin(p * 24) * 3;
        for (let y = streamTop; y < streamBottom; y++) {
          const wobble = Math.sin(y * 0.035 - p * 42) * 2.5;
          const halfW = 10 + Math.sin(y * 0.02 + p * 18) * 2.2;
          for (let x = Math.floor(cx + wobble - halfW - 3); x <= Math.ceil(cx + wobble + halfW + 3); x++) {
            if (x < 0 || x >= W) continue;
            const d = Math.abs(x - (cx + wobble));
            const a = (1 - smoothstep(halfW - 2, halfW + 2, d)) * streamOp * 0.92;
            if (a <= 0.02) continue;
            const i = (y * W + x) * 3;
            // Rich oily chilli-gold stream color with central specular highlight
            const spec = Math.exp(-Math.pow((d + 2.5) / 3.0, 2));
            const sr = clamp(185 + spec * 65);
            const sg = clamp(54 + spec * 125);
            const sb = clamp(12 + spec * 45);
            frame[i] = Math.round(lerp(frame[i], sr, a));
            frame[i + 1] = Math.round(lerp(frame[i + 1], sg, a));
            frame[i + 2] = Math.round(lerp(frame[i + 2], sb, a));
          }
        }
      }
    }

    // Gold lid descends and seals onto jar neck: 0.68 -> 1.00
    if (p > 0.66) {
      const lidT = smoothstep(0.66, 0.96, p);
      // Target seated Y: covers glass threads from y = 278 down to 360
      const targetLidCenterY = 319;
      const startLidCenterY = -60;
      const lidCenterY = lerp(startLidCenterY, targetLidCenterY, lidT);
      const lidCenterX = W * 0.5;
      const lidOp = smoothstep(0.66, 0.74, p);

      // Subtle downward ambient contact shadow on the glass shoulder as lid approaches
      if (lidT > 0.5) {
        const shOp = smoothstep(0.5, 1.0, lidT) * 0.42;
        const shY0 = Math.round(lidCenterY + lidH * 0.5);
        for (let y = shY0; y < Math.min(H, shY0 + 18); y++) {
          const falloff = (1 - (y - shY0) / 18) * shOp;
          for (let x = cavityLeft + 10; x < cavityRight - 10; x++) {
            const i = (y * W + x) * 3;
            frame[i] = Math.round(frame[i] * (1 - falloff));
            frame[i + 1] = Math.round(frame[i + 1] * (1 - falloff));
            frame[i + 2] = Math.round(frame[i + 2] * (1 - falloff));
          }
        }
      }

      blitSpriteRGB(
        frame,
        W,
        H,
        lid.data,
        lid.info.width,
        lid.info.height,
        lidCenterX,
        lidCenterY,
        1.0,
        0,
        lidOp,
        false
      );
    }

    const outPath = path.join(JAR_DIR, `${String(f).padStart(4, '0')}.webp`);
    await sharp(frame, { raw: { width: W, height: H, channels: 3 } })
      .webp({ quality: 86 })
      .toFile(outPath);
    if ((f + 1) % 24 === 0) console.log(`  jar frames: ${f + 1}/${TOTAL}`);
  }
  return TOTAL;
}

async function main() {
  console.log('1/4 Extracting mango sprites & hanging mango...');
  const spritesInfo = await extractMangoSprites();
  await extractHangingMango();

  // Load sprites raw RGBA in memory for compositing
  const spritesRaw = [];
  for (const sp of spritesInfo) {
    const { data, info } = await sharp(sp.path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    spritesRaw.push({ data, w: info.width, h: info.height });
  }

  console.log('2/4 Grading Intro studio textures & foreground occlusion cutouts...');
  const W = 1280, H = 720;

  // Close-up crate (keep full frame, resize cleanly to 1280x720)
  await sharp(path.join(ARTIFACT_DIR, 'crate_closeup_1796304395854.jpg'))
    .resize(W, H, { fit: 'cover' })
    .webp({ quality: 86 })
    .toFile(path.join(ASSETS_DIR, 'crate-closeup.webp'));

  const crateEmptyRGB = await loadCalibratedCream('crate_empty_1796304415558.jpg', W, H);
  await sharp(crateEmptyRGB, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 88 })
    .toFile(path.join(ASSETS_DIR, 'crate-empty.webp'));

  const crateFilledRGB = await loadCalibratedCream('crate_filled_raw_green_mangoes_1796304492789.jpg', W, H);
  await sharp(crateFilledRGB, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 88 })
    .toFile(path.join(ASSETS_DIR, 'crate-filled.webp'));

  // Front crate wall cutout (y >= 306 in 1280x720 space) so dropping mangoes drop BEHIND the front crate wall!
  const crateFrontRGBA = extractCreamForegroundRGBA(crateEmptyRGB, W, H, Math.round(326 * (H / 768)));
  await sharp(crateFrontRGBA, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toFile(path.join(ASSETS_DIR, 'crate-front-rim.png'));

  // Full filled crate + mangoes cutout so huge "Mango Pickle" title rises BEHIND the fruit!
  const crateFilledRGBA = extractCreamForegroundRGBA(crateFilledRGB, W, H, 0);
  await sharp(crateFilledRGBA, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toFile(path.join(ASSETS_DIR, 'crate-filled-fg.png'));

  console.log('3/4 Building Section 2 process frame sequence (96 WebP frames)...');
  const processCount = await buildProcessFrames(spritesRaw);

  console.log('4/4 Building Section 3 jar fill + gold seal sequence (72 WebP frames)...');
  const jarCount = await buildJarFrames();

  const manifest = {
    process: { count: processCount, width: 1280, height: 720, pattern: '/frames/process/{index}.webp' },
    jar: { count: jarCount, width: 672, height: 900, pattern: '/frames/jar/{index}.webp' },
  };
  fs.writeFileSync(path.join(PUBLIC_DIR, 'frames', 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Done! Generated assets and frames:', manifest);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
