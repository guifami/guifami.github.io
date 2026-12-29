import { readFileSync } from 'node:fs';
// @ts-expect-error: jsdom comes with the tests, without types.
import { JSDOM } from 'jsdom';
import { type Group, Path, Shape, type Vector2 } from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { BRANDS, type BrandId } from '../src/app/domain/brands.ts';
import type { Look } from '../src/world/look.ts';
import { word } from './kit.ts';
import { group, piece, simple, slab } from './sculpt/shapes.ts';

/** The marks of the places where he worked and studied, cut out of the same files that the page shows. */
const read = (id: BrandId) => {
  globalThis.DOMParser ??= new JSDOM().window.DOMParser;
  const text = readFileSync(new URL(`../public/logos/${id}.svg`, import.meta.url), 'utf8');
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(text)![1].split(' ').map(Number);
  return { x, y, w, h, paths: new SVGLoader().parse(text).paths };
};

/** A mark as tall as `h`, standing on the ground and centred. `skip` leaves out the first layers of the drawing.
 *  With the mark switched off in `BRANDS`, the sign has the name instead, in the letters of the site. */
export function logo(id: BrandId, h: number, look: Look, { depth = 0.12, skip = 0 } = {}): Group {
  if (!BRANDS[id].shown) return word(BRANDS[id].name, Math.min(h, 0.8) * 0.8, look, { depth });
  const it = read(id);
  const k = h / it.h;
  const place = (p: Vector2) => p.clone().set((p.x - it.x - it.w / 2) * k, (it.y + it.h - p.y) * k);
  const cut = (points: Vector2[]) => simple(points.map(place), h * 0.0016);
  const all = group();
  for (const path of it.paths.slice(skip)) {
    const shapes = path.toShapes().map((shape) => {
      const { shape: outer, holes } = shape.extractPoints(8);
      const flat = new Shape(cut(outer));
      flat.holes.push(...holes.map((hole) => new Path(cut(hole))));
      return flat;
    });
    all.add(piece(slab(shapes, depth, Math.min(0.018, h * 0.008), 1, 1), look));
  }
  all.userData.width = it.w * k;
  return all;
}
