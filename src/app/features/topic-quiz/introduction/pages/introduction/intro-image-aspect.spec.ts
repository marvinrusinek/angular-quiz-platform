import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

import {
  INTRO_IMAGE_DIMENSIONS,
  INTRO_PADDED_IMAGE_BOX,
  introImageAspectRatio,
  introImageCanvasRatio,
  introImageIsPadded
} from './intro-image-aspect';

const IMAGES = join(process.cwd(), 'src', 'assets', 'images');

/** Intrinsic size of a .webp (VP8 / VP8L / VP8X) or an .svg (viewBox). */
function sizeOf(file: string): [number, number] | null {
  const b = readFileSync(join(IMAGES, file));
  if (file.endsWith('.svg')) {
    const vb = /viewBox="([\d.\s-]+)"/.exec(b.toString('utf8'));
    if (!vb) return null;
    const p = vb[1].trim().split(/\s+/).map(Number);
    return [p[2], p[3]];
  }
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X')
    return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8 ')
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') {
    const v = b.readUInt32LE(21);
    return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
  }
  return null;
}

describe('intro image aspect table', () => {
  it('matches the real dimensions of every listed image file', () => {
    for (const [file, dims] of Object.entries(INTRO_IMAGE_DIMENSIONS)) {
      expect({ file, size: sizeOf(file) }).toEqual({ file, size: [...dims] });
    }
  });

  it('lists every topic image the quiz catalog uses', () => {
    const catalog = readFileSync(
      join(
        process.cwd(),
        'src',
        'app',
        'shared',
        'data',
        'quiz-catalog-metadata.ts'
      ),
      'utf8'
    );
    const used = [
      ...catalog.matchAll(/image:\s*'assets\/images\/([^']+)'/g)
    ].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(0);
    for (const file of used)
      expect(Object.keys(INTRO_IMAGE_DIMENSIONS)).toContain(file);
    expect(readdirSync(IMAGES)).toEqual(expect.arrayContaining(used));
  });

  it('gives padded landscape artwork a landscape file but its own (unpadded) shape as the narrow-screen box', () => {
    expect(INTRO_IMAGE_DIMENSIONS['typescript.webp']).toEqual([893, 603]);
    expect(introImageAspectRatio('assets/images/typescript.webp')).toBe(
      '599 / 603'
    );
    expect(introImageIsPadded('assets/images/typescript.webp')).toBe(true);
    expect(introImageIsPadded('assets/images/pipes.svg')).toBe(false);
    // the padded file is the unpadded artwork centred on a canvas as wide as the desktop 400:270 box
    const [fileW, fileH] = INTRO_IMAGE_DIMENSIONS['typescript.webp'];
    expect(Math.abs(fileW / fileH - 400 / 270)).toBeLessThan(0.01);
    expect(INTRO_PADDED_IMAGE_BOX['typescript.webp'][1]).toBe(fileH);
  });

  it('returns the CSS aspect-ratio for a URL, and the 400:270 placeholder box for an unknown or empty one', () => {
    expect(introImageAspectRatio('assets/images/angular-cli.webp')).toBe(
      '880 / 491'
    );
    expect(
      introImageAspectRatio('https://x.test/assets/images/pipes.svg?v=2')
    ).toBe('600 / 340');
    expect(introImageAspectRatio('assets/images/brand-new.webp')).toBe(
      '400 / 270'
    );
    expect(introImageAspectRatio('')).toBe('400 / 270');
    expect(introImageAspectRatio(null)).toBe('400 / 270');
  });

  it('introImageCanvasRatio is the whole image width / height as a number (padding included), and the 400:270 ratio for an unknown or empty URL', () => {
    expect(introImageCanvasRatio('assets/images/dependency-injection.webp')).toBeCloseTo(880 / 382, 3);
    expect(introImageCanvasRatio('assets/images/typescript.webp')).toBeCloseTo(893 / 603, 3); // the padded canvas, not the 599:603 artwork
    expect(introImageCanvasRatio('https://x.test/assets/images/pipes.svg?v=2')).toBeCloseTo(600 / 340, 3);
    expect(introImageCanvasRatio('assets/images/brand-new.webp')).toBeCloseTo(400 / 270, 3);
    expect(introImageCanvasRatio('')).toBeCloseTo(400 / 270, 3);
    expect(introImageCanvasRatio(null)).toBeCloseTo(400 / 270, 3);
    expect(typeof introImageCanvasRatio('assets/images/forms.webp')).toBe('number');
  });
  it('every table entry yields a ratio the wide-screen box can use (positive, finite)', () => {
    for (const file of Object.keys(INTRO_IMAGE_DIMENSIONS)) {
      const r = introImageCanvasRatio('assets/images/' + file);
      expect(Number.isFinite(r) && r > 0).toBe(true);
    }
  });
});
