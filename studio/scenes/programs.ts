import { BoxGeometry, type Group, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { SCREENS, SCREEN_FLOOR as F } from '../../src/app/domain/journey.ts';
import { HOUSE } from '../../src/world/acts/common.ts';
import { GIGS, type GigId, REACH } from '../../src/world/acts/gigs.ts';
import { MURILO, PRODUCER, RONNIE, TWINS } from '../../src/world/acts/hosts.ts';
import type { Look } from '../../src/world/look.ts';
import { stand } from '../cast/guests.ts';
import { meshChair } from '../cast/hosts.ts';
import { amplifier, electric } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { Q, type TvTones, curtain, lamp, metal, smallTv, wood, word } from '../kit.ts';
import { type P3, ellipsoid, melt, mesh } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, outline, piece, pill, rod, slab } from '../sculpt/shapes.ts';

/**
 * The sets that came with the pictures of Gui, plus the street of the clip and the room of the soap opera: each one is
 * built inside a giant frame. No mark of a channel is here: the names are letters of this site.
 */
export interface Place {
  world: Group;
  rnd: () => number;
  screen(id: keyof typeof SCREENS, tones: TvTones): number;
  shine(x: number, y: number, z: number, color: string, power: number, radius?: number): void;
}
const DARK = plain('#17181C', 0.45);
/** For what is so small that nobody sees its edges. */
const chip = (w: number, h: number, d: number): BoxGeometry => new BoxGeometry(w, h, d);
const CREAM = plain('#EFE6D2', 0.55);
const at = (it: Group, x: number, y: number, z: number, turn = 0): Group => { it.position.set(x, y, z); it.rotation.y = turn; return it; };
const flat = (points: readonly (readonly [number, number])[]): Shape => new Shape(points.map(([x, y]) => new Vector2(x, y)));
/** The stands of the two, at the marks where the act puts them. */
const stands = (world: Group, id: GigId, make = (): Group => stand(0.94, 0.1)): void => { for (const { x, z, mic } of [GIGS[id].gui, GIGS[id].rafa]) world.add(at(make(), x + mic, F, z + REACH)); };

/** A console of a studio, that looks to +Z, with its near edge at 0: many knobs with caps of colour, faders, and a bridge of meters. */
function consoleDesk(w: number, rnd: () => number): Group {
  const it = group();
  const tilt = 0.62;
  const oak = wood('#7A4A28', '#54300F', 'z', 4, { coat: 0.4 });
  const cheek = slab(flat([[0.1, 0.1], [0.1, 0.92], [-0.02, 0.86], [-0.08, 0.76], [0.0, 0.68], [0.16, 0.6], [0.3, 0], [0.98, 0], [0.98, 1.74], [0.84, 1.74], [0.8, 1.46], [0.1, 0.92]].slice(2) as [number, number][]), 0.09, 0.015, 2);
  for (const s of [-1, 1]) it.add(piece(cheek.clone(), oak, [s * (w / 2 + 0.03), 0, 0], [0, Q, 0]));
  it.add(piece(fine(block(w, 0.075, 0.15, 0.035, 3), 0.3), plain('#1B1512', 0.6), [0, 0.81, 0.0]), piece(fine(block(w - 0.1, 0.5, 0.1, 0.02, 1), 0.4), DARK, [0, 0.5, -0.32]), piece(fine(block(w, 0.36, 0.16, 0.02, 2), 0.4), wood('#7A4A28', '#54300F', 'x', 3, { coat: 0.4 }), [0, 1.57, -0.9]));
  for (const s of [-1, 0, 1]) it.add(piece(block(0.14, 0.78, 0.4, 0.02, 1), DARK, [s * (w / 2 - 0.25), 0.39, -0.62]));
  // The face goes up and back. Here `y` runs along the slope, and `z` comes out of it.
  const face = group([0, 0.83, -0.08]);
  face.rotation.x = tilt - Q;
  const long = 0.93;
  face.add(piece(fine(block(w - 0.02, long, 0.05, 0.01, 1), 0.3), plain('#2C3038', 0.5), [0, long / 2, -0.02]));
  const n = Math.round(w / 0.142);
  const step = (w - 0.12) / n;
  const caps = ['#F3F1EA', '#F3F1EA', '#3F74D6', '#3F74D6', '#D8322A', '#D8322A', '#2FA45A', '#F3F1EA', '#F2C63C'].map((c) => plain(c, 0.35));
  const [skirt, slot, line] = [plain('#0F1013', 0.4), plain('#08090B', 0.6), plain('#8D939E', 0.6)];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.06 + step * (i + 0.5);
    face.add(piece(chip(0.004, long - 0.04, 0.004), line, [x - step / 2, long / 2, 0.006]));
    face.add(piece(chip(0.014, 0.23, 0.004), slot, [x, 0.16, 0.007]), piece(block(0.05, 0.032, 0.03, 0.006, 1), plain(i % 8 === 7 ? '#D8322A' : '#F1E7CF', 0.4), [x, 0.09 + rnd() * 0.14, 0.02]));
    for (const [k, y] of [[0, 0.315], [1, 0.352]] as const) { const on = rnd() > 0.62; face.add(piece(chip(0.05, 0.022, 0.014), on ? lamp(k ? '#FF9A2E' : '#FF4A32', 2.4, { react: 'led', phase: rnd() }) : plain(k ? '#C9A24A' : '#A32C22', 0.5), [x, y, 0.011])); }
    for (let r = 0; r < 9; r++) {
      const y = 0.41 + r * 0.056;
      face.add(piece(rod(0.026, 0.016, 8, 0.021), skirt, [x, y, 0.012], [Q, 0, 0]), piece(rod(0.018, 0.036, 8, 0.0145), caps[r], [x, y, 0.028], [Q, 0, 0]));
    }
  }
  it.add(face);
  // Meters, each one with its needle.
  const m = Math.round(w / 0.3);
  for (let i = 0; i < m; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / m;
    const a = -0.5 + rnd() * 0.9;
    it.add(piece(block(0.235, 0.17, 0.02, 0.012, 2), DARK, [x, 1.6, -0.816]), piece(block(0.205, 0.135, 0.012, 0.006, 1), lamp('#FFDF9A', 1.25), [x, 1.604, -0.808]), piece(block(0.006, 0.1, 0.004, 0.001, 1), DARK, [x + Math.sin(a) * 0.045, 1.55 + Math.cos(a) * 0.045, -0.8], [0, 0, -a]), piece(block(0.05, 0.008, 0.004, 0.001, 1), plain('#C8221A', 0.5), [x + 0.06, 1.65, -0.8], [0, 0, -0.35]));
  }
  return it;
}
/** The screen where the tracks are: rows of sound, in orange, and the line that passes over them. */
function tracks(w: number, h: number, rnd: () => number): Group {
  const it = group();
  it.add(piece(fine(block(w + 0.07, h + 0.07, 0.06, 0.02, 2), 0.3), DARK), piece(block(w, h, 0.02, 0.005, 1), lamp('#1A2230', 0.6), [0, 0, 0.027]));
  const tones = ['#FF8A2A', '#FF8A2A', '#FFB648', '#3FC1B0', '#FF8A2A', '#E5573D', '#FFB648'];
  for (let r = 0; r < 7; r++) {
    const y = h / 2 - 0.09 - (r * (h - 0.13)) / 7;
    it.add(piece(block(0.12, 0.052, 0.006, 0.002, 1), lamp('#5B6679', 0.8), [-w / 2 + 0.085, y, 0.04]));
    for (let x = -w / 2 + 0.18; x < w / 2 - 0.05;) {
      const long = Math.min(0.12 + rnd() * 0.3, w / 2 - 0.03 - x);
      it.add(piece(chip(long, 0.055, 0.005), lamp(tones[r], 0.5), [x + long / 2, y, 0.039]));
      for (let k = 0.012; k < long - 0.008; k += 0.017) it.add(piece(chip(0.007, 0.01 + rnd() * 0.036, 0.004), lamp(tones[r], 2.1), [x + k, y, 0.043]));
      x += long + (rnd() > 0.6 ? 0.07 : 0.012);
    }
  }
  it.add(piece(block(0.006, h - 0.05, 0.004, 0.001, 1), lamp('#FFFFFF', 3), [w * 0.12, 0, 0.047]));
  return it;
}
function speaker(k = 1): Group {
  const it = group();
  it.add(piece(block(0.42, 0.64, 0.36, 0.03, 3), plain('#EADFC6', 0.5), [0, 0.32, 0]), piece(pill(0.155, 0.05, 0.3, 28), DARK, [0, 0.23, 0.16], [Q, 0, 0]), piece(ball(0.06, 14), plain('#2C2E34', 0.4), [0, 0.23, 0.2], [0, 0, 0], [1, 1, 0.5]), piece(hoop(0.155, 0.014, 32), metal('#8E939C'), [0, 0.23, 0.205]), piece(pill(0.062, 0.03, 0.3, 20), DARK, [0, 0.5, 0.17], [Q, 0, 0]), piece(ball(0.03, 10), metal('#B9BEC7'), [0, 0.5, 0.19]));
  it.scale.setScalar(k);
  return it;
}
/** The microphone of a recording: a thick capsule that hangs in elastics, with a round filter in front of the mouth. */
function studioMic(): Group {
  const it = stand(0.8, 0.1);
  it.children.filter((c) => c.position.y > 0.72).forEach((c) => it.remove(c));
  const steel = metal('#C6CAD1', 0.3);
  const body = group([0, 0.88, 0.02]);
  body.add(piece(pill(0.034, 0.1, 0.3, 20), plain('#D9DADD', 0.35), [0, -0.05, 0]), piece(pill(0.034, 0.075, 0.5, 20), { kind: 'grille', color: '#D8DADF', color2: '#6B7078', rough: 0.4, scale: 80 }, [0, 0.035, 0]), piece(hoop(0.062, 0.006, 28), steel, [0, -0.07, 0], [Q, 0, 0]), piece(hoop(0.062, 0.006, 28), steel, [0, 0.0, 0], [Q, 0, 0]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; body.add(piece(rod(0.003, 0.07, 5), DARK, [Math.cos(a) * 0.055, -0.035, Math.sin(a) * 0.055])); }
  it.add(body, piece(rod(0.01, 0.12, 8), DARK, [0, 0.76, 0]), piece(hoop(0.08, 0.006, 32), DARK, [0.02, 0.88, -0.11]), piece(hose([[0.02, 0.8, -0.11], [0.05, 0.74, -0.06], [0.0, 0.7, 0]], 0.006, 14, 6), DARK));
  return it;
}

/** Before the record: the producer at his console, a wall with a window, and the room where the two of them record. */
export function recording({ world, rnd, screen, shine }: Place): void {
  const x = screen('estudio', { skin: wood('#6B4529', '#4A2D18', 'x', 2.2, { coat: 0.35 }), bezel: '#1B1512', back: plain('#5A3B27', 0.85), floor: wood('#9A6A42', '#77492A', 'x', 1.6, { coat: 0.35 }), bare: true });
  const [a, b] = SCREENS.estudio;
  const wall = 22.42;
  const back = -3.34;
  // The room of the console, with thin stripes on a pale wall.
  world.add(piece(fine(block(wall - a - 0.1, 4.7, 0.05, 0.01, 1), 0.4), plain('#C9BCA3', 0.85), [(a + wall) / 2, F + 2.35, back]));
  for (let u = a + 0.12; u < wall - 0.05; u += 0.125) world.add(piece(fine(chip(0.012, 4.6, 0.01), 0.7), plain('#94866D', 0.8), [u, F + 2.35, back + 0.03]));
  const desk = consoleDesk(3.62, rnd);
  world.add(at(desk, 20.34, F, -2.03));
  world.add(at(meshChair(), PRODUCER.x, F, PRODUCER.z, Q - 0.12));
  const daw = tracks(1.5, 0.84, rnd);
  daw.rotation.x = -0.06;
  world.add(at(daw, 20.75, F + 2.36, -2.92), piece(rod(0.03, 0.4, 10), DARK, [20.75, F + 1.88, -3.0]));
  for (const [dx, turn] of [[-1.3, 0.2], [1.38, -0.2]] as const) world.add(at(speaker(1.12), 20.34 + dx, F + 1.76, -2.98, turn));
  // A keyboard, a mouse and a roll of tape, on the edge of the desk.
  world.add(piece(block(0.42, 0.02, 0.14, 0.006, 1), plain('#E9EAEC', 0.4), [20.9, F + 0.87, -2.06]), piece(ball(0.035, 12), plain('#17181C', 0.3), [21.24, F + 0.87, -2.05], [0, 0, 0], [0.8, 0.5, 1.3]), piece(hoop(0.05, 0.02, 24), plain('#2A2C31', 0.5), [19.98, F + 0.87, -2.03], [Q, 0, 0]));
  // Machines in a rack, at the left.
  world.add(piece(block(0.62, 1.9, 0.5, 0.02, 2), wood('#6B4529', '#4A2D18', 'y', 3), [18.06, F + 0.95, -3.0]));
  for (let i = 0; i < 9; i++) { const y = F + 0.24 + i * 0.185; world.add(piece(block(0.5, 0.16, 0.04, 0.006, 1), plain(['#22252C', '#8C939E', '#22252C', '#31425E'][i % 4], 0.4), [18.06, y, -2.75])); for (let k = 0; k < 4; k++) world.add(piece(rod(0.022, 0.03, 10), plain('#0F1013', 0.4), [17.9 + k * 0.075, y, -2.72], [Q, 0, 0])); world.add(piece(ball(0.013, 8), lamp(i % 3 ? '#7CFFB0' : '#FF7A3C', 5, { react: 'led', phase: i / 9 }), [18.24, y, -2.725])); }
  // The wall between the two rooms, cut for us, with its window.
  const oak = wood('#A8744A', '#80532F', 'y', 2, { coat: 0.3 });
  world.add(piece(fine(block(0.2, 0.95, 2.35, 0.02, 1), 0.4), oak, [wall, F + 0.475, -2.2]), piece(fine(block(0.2, 1.4, 2.35, 0.02, 1), 0.4), oak, [wall, F + 3.75, -2.2]), piece(fine(block(0.24, 4.4, 0.14, 0.02, 2), 0.4), oak, [wall, F + 2.2, -1.06]), piece(block(0.24, 0.07, 2.35, 0.01, 1), plain('#3A2517', 0.5), [wall, F + 0.96, -2.2]), piece(block(0.24, 0.07, 2.35, 0.01, 1), plain('#3A2517', 0.5), [wall, F + 3.04, -2.2]));
  // The room of the music: wood, foam in wedges, a rug, and two amplifiers with nobody's name.
  for (let u = wall + 0.2; u < b - 0.55; u += 0.2) world.add(piece(fine(block(0.13, 4.6, 0.06, 0.012, 1), 0.6), wood('#8F5F39', '#6B4222', 'y', 2.4), [u, F + 2.3, back + 0.02]));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const panel = group([wall + 1.0 + i * 1.42, F + 1.62 + j * 1.24, back + 0.08]);
    panel.add(piece(block(1.12, 1.06, 0.05, 0.01, 1), plain('#23262E', 0.95)));
    for (let u = 0; u < 7; u++) panel.add(piece(rod(0.085, 1.04, 3), plain((i + j) % 2 ? '#D9672B' : '#343A47', 0.95), [-0.47 + u * 0.157, 0, 0.05], [0, 0, 0]));
    world.add(panel);
  }
  world.add(piece(fine(pill(1.75, 0.03, 0.5, 48), 0.3), { kind: 'rug', color: '#9C2F2A', color2: '#E8D6B0', color3: '#27406B', rough: 0.95, scale: 1.2 }, [24.4, F, -0.2], [0, 0, 0], [1, 1, 0.72]));
  world.add(at(amplifier(0.92, 0.8, 0.42, { skin: '#2B2620', cloth: '#C9A873', panel: '#C9A24A' }), 23.45, F, -2.55, 0.16), at(amplifier(0.82, 0.72, 0.4, { skin: '#20303A', cloth: '#C8B48A', panel: '#DDE0E6' }), 25.6, F, -2.5, -0.2));
  for (const [u, h] of [[23.6, 0.5], [25.45, 0.45]] as const) world.add(piece(rod(0.012, h, 8), DARK, [u, F + h / 2, -2.0]), piece(rod(0.024, 0.14, 12, 0.03), plain('#34373F', 0.4), [u, F + h, -2.08], [-Q, 0, 0]), piece(pill(0.12, 0.02, 0.4, 20), DARK, [u, F, -2.0]));
  stands(world, 'estudio', studioMic);
  // The red light that asks for silence.
  const sign = group([24.42, F + 3.52, back + 0.24]);
  sign.add(piece(block(1.8, 0.46, 0.2, 0.05, 3), DARK), piece(block(1.66, 0.33, 0.05, 0.03, 2), lamp('#C4150C', 1.5, { react: 'kick' }), [0, 0, 0.09]));
  const text = word('GRAVANDO', 0.17, lamp('#FFF1DE', 3, { react: 'kick' }), { wdth: 100, depth: 0.03 });
  text.position.set(0, -0.085, 0.125);
  sign.add(text);
  world.add(sign);
  shine(19.6, F + 3.4, 0.6, '#FFE8CC', 11, 0.5); shine(20.4, F + 1.9, 0.9, '#FFEBD6', 2.2, 0.5); shine(20.7, F + 2.2, -2.2, '#FFB070', 1.5, 0.4); shine(24.4, F + 3.6, 0.7, '#FFE9CE', 11, 0.6); shine(24.4, F + 2.6, -2.5, '#FF9A5A', 3.2, 0.5); shine(x + 1.9, F + 1.6, 1.3, '#FFEEDC', 1.4, 0.5);
}

/** The Todo Seu: a city drawn in browns, a white lamp, a guitar that rests, and the record on the big screen. */
export function todoSeu({ world, rnd, screen, shine }: Place): void {
  const x = screen('todo', { skin: plain('#6A4A35', 0.4), bezel: '#2B1A10', back: plain('#B98F68', 0.85), floor: { ...plain('#E6D9C0', 0.22), coat: 0.7 }, trim: '#E2B65A' });
  const back = -3.3;
  const tone = (c: string) => plain(c, 0.85);
  // Three rows of houses of paper, one in front of the other, and thin lines on them, as if drawn with a pen.
  for (const [row, [low, high, c, z]] of ([[1.5, 2.9, '#A87C57', 0], [1.0, 2.1, '#8E6443', 0.1], [0.6, 1.35, '#714B30', 0.2]] as const).entries()) for (let u = x - 4.05 + row * 0.1; u < x + 4.0; ) {
    const w = 0.34 + rnd() * 0.36;
    const h = low + rnd() * (high - low);
    world.add(piece(fine(block(w - 0.03, h, 0.05, 0.008, 1), 0.5), tone(c), [u + w / 2, F + 0.35 + h / 2, back + z]));
    const pen = tone(['#C49B73', '#AF8560', '#96704F'][row]);
    if (rnd() > 0.35) for (let v = 0.14; v < h - 0.1; v += 0.16) world.add(piece(chip(w * 0.66, 0.018, 0.01), pen, [u + w / 2, F + 0.35 + v, back + z + 0.03]));
    else for (let v = 0.08; v < w - 0.08; v += 0.09) world.add(piece(chip(0.014, h - 0.2, 0.01), pen, [u + v, F + 0.35 + h / 2, back + z + 0.03]));
    u += w;
  }
  // A tower of steel, with its aerial.
  const tower = group([x - 1.32, F + 1.6, back + 0.14]);
  const pen = tone('#4E3220');
  for (const s of [-1, 1]) tower.add(piece(rod(0.016, 2.05, 6), pen, [s * 0.15, 0.98, 0], [0, 0, s * 0.145]));
  for (let i = 0; i < 9; i++) { const k = 1 - i / 9.6; tower.add(piece(rod(0.009, 0.6 * k, 5), pen, [0, 0.12 + i * 0.205, 0], [0, 0, (i % 2 ? 1 : -1) * 1.05]), piece(rod(0.009, 0.58 * k, 5), pen, [0, i * 0.21, 0], [0, 0, Q])); }
  tower.add(piece(rod(0.012, 0.42, 6), pen, [0, 2.15, 0]));
  world.add(tower);
  // Bushes, and a palm tree made of cut card.
  for (const [dx, k] of [[-3.75, 0.62], [-3.2, 0.42], [3.55, 0.6], [2.95, 0.4]] as const) world.add(piece(ball(k, 22), tone('#5E4128'), [x + dx, F + 0.35, back + 0.42], [0, 0, 0], [1.15, 1, 0.24]));
  const palm = group([x + 3.45, F, back + 0.5]);
  palm.add(piece(hose([[0, 0.2, 0], [0.07, 1.1, 0], [-0.03, 2.05, 0]], 0.045, 30, 8), tone('#4E3220')));
  for (let i = 0; i < 9; i++) { const a = -0.35 + (i / 8) * (Math.PI + 0.7); const [c, s] = [Math.cos(a), Math.sin(a)]; palm.add(piece(slab(outline([[0, 0], [c * 0.3 - s * 0.06, s * 0.3 + c * 0.06 + 0.05], [c * 0.72, s * 0.62 - 0.1], [c * 0.3 + s * 0.05, s * 0.3 - c * 0.05]], 40), 0.02, 0.004, 1), tone(i % 2 ? '#5E4128' : '#6B4A2E'), [-0.03, 2.05, i * 0.004])); }
  world.add(palm);
  world.add(piece(fine(block(8.4, 0.34, 0.5, 0.03, 2), 0.4), plain('#5A3A26', 0.6), [x, F + 0.17, back + 0.3]), piece(fine(block(8.4, 0.03, 0.04, 0.01, 1), 0.4), lamp('#FFD9A0', 1.6), [x, F + 0.35, back + 0.56]));
  // The name of the program, in letters of this site.
  const name = group([x - 0.02, F + 2.86, back + 0.5]);
  const text = word('TODO SEU', 0.6, lamp('#FFE9C4', 0.62), { wdth: 112, depth: 0.12, gap: 0.045 });
  const wide = text.userData.width as number;
  name.add(piece(fine(block(wide + 0.5, 0.96, 0.08, 0.06, 3), 0.4), plain('#5B1526', 0.4, { coat: 0.4 }), [0, 0.3, -0.09]), text);
  for (const s of [-1, 1]) name.add(piece(rod(0.02, 1.4, 6), metal('#C9A24A'), [s * wide * 0.4, 1.4, -0.09]));
  // A card of the page covers the first third of the picture, and the name has to be read beside it.
  name.scale.setScalar(0.84);
  world.add(name);
  // The screen at the side shows the cover of the record.
  const tv = group([x + 2.78, F + 1.72, back + 0.62]);
  tv.rotation.y = -0.22;
  tv.add(piece(fine(block(1.74, 1.34, 0.12, 0.04, 2), 0.4), DARK), piece(new PlaneGeometry(1.36, 1.36 * (213 / 236)), { kind: 'photo', color: '#C06A30', rough: 0.7, scale: 1.36, photo: 'images/capa-rock-touche.png' }, [0, 0, 0.064]), piece(rod(0.04, 1.2, 10), DARK, [0, -1.1, -0.05]), piece(pill(0.34, 0.05, 0.4, 24), DARK, [0, -1.72, -0.05]));
  world.add(tv);
  // A white lamp, and a black guitar on its stand.
  const shade = group([x - 3.5, F, -2.1]);
  shade.add(piece(pill(0.2, 0.05, 0.4, 24), CREAM), piece(rod(0.022, 1.45, 10), CREAM, [0, 0.74, 0]), piece(rod(0.3, 0.42, 28, 0.2), lamp('#FFF3DF', 1.5), [0, 1.6, 0]));
  world.add(shade);
  const black = electric(1.02, '#15161A');
  black.rotation.set(-0.16, 0.24, 0);
  black.position.set(x - 2.72, F + 0.44, -1.95);
  world.add(black, piece(hose([[x - 2.95, F + 0.02, -1.75], [x - 2.74, F + 0.3, -1.98], [x - 2.5, F + 0.02, -1.75]], 0.016, 20, 8), DARK), piece(rod(0.014, 0.62, 8), DARK, [x - 2.72, F + 0.3, -2.12], [-0.12, 0, 0]));
  // Lamps on the floor, as in a small theatre.
  for (const dx of [-2.1, -0.75, 0.75, 2.1]) { const par = group([x + dx, F + 0.12, -2.62]); par.rotation.x = -0.7; par.add(piece(rod(0.12, 0.24, 20, 0.105), DARK, [0, 0, 0], [Q, 0, 0]), piece(rod(0.1, 0.02, 20), lamp('#FFC27A', 4, { react: 'kick' }), [0, 0, 0.12], [Q, 0, 0])); world.add(par); }
  stands(world, 'todo');
  shine(x - 1.2, F + 3.5, 1.0, '#FFEBCF', 10, 0.6); shine(x + 1.3, F + 3.5, 1.0, '#FFF1DE', 10, 0.6); shine(RONNIE.x, F + 2.4, 0.4, '#FFEBD6', 2.4, 0.5); shine(x - 1.4, F + 0.9, -2.4, '#FFAE5E', 3); shine(x + 1.4, F + 0.9, -2.4, '#FFAE5E', 3); shine(x - 3.4, F + 1.7, -1.9, '#FFE7C4', 1.6);
}

/** A pointed arch, `w` by `h`, whose curve starts at `from`. */
const arch = (w: number, h: number, from: number): Shape => {
  const s = new Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, from);
  s.quadraticCurveTo(w / 2, from + (h - from) * 0.72, 0, h); s.quadraticCurveTo(-w / 2, from + (h - from) * 0.72, -w / 2, from);
  s.closePath();
  return s;
};
const framed = (outer: Shape, inner: Shape): Shape => { outer.holes.push(new Shape(inner.getPoints(14)) as any); return outer; };
/** The stone around an arch: up on the outside, and down on the inside, so that the foot stays open. */
const gate = (w: number, h: number, from: number, t: number): Shape => {
  const line = (k: number): [number, number][] => { const all = arch(w + k * 2, h + k * 1.3, from).getPoints(16).map(({ x, y }): [number, number] => [x, y]); const right = all.findIndex(([x, y]) => x > 0 && y === 0); return all.slice(right).filter(([x, y], i, list) => !i || Math.hypot(x - list[i - 1][0], y - list[i - 1][1]) > 1e-4); };
  const [out, back] = [line(t), line(0).reverse()];
  const close = (list: [number, number][]) => (Math.abs(list.at(-1)![0] - list[0][0]) < 1e-4 && Math.abs(list.at(-1)![1] - list[0][1]) < 1e-4 ? list.slice(0, -1) : list);
  return flat([...close(out), ...close(back)]);
};
/** A candle that burns. */
function candle(h: number, r = 0.035, phase = 0): Group {
  const it = group();
  it.add(piece(rod(r, h, 12, r * 0.94), plain('#F1E4C6', 0.5, { soft: 0.4 }), [0, h / 2, 0]), piece(ball(r * 0.72, 12), lamp('#FFC35A', 7, { react: 'tune', phase }), [0, h + r * 1.5, 0], [0, 0, 0], [1, 2.1, 1]));
  return it;
}
/** A black trident with candles on its three points, taller than a man. */
function candelabra(h: number, phase: number): Group {
  const it = group();
  const iron = metal('#24262E', 0.4);
  it.add(piece(pill(0.24, 0.07, 0.4, 28, 0.16), iron), piece(rod(0.026, h, 10), iron, [0, h / 2, 0]), piece(ball(0.06, 16), iron, [0, h * 0.62, 0]));
  for (const s of [-1, 1]) it.add(piece(hose([[0, h * 0.72, 0], [s * 0.2, h * 0.74, 0], [s * 0.31, h * 0.84, 0], [s * 0.31, h * 0.97, 0]], 0.02, 28, 8), iron));
  for (const [i, [dx, y]] of [[-0.31, h * 0.97], [0, h], [0.31, h * 0.97]].entries()) { it.add(piece(pill(0.065, 0.03, 0.4, 18, 0.075), iron, [dx, y, 0])); const c = candle(0.24, 0.032, (phase + i * 0.29) % 1); c.position.set(dx, y + 0.03, 0); it.add(c); }
  return it;
}

/** The film: a church with a stage, that nobody should trust. Blue night, red light, candles on tridents, and a small pair of horns. */
export function divineComedy({ world, screen, shine }: Place): void {
  const x = screen('filme', { skin: plain('#17181E', 0.35), bezel: '#0B0C10', back: plain('#141C3C', 0.8), floor: { ...plain('#1C2036', 0.16), coat: 0.9 }, bare: true });
  const [a, b] = SCREENS.filme;
  // The frame is a strip of film.
  for (let u = a + 0.42; u < b - 0.2; u += 0.44) for (const y of [4.98, 0.24]) world.add(piece(block(0.25, 0.17, 0.05, 0.035, 2), plain('#E9E3D2', 0.6), [u, y, 1.64]));
  const back = -3.32;
  const stone = plain('#2A3560', 0.75);
  const edge = plain('#4A5790', 0.6);
  // Three windows with a point, and the light of a fire behind them.
  for (const [dx, w, h, y] of [[-3.05, 1.35, 2.5, 0.75], [0.1, 2.7, 3.45, 0.42], [3.25, 1.35, 2.5, 0.75]] as const) {
    const g = group([x + dx, F + y, back + 0.03]);
    g.add(piece(fine(slab(gate(w, h, h * 0.48, 0.17), 0.16, 0.03, 2, 14), 0.4), edge, [0, 0, 0.05]), piece(fine(new ShapeGeometry(arch(w, h, h * 0.48), 14), 0.3), lamp('#9E1420', 0.75), [0, 0, 0]));
    // The drawing of the window: scrolls and flowers, in a stronger red.
    const ink = lamp('#FF4A3A', 1.5, { react: 'tune', phase: Math.abs(dx) / 5 });
    const cols = w > 2 ? 3 : 1;
    for (let r = 0; r < (w > 2 ? 4 : 3); r++) for (let c = 0; c < cols; c++) {
      const k = w > 2 ? 0.8 : 0.72;
      const [u, v] = [(c - (cols - 1) / 2) * 0.82, 0.42 + r * 0.72];
      // Nothing gets out of the arch.
      if (v > h * 0.55 && Math.abs(u) > 0.1 && v > h * 0.72) continue;
      for (const s of [-1, 1]) for (const t of [-1, 1]) g.add(piece(hose([[0, 0, 0], [s * 0.12, t * 0.1, 0], [s * 0.25, t * 0.13, 0], [s * 0.29, t * 0.05, 0], [s * 0.22, t * 0.02, 0]], 0.014, 22, 6), ink, [u, v, 0.03], [0, 0, 0], k));
      g.add(piece(ball(0.05, 14), ink, [u, v, 0.03], [0, 0, 0], [k, k * 2.2, 0.3]), piece(ball(0.045, 14), ink, [u, v + 0.25 * k, 0.03], [0, 0, 0], [k * 0.7, k * 1.6, 0.3]));
    }
    world.add(g);
  }
  // Columns between them, in bundles, with ribs that go up.
  for (const dx of [-4.05, -1.98, 2.18, 4.2]) { for (const [o, r] of [[-0.13, 0.085], [0.13, 0.085], [0, 0.13]] as const) world.add(piece(fine(rod(r, 4.7, 16), 0.5), stone, [x + dx + o, F + 2.35, back + 0.28 + (o ? 0 : 0.06)])); world.add(piece(pill(0.3, 0.2, 0.3, 24, 0.24), edge, [x + dx, F, back + 0.3]), piece(pill(0.2, 0.16, 0.3, 24, 0.28), edge, [x + dx, F + 3.1, back + 0.3])); }
  // The name of the film, and what gives it away.
  const title = group([x + 0.1, F + 3.12, back + 0.78]);
  const text = word('A COMÉDIA DIVINA', 0.4, lamp('#FFCF8A', 0.75), { wdth: 92, depth: 0.09, gap: 0.03 });
  const wide = text.userData.width as number;
  title.add(piece(fine(block(wide + 0.46, 0.68, 0.07, 0.05, 3), 0.4), plain('#5B0F1C', 0.45, { coat: 0.3 }), [0, 0.2, -0.08]), text);
  for (const s of [-1, 1]) title.add(piece(hose([[s * 0.24, 0.5, -0.06], [s * 0.42, 0.62, -0.06], [s * 0.5, 0.82, -0.06]], 0.045, 20, 10), lamp('#E0261C', 0.9)), piece(rod(0.0, 0.16, 10, 0.044), lamp('#E0261C', 0.9), [s * 0.505, 0.88, -0.06], [Math.PI, 0, -s * 0.12]));
  title.scale.setScalar(0.92);
  world.add(title);
  // The altar where the preacher stands, with red velvet on it, and curtains at the sides.
  const velvet: Look = { kind: 'cloth', color: '#8E1420', color2: '#6E0D18', rough: 0.9 };
  world.add(piece(fine(block(1.7, MURILO.step, 1.35, 0.03, 2), 0.3), plain('#232A4A', 0.4, { coat: 0.4 }), [MURILO.x, F + MURILO.step / 2, MURILO.z - 0.06]), piece(fine(block(1.72, 0.02, 1.37, 0.01, 1), 0.3), velvet, [MURILO.x, F + MURILO.step, MURILO.z - 0.06]));
  for (let i = 0; i < 7; i++) world.add(piece(ball(0.03, 10), lamp('#FFCE8A', 3, { react: 'chase', phase: i / 7 }), [MURILO.x - 0.72 + i * 0.24, F + MURILO.step * 0.5, MURILO.z + 0.63]));
  for (const [dx, w] of [[-4.35, 1.0], [4.4, 1.0]] as const) world.add(at(curtain(w, 4.5, velvet, 3.4), x + dx, F + 0.02, -1.95));
  // A cloth over the table of the altar, with candles of all sizes.
  world.add(piece(fine(block(2.35, 0.8, 0.62, 0.03, 2), 0.35), plain('#1A2038', 0.6), [x + 0.55, F + 0.4, back + 0.72]), piece(fine(block(1.0, 0.72, 0.66, 0.02, 2), 0.3), velvet, [x + 0.55, F + 0.47, back + 0.72]));
  for (const [i, [dx, h, r]] of ([[-0.95, 0.34, 0.045], [-0.72, 0.2, 0.05], [-0.48, 0.42, 0.04], [0.62, 0.26, 0.05], [0.84, 0.44, 0.042], [1.04, 0.18, 0.052]] as const).entries()) world.add(at(candle(h, r, i / 6), x + 0.55 + dx, F + 0.8, back + 0.75));
  for (const [dx, z, h, k] of [[-3.45, -2.2, 1.75, 0.1], [3.45, -2.1, 1.75, 0.6], [2.6, -2.45, 1.4, 0.35]] as const) world.add(at(candelabra(h, k), x + dx, F, z));
  stands(world, 'filme');
  // The board that starts each scene.
  const board = group([x + 2.85, F, 0.35]);
  board.rotation.y = -0.4;
  board.add(piece(block(0.7, 0.5, 0.04, 0.012, 1), plain('#17181C', 0.5), [0, 0.3, 0], [-0.14, 0, 0]));
  for (const [y, turn, dy] of [[0.58, 0, 0], [0.68, 0.24, 0.05]] as const) { const bar = group([0, y + dy, -0.04]); bar.rotation.set(-0.14, 0, turn); bar.add(piece(block(0.7, 0.085, 0.045, 0.008, 1), plain('#F3F0E6', 0.5))); for (let i = 0; i < 5; i++) bar.add(piece(slab(flat([[-0.05, -0.043], [0.01, -0.043], [0.06, 0.043], [0, 0.043]]), 0.05, 0.002, 1), plain('#17181C', 0.5), [-0.28 + i * 0.14, 0, 0])); board.add(bar); }
  for (let i = 0; i < 3; i++) board.add(piece(block(0.56 - i * 0.12, 0.022, 0.006, 0.002, 1), plain('#E9E6DC', 0.6), [-i * 0.06, 0.4 - i * 0.09, 0.03 + i * -0.012 + 0.012]));
  world.add(board);
  shine(x + 0.6, F + 3.5, 1.1, '#CFE0FF', 11, 0.6); shine(MURILO.x, F + 3.4, 0.5, '#FFE6D0', 8, 0.4); shine(MURILO.x + 0.3, F + 2.0, 0.6, '#FFE9DA', 2.4, 0.4); shine(x + 0.5, F + 1.9, 1.4, '#FFE4D2', 2.2, 0.5); shine(x + 0.1, F + 1.8, -2.6, '#FF3A2A', 5, 0.7); shine(x - 3.3, F + 1.9, -1.8, '#FF9A4A', 2.4); shine(x + 3.3, F + 1.9, -1.7, '#FF9A4A', 2.4); shine(x - 3.8, F + 3.2, 0.4, '#3F62FF', 4.5); shine(x + 4, F + 3.2, 0.4, '#3F62FF', 4.5);
}

/** The street of “O Meu Cão”: houses with roofs and gardens, made with the same care as all the other sets. */
export function clip({ world, rnd, screen, shine }: Place): void {
  const x = screen('clipe', { skin: plain('#F3F5F2', 0.4), bezel: '#1B1D23', back: lamp('#8FCBF2', 0.62), floor: { kind: 'cloth', color: '#79B45C', color2: '#5F9A48', rough: 0.95 }, trim: '#E32517' });
  const white = plain('#FBF7EE', 0.6);
  // Hills, far away.
  for (const [dx, r, c, z] of [[-2.9, 2.1, '#9CC98A', -3.36], [0.7, 2.6, '#8ABF7C', -3.34], [3.6, 1.9, '#A6CF90', -3.32]] as const) world.add(piece(fine(slab(flat(Array.from({ length: 25 }, (_, i): [number, number] => [Math.cos((i / 24) * Math.PI) * r, Math.sin((i / 24) * Math.PI) * r * 0.62])), 0.02, 0.004, 1), 0.4), plain(c, 0.95), [x + dx, F + 0.02, z]));
  for (const [dx, y, k] of [[-2.3, 3.5, 0.72], [1.35, 3.72, 0.95], [3.4, 3.2, 0.55]] as const) world.add(piece(mesh(melt(0.1, ellipsoid([0, 0, 0], [0.6, 0.32, 0.2]), ellipsoid([-0.5, -0.1, 0], [0.4, 0.22, 0.18]), ellipsoid([0.52, -0.1, 0], [0.44, 0.22, 0.18]), ellipsoid([0.2, 0.16, 0], [0.36, 0.24, 0.18])), { from: [-1.1, -0.5, -0.4], to: [1.1, 0.5, 0.4] }, 0.045), plain('#FFFFFF', 0.95, { soft: 0.4 }), [x + dx, F + y - 0.3, -3.1], [0, 0, 0], k));
  const home = (dx: number, w: number, h: number, wall: string, tile: string, door: string): void => {
    const it = group([x + dx, F, -2.72]);
    const d = 0.85;
    it.add(piece(fine(block(w, h, d, 0.02, 2), 0.35), plain(wall, 0.8), [0, h / 2, 0]), piece(fine(block(w + 0.05, 0.14, d + 0.05, 0.02, 1), 0.4), plain('#B9AE9C', 0.85), [0, 0.07, 0]));
    // A roof of tiles, with its gable to the street.
    const up = w * 0.36;
    it.add(piece(fine(slab(flat([[-w / 2, 0], [w / 2, 0], [0, up]]), d - 0.02, 0.004, 1), 0.35), plain(wall, 0.8), [0, h, 0]));
    const [run, lean] = [Math.hypot(w / 2, up) + 0.16, Math.atan2(up, w / 2)];
    for (const s of [-1, 1]) {
      const side = group([0, h + up + 0.045, 0]);
      side.rotation.z = -s * lean;
      side.add(piece(fine(block(run, 0.05, d + 0.24, 0.012, 1), 0.35), plain(tile, 0.75), [(s * run) / 2, -0.01, 0]));
      for (let i = 0; i < 7; i++) side.add(piece(rod(0.026, run, 8), plain(tile, 0.75), [(s * run) / 2, 0.02, -0.45 + i * 0.15], [0, 0, Q]));
      side.add(piece(block(run, 0.09, 0.03, 0.008, 1), white, [(s * run) / 2, -0.02, d / 2 + 0.13]));
      it.add(side);
    }
    const pane = (u: number, v: number, pw: number, ph: number, box = true): void => {
      it.add(piece(block(pw + 0.1, ph + 0.1, 0.05, 0.01, 1), white, [u, v, d / 2 + 0.01]), piece(block(pw, ph, 0.03, 0.004, 1), { ...plain('#7FA9C6', 0.1), coat: 1 }, [u, v, d / 2 + 0.03]), piece(block(0.025, ph, 0.02, 0.004, 1), white, [u, v, d / 2 + 0.05]), piece(block(pw, 0.025, 0.02, 0.004, 1), white, [u, v, d / 2 + 0.05]));
      if (!box) return;
      it.add(piece(block(pw + 0.12, 0.09, 0.12, 0.015, 1), plain('#9A5A34', 0.7), [u, v - ph / 2 - 0.09, d / 2 + 0.08]));
      for (let i = 0; i < 5; i++) it.add(piece(ball(0.038, 10), plain(i % 2 ? '#E8503A' : '#F4C542', 0.7), [u - pw / 2 + 0.03 + (i * (pw - 0.06)) / 4, v - ph / 2 - 0.02 + (i % 2) * 0.025, d / 2 + 0.09]), piece(ball(0.036, 10), plain('#4F8A45', 0.85), [u - pw / 2 + 0.06 + (i * (pw - 0.1)) / 4, v - ph / 2 - 0.045, d / 2 + 0.07]));
    };
    const gap = w * 0.25;
    it.add(piece(block(0.4, 0.84, 0.05, 0.01, 1), white, [-gap, 0.44, d / 2 + 0.01]), piece(block(0.31, 0.76, 0.04, 0.012, 2), plain(door, 0.45, { coat: 0.4 }), [-gap, 0.42, d / 2 + 0.03]), piece(ball(0.02, 10), metal('#E2B65A'), [-gap + 0.1, 0.42, d / 2 + 0.06]), piece(block(0.52, 0.06, 0.2, 0.01, 1), plain('#CFC5B2', 0.8), [-gap, 0.03, d / 2 + 0.1]));
    for (const [u, v] of [[-0.075, 0.6], [0.075, 0.6], [-0.075, 0.25], [0.075, 0.25]]) it.add(piece(block(0.1, 0.24, 0.012, 0.004, 1), plain(door, 0.55), [-gap + u, v, d / 2 + 0.052]));
    pane(gap, 0.62, 0.42, 0.4);
    if (h > 1.8) { pane(-gap, h - 0.42, 0.34, 0.4); pane(gap, h - 0.42, 0.34, 0.4); } else it.add(piece(pill(0.12, 0.04, 0.3, 24), white, [0, h + up * 0.36, d / 2], [Q, 0, 0]), piece(pill(0.085, 0.05, 0.3, 24), plain('#7FA9C6', 0.1), [0, h + up * 0.36, d / 2], [Q, 0, 0]));
    world.add(it);
  };
  home(-3.05, 1.75, 1.45, '#F0D9A8', '#A5492F', '#2F6B57');
  home(-1.05, 1.6, 2.1, '#E9A48C', '#7E4A3A', '#33507E');
  home(0.95, 1.75, 1.45, '#F2EBDC', '#5B6A7E', '#B23A2C');
  home(3.0, 1.6, 2.0, '#A9C3D8', '#A5492F', '#7A4A26');
  // Trees between the houses, a fence, tufts of grass, and flowers.
  const leaf = (p: P3, r: number, c: string): void => { world.add(piece(mesh(melt(0.08, ...Array.from({ length: 9 }, (_, i) => { const u = (i / 9) * Math.PI * 2; return ellipsoid([Math.cos(u) * r * 0.55, Math.sin(i * 2.1) * r * 0.45, Math.sin(u) * r * 0.32], [r * 0.52, r * 0.48, r * 0.46]); })), { from: [-r * 1.4, -r * 1.3, -r * 1.2], to: [r * 1.4, r * 1.3, r * 1.2] }, r * 0.085), plain(c, 0.95, { soft: 0.35 }), p)); };
  for (const [dx, h, r, c] of [[-2.05, 1.25, 0.42, '#4F8A45'], [0.0, 1.1, 0.36, '#5E9B4C'], [2.0, 1.3, 0.44, '#4A8142'], [-3.95, 1.1, 0.4, '#5E9B4C'], [3.95, 1.05, 0.38, '#4F8A45']] as const) { world.add(piece(rod(0.055, h, 10, 0.04), wood('#7A5233', '#54351D', 'y', 6), [x + dx, F + h / 2, -2.25])); leaf([x + dx, F + h + r * 0.6, -2.25], r, c); }
  for (let u = x - 4.0; u < x + 4.0; u += 0.17) {
    // It leaves the way out for the dogs.
    if (Math.abs(u - HOUSE.x) < 0.75) continue;
    world.add(piece(slab(flat([[-0.045, 0], [0.045, 0], [0.045, 0.36], [0, 0.42], [-0.045, 0.36]]), 0.03, 0.006, 1), white, [u, F + 0.03, -1.86]));
  }
  for (const y of [0.13, 0.29]) for (const [from, to] of [[x - 4.05, HOUSE.x - 0.75], [HOUSE.x + 0.72, x + 4.02]]) world.add(piece(block(to - from, 0.045, 0.025, 0.006, 1), white, [(from + to) / 2, F + y, -1.89]));
  world.add(piece(fine(block(8.6, 0.05, 1.42, 0.02, 1), 0.3), plain('#D8CFBD', 0.85), [x, F + 0.012, -0.34]), piece(fine(block(8.6, 0.09, 0.12, 0.025, 2), 0.4), plain('#BDB3A0', 0.8), [x, F + 0.03, 0.43]));
  for (let u = x - 4.1; u < x + 4.2; u += 0.72) world.add(piece(block(0.014, 0.004, 1.4, 0.001, 1), plain('#B3A993', 0.9), [u, F + 0.039, -0.34]));
  for (let i = 0; i < 90; i++) {
    const front = i % 3 === 0;
    const [u, z] = [x - 4.1 + rnd() * 8.2, front ? 0.62 + rnd() * 0.7 : -1.75 + rnd() * 0.62];
    if (!front && Math.abs(u - HOUSE.x) < 0.7) continue;
    for (let k = 0; k < 4; k++) world.add(piece(rod(0.012, 0.13 + rnd() * 0.08, 5, 0.001), plain(k % 2 ? '#5C9446' : '#73AC57', 0.9), [u + (k - 1.5) * 0.022, F + 0.06, z + (rnd() - 0.5) * 0.04], [(rnd() - 0.5) * 0.5, 0, (1.5 - k) * 0.22]));
    if (i % 5 === 1) world.add(piece(rod(0.006, 0.2, 5), plain('#5C9446', 0.9), [u, F + 0.1, z]), piece(ball(0.032, 10), plain(['#F4C542', '#FFFFFF', '#E8503A'][i % 3], 0.7), [u, F + 0.21, z], [0, 0, 0], [1, 0.6, 1]));
  }
  // The house from where the two dogs come out, after the song: boards, a roof of two sides, a door in an arch, and a bowl.
  const house = group([HOUSE.x, F, HOUSE.z]);
  const board = wood('#C4573A', '#A23F27', 'x', 5);
  const mouth = new Shape(); mouth.moveTo(-0.2, 0.05); mouth.lineTo(0.2, 0.05); mouth.lineTo(0.2, 0.32); mouth.absarc(0, 0.32, 0.2, 0, Math.PI, false); mouth.closePath();
  const front = flat([[-0.46, 0], [0.46, 0], [0.46, 0.62], [0, 0.98], [-0.46, 0.62]]); front.holes.push(new Shape(mouth.getPoints(16)) as any);
  house.add(piece(slab(front, 0.04, 0.006, 1), board, [0, 0, 0.38]), piece(slab(flat([[-0.46, 0], [0.46, 0], [0.46, 0.62], [0, 0.98], [-0.46, 0.62]]), 0.04, 0.006, 1), board, [0, 0, -0.38]), piece(block(0.86, 0.03, 0.76, 0.004, 1), plain('#2A1710', 0.9), [0, 0.03, 0]), piece(block(0.84, 0.86, 0.02, 0.004, 1), plain('#1C0F0A', 0.95), [0, 0.45, -0.3]));
  for (const s of [-1, 1]) { house.add(piece(block(0.04, 0.62, 0.76, 0.006, 1), board, [s * 0.44, 0.31, 0])); const roof = group([0, 1.03, 0]); roof.rotation.z = -s * 0.664; for (let i = 0; i < 4; i++) roof.add(piece(block(0.21, 0.04, 0.98, 0.01, 1), plain('#5B6A7E', 0.7), [s * (0.09 + i * 0.16), 0.012 - i * 0.006, 0], [0, 0, s * 0.09])); house.add(roof); }
  const around: [number, number][] = [0.25, 0.2].flatMap((R, k) => { const arc = Array.from({ length: 17 }, (_, i): [number, number] => [Math.cos((i / 16) * Math.PI) * R, 0.32 + Math.sin((i / 16) * Math.PI) * R]); const line: [number, number][] = [[R, 0.04], ...arc, [-R, 0.04]]; return k ? line.reverse() : line; });
  house.add(piece(slab(flat(around), 0.03, 0.006, 1), white, [0, 0, 0.41]));
  house.add(piece(pill(0.13, 0.07, 0.4, 24, 0.105), plain('#3F74D6', 0.35, { coat: 0.5 }), [0.66, 0.03, 0.42]), piece(rod(0.09, 0.02, 20), plain('#8A5A34', 0.9), [0.66, 0.09, 0.42]));
  world.add(house);
  shine(x, 4.5, 0.9, '#FFF1D8', 15, 0.7); shine(x - 2.2, 2.6, -1.4, '#FFE7C4', 2.4, 0.5); shine(x + 2.2, 2.6, -1.4, '#FFE7C4', 2.4, 0.5);
}

/** The soap opera: its name in big letters, the twins with a mirror between them, and a living room where the dogs hear their own song. */
export function soap({ world, rnd, screen, shine }: Place): void {
  const x = screen('novela', { skin: wood('#B4773F', '#8C5427', 'x', 2.4, { coat: 0.5 }), bezel: '#2A1710', back: plain('#E58FA8', 0.8), floor: wood('#A9703C', '#84501F', 'x', 2, { coat: 0.4 }), trim: '#E2B65A' });
  const back = -3.34;
  // Two halves, as the two lives that the sisters swap.
  world.add(piece(fine(block(4.2, 4.8, 0.03, 0.005, 1), 0.4), plain('#5F9BC4', 0.8), [x + 2.24, F + 2.3, back - 0.01]));
  for (let i = 0; i < 12; i++) world.add(piece(fine(block(0.09, 4.6, 0.02, 0.005, 1), 0.8), plain(i < 6 ? '#EFA5B9' : '#79AED1', 0.8), [x - 4 + i * 0.72 + (i > 5 ? 0.2 : 0), F + 2.3, back + 0.02]));
  // The name, in two lines, on a card with bulbs around it.
  const name = group([x + 1.0, F + 2.42, back + 0.34]);
  name.scale.setScalar(0.88);
  const [one, two] = [word('CÚMPLICES', 0.5, lamp('#FFF1DC', 0.72), { wdth: 104, depth: 0.11, gap: 0.035 }), word('DE UM RESGATE', 0.4, lamp('#FFCB3D', 0.8), { wdth: 92, depth: 0.1, gap: 0.03 })];
  one.position.y = 0.68; two.position.y = 0.08;
  const wide = Math.max(one.userData.width as number, two.userData.width as number) + 0.6;
  name.add(piece(fine(block(wide, 1.62, 0.1, 0.12, 4), 0.35), plain('#6B1F5A', 0.4, { coat: 0.5 }), [0, 0.62, -0.09]), one, two);
  for (let i = 0; i < 34; i++) { const t = (i / 34) * (2 * wide + 3.24); const [px, py] = t < wide ? [t, 0] : t < wide + 1.62 ? [wide, t - wide] : t < 2 * wide + 1.62 ? [2 * wide + 1.62 - t, 1.62] : [0, 2 * wide + 3.24 - t]; name.add(piece(ball(0.036, 10), lamp('#FFE2A8', 3.2, { react: 'chase', phase: (i % 4) / 4 }), [px - wide / 2, py - 0.19, -0.02])); }
  world.add(name);
  // A mirror on the floor: on both sides there is the same girl.
  const mirror = group([TWINS.x, F, TWINS.z - 0.32]);
  const gold = metal('#E2B65A', 0.35);
  const oval = new Shape(); oval.absellipse(0, 0, 0.5, 0.86, 0, Math.PI * 2, false);
  const hole = new Shape(); hole.absellipse(0, 0, 0.41, 0.77, 0, Math.PI * 2, false);
  mirror.add(piece(slab(framed(oval, hole), 0.08, 0.02, 2, 24), gold, [0, 1.05, 0]), piece(rod(1, 0.02, 48), { ...plain('#CFE3EE', 0.06), coat: 1 }, [0, 1.05, -0.01], [Q, 0, 0], [0.42, 1, 0.78]));
  for (const s of [-1, 1]) mirror.add(piece(hose([[s * 0.52, 1.05, 0], [s * 0.56, 0.5, 0], [s * 0.42, 0.03, 0.12]], 0.03, 24, 8), gold), piece(rod(0.006, 0.6, 5), plain('#FFFFFF', 0.4), [s * 0.06 + 0.1, 1.2 - s * 0.05, 0.012], [0, 0, -0.6]));
  mirror.add(piece(ball(0.07, 16), gold, [0, 1.95, 0]));
  world.add(mirror);
  // The living room where the dogs stop.
  const set = smallTv(1.5, 1.15, 0.8, plain('#E32517', 0.35, { coat: 0.6 }), '#7FAFCF', rnd);
  world.add(at(set, x + 2.0, F + 0.5, -2.35), piece(fine(block(1.95, 0.5, 0.75, 0.05, 2), 0.4), wood('#7A4A26', '#54300F', 'x', 4), [x + 2.0, F + 0.25, -2.35]));
  world.add(piece(pill(1.35, 0.05, 0.5, 40), plain('#F4E7CE', 0.95), [x + 1.6, F, -0.35]));
  const shade = group([x + 3.6, F, -2.4]);
  shade.add(piece(rod(0.035, 1.6, 10), gold, [0, 0.8, 0]), piece(pill(0.26, 0.06, 0.4, 20), gold), piece(rod(0.36, 0.44, 26, 0.23), lamp('#FFD9A0', 1.5), [0, 1.7, 0]));
  world.add(shade);
  shine(x - 1.1, F + 3.6, 0.7, '#FFE9DA', 10, 0.6); shine(x + 2.0, F + 3.6, 0.7, '#FFF0DC', 9, 0.6); shine(TWINS.x, F + 2.0, -0.3, '#FFEBE0', 3.4, 0.5); shine(x + 3.5, F + 1.8, -2, '#FFC27A', 3);
}
