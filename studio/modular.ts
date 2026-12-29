import { BoxGeometry, type Group, PlaneGeometry, Shape } from 'three';
import type { Look } from '../src/world/look.ts';
import { chrome } from './cast/instruments.ts';
import { plain } from './cast/people.ts';
import { Q } from './kit.ts';
import type { P3 } from './sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, piece, pill, rod } from './sculpt/shapes.ts';

const lamp = (color: string, glow = 4, react?: Look['react'], phase = 0): Look => ({ kind: 'lamp', color, glow, rough: 0.3, react, phase });

export type Part = 'knobs' | 'jacks' | 'faders' | 'screen' | 'steps' | 'blank' | 'vents' | 'dial';

/** One synthesizer module, `w` by `h`, looking to +Z, with the lower left corner at the origin. Returns its sockets. */
export function moduleFace(w: number, h: number, part: Part, face: Look, accent: string, rnd: () => number, sockets: P3[], detail = true): Group {
  const it = group();
  const D = 0.12;
  it.add(piece(detail ? fine(block(w - 0.02, h - 0.02, D, 0.02, 1), 0.6) : new PlaneGeometry(w - 0.02, h - 0.02).translate(0, 0, D / 2), face, [w / 2, h / 2, -D / 2]));
  if (detail) for (const [x, y] of [[0.07, h - 0.06], [w - 0.07, 0.06]]) it.add(piece(rod(0.024, 0.03, 5), chrome, [x, y, 0], [Q, 0, 0]));
  const dark = plain('#20242B', 0.4);
  const knob = (x: number, y: number, r: number, look: Look) => {
    it.add(piece(pill(r, r * 0.85, 0.22, detail ? 16 : 9, r * 0.84), look, [x, y, 0], [Q, 0, 0]));
    const a = rnd() * 5 - 2.5;
    it.add(piece(new BoxGeometry(r * 0.16, r * 0.66, r * 0.1), plain('#FFFFFF', 0.5), [x + Math.sin(a) * r * 0.4, y + Math.cos(a) * r * 0.4, r * 0.86], [0, 0, -a]));
  };
  const jack = (x: number, y: number, r = 0.05) => {
    it.add(piece(hoop(r, r * 0.36, 9), chrome, [x, y, 0.008]));
    it.add(piece(rod(r * 0.72, 0.012, 7), plain('#0E1013', 0.7), [x, y, 0.002], [Q, 0, 0]));
    sockets.push([x, y, 0.03]);
  };
  const led = (x: number, y: number, color: string, on = true, r = 0.022) => it.add(piece(ball(r, 6), on ? lamp(color, 5, 'led', rnd()) : plain('#6B5A55', 0.3), [x, y, 0.006]));
  const cols = Math.max(1, Math.round(w / 0.42));
  const rows = Math.max(1, Math.round((h - 0.3) / 0.46));
  const cx = (c: number, n = cols) => (w * (c + 0.5)) / n;
  if (part === 'knobs') {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const y = h - 0.32 - r * 0.46;
      if (r === rows - 1) jack(cx(c), y);
      else { knob(cx(c), y, r === 0 ? 0.135 : 0.1, r === 0 ? plain(accent, 0.38) : dark); led(cx(c), y + 0.2, '#FFB347', rnd() > 0.35); }
    }
  } else if (part === 'jacks') {
    for (let r = 0; r < rows + 1; r++) for (let c = 0; c < cols + 1; c++) jack(cx(c, cols + 1), h - 0.22 - (r * (h - 0.4)) / Math.max(1, rows));
  } else if (part === 'faders') {
    const n = Math.max(3, Math.round(w / 0.2));
    for (let c = 0; c < n; c++) {
      const x = cx(c, n);
      it.add(piece(block(0.03, h - 0.5, 0.012, 0.005, 1), dark, [x, h / 2, 0.002]));
      const y = h / 2 + (0.5 - rnd()) * (h - 0.75) * 0.9;
      it.add(piece(block(0.12, 0.09, 0.09, 0.02), c % 3 === 0 ? plain(accent, 0.4) : plain('#F3F5F2', 0.4), [x, y, 0.045]));
      led(x, h - 0.13, accent, rnd() > 0.3, 0.018);
    }
  } else if (part === 'screen') {
    const [sw, sh] = [w - 0.24, h * 0.52];
    it.add(piece(block(sw + 0.06, sh + 0.06, 0.03, 0.03), dark, [w / 2, h - 0.16 - sh / 2, 0.005]));
    it.add(piece(block(sw, sh, 0.02, 0.02), { kind: 'lamp', color: '#173A5E', glow: 0.7, rough: 0.12 }, [w / 2, h - 0.16 - sh / 2, 0.016]));
    // A wave that is halfway to becoming steps.
    const points: P3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const v = Math.sin(t * Math.PI * 4);
      points.push([w / 2 + (t - 0.5) * sw * 0.86, h - 0.16 - sh / 2 + (t > 0.5 ? Math.round(v * 2.5) / 2.5 : v) * sh * 0.32, 0.034]);
    }
    it.add(piece(hose(points, 0.011, 60, 4), lamp('#7FE0FF', 4)));
    for (let c = 0; c < cols; c++) knob(cx(c), h * 0.17 + 0.03, 0.085, c === 0 ? plain(accent, 0.38) : dark);
  } else if (part === 'steps') {
    const n = Math.max(4, Math.round(w / 0.24));
    for (let r = 0; r < Math.max(1, Math.floor((h - 0.2) / 0.27)); r++) for (let c = 0; c < n; c++) {
      const on = rnd() > 0.72;
      it.add(piece(detail ? block(0.15, 0.15, 0.06, 0.03) : new BoxGeometry(0.15, 0.15, 0.06), on ? lamp('#FFC98A', 1.3, 'led', rnd()) : plain('#F3F5F2', 0.45), [cx(c, n), h - 0.24 - r * 0.27, 0.028]));
    }
  } else if (part === 'vents') {
    for (let y = 0.2; y < h - 0.15; y += 0.13) it.add(piece(new BoxGeometry(w - 0.3, 0.045, 0.02), dark, [w / 2, y, 0]));
  } else if (part === 'dial') {
    const r = Math.min(w, h) * 0.3;
    knob(w / 2, h * 0.56, r, plain(accent, 0.35));
    for (let i = 0; i < 11; i++) { const a = -2.4 + i * 0.48; led(w / 2 + Math.sin(a) * r * 1.35, h * 0.56 + Math.cos(a) * r * 1.35, '#FFB061', i < 7, 0.024); }
  }
  return it;
}

/** A building: a rack full of modules in front, with its frame and its roof. */
export function tower(w: number, h: number, d: number, tones: [string, string, string], rnd: () => number, sockets: P3[], at: P3, turn = 0, detail = true): Group {
  const it = group(at);
  it.rotation.y = turn;
  const [skin, faceA, accent] = tones;
  const shell = plain(skin, 0.5);
  it.add(piece(fine(block(w, h, d, 0.05, 1), 0.8), shell, [0, h / 2, -d / 2]));
  const rail = plain('#2A2F38', 0.45);
  for (const s of [-1, 1]) it.add(piece(fine(block(0.1, h + 0.12, 0.16, 0.03, 1), 0.8), rail, [s * (w / 2 + 0.0), h / 2, 0.04]));
  it.add(piece(fine(block(w + 0.24, 0.12, d + 0.24, 0.04, 1), 0.8), rail, [0, h + 0.05, -d / 2]));
  const parts: Part[] = ['knobs', 'jacks', 'faders', 'screen', 'steps', 'vents', 'dial', 'knobs', 'steps'];
  let y = 0.06;
  while (y < h - 0.5) {
    const mh = Math.min(h - y - 0.04, [0.78, 1.02, 1.28][Math.floor(rnd() * 3)]);
    let x = -w / 2 + 0.06;
    while (x < w / 2 - 0.2) {
      let mw = Math.min(w / 2 - 0.06 - x, [0.62, 0.86, 1.2][Math.floor(rnd() * 3)]);
      if (w / 2 - 0.06 - x - mw < 0.45) mw = w / 2 - 0.06 - x;
      const mine: P3[] = [];
      const face = plain(rnd() > 0.72 ? accent : rnd() > 0.5 ? faceA : '#F3EEDF', 0.5);
      const m = moduleFace(mw, mh, detail ? parts[Math.floor(rnd() * parts.length)] : (['steps', 'vents', 'steps', 'dial'] as Part[])[Math.floor(rnd() * 4)], face, face.color === accent ? '#F3F5F2' : accent, rnd, mine, detail);
      m.position.set(x, y, 0.1);
      it.add(m);
      it.updateMatrixWorld(true);
      for (const p of mine) sockets.push(m.localToWorld(m.position.clone().set(...p)).toArray() as P3);
      x += mw;
    }
    y += mh;
  }
  // Roof: an antenna that is a microphone stand, or a couple of tubes.
  if (rnd() > 0.45) {
    const x = (rnd() - 0.5) * w * 0.5;
    it.add(piece(rod(0.025, 1.1, 10), chrome, [x, h + 0.6, -d / 2]), piece(pill(0.16, 0.05, 0.4, 24), rail, [x, h + 0.1, -d / 2]), piece(ball(0.1, 18), { kind: 'grille', color: '#D8DADF', color2: '#6B7078', rough: 0.4, scale: 40 }, [x, h + 1.2, -d / 2]));
  } else for (const x of [-0.2, 0.12, 0.44]) {
    it.add(piece(pill(0.11, 0.09, 0.3, 18), rail, [x * w * 0.6, h + 0.1, -d / 2]));
    it.add(piece(pill(0.085, 0.36, 0.9, 18), lamp('#FFB061', 1.5), [x * w * 0.6, h + 0.18, -d / 2]));
  }
  return it;
}

export function hexagon(R: number): Shape {
  const s = new Shape();
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
  return s;
}

