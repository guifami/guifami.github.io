import { LIFT, PARTS, PLATE, SCREENS, SCREEN_FLOOR, YEARS as track } from '../../app/domain/journey.ts';
import type { Act, LiveSet, Moment, Mood, Rig } from '../world.ts';
import type { Shot } from '../look.ts';
import { GIGS, gigAt, playGigs, program } from './gigs.ts';
import { playHosts } from './hosts.ts';
import { playRaul, polish } from './raul.ts';
import { dive, burst } from './dive.ts';
import { HOUSE, LEAD, calm, clamp, ease, hide, lerp, mixShots, ramp, side, travel, trot, window, type Walk } from './common.ts';

/** Where the flash goes off, and how long the picture stays. */
export const CLICK = { jump: 33.4, pose: 34.6, flash: 34.9, free: 38.4 } as const;
const MIDDLE = (SCREENS.clique[0] + SCREENS.clique[1]) / 2;

/** Where the dogs sit to listen, from the middle of each of these stages. */
const LISTEN = [['todo', 2.02], ['jo', 2.62], ['ratinho', 2.75], ['teleton', 2.35]] as const;

const LOOKS: Partial<Record<keyof typeof SCREENS, Mood>> = {
  raul: { tint: [1, 1, 1.02], contrast: 1.12, colour: 1.06 },
  estudio: { tint: [1.03, 1, 0.97], contrast: 1.1 },
  todo: { tint: [1.03, 1, 0.96], contrast: 1.05 },
  jo: { tint: [0.98, 0.98, 1.06], exposure: 1.45, contrast: 1.2, colour: 0.95 },
  ratinho: { tint: [1.02, 1, 0.98], contrast: 1.12, colour: 1.06 },
  teleton: { tint: [1, 0.99, 1.03], exposure: 1.05, contrast: 1.1, colour: 1.05 },
  novela: { tint: [1.04, 0.99, 0.94], contrast: 1.08 },
  filme: { tint: [1, 0.98, 1.05], exposure: 1.12, contrast: 1.18, colour: 1.06 },
};

/** All of it in the metres of the whole studio. The parts are made of it below. */
const years = {
  camera({ x, tall }: Moment): Shot {
    let shot = side(x, calm(track, x) * 0.6, tall, { fov: 31 });
    shot = program(shot, x, tall);
    // On a phone it goes back at the soap opera, so that its name is read in one piece.
    if (tall > 0.5) {
      const [from, to] = SCREENS.novela;
      const at = lerp((from + to) / 2 + 0.6, x, 0.2);
      shot = mixShots(shot, { at: [at, SCREEN_FLOOR + 3.1, 14.8], look: [at, SCREEN_FLOOR + 3, 0], fov: 40, focus: [14.4, 6, 0.5] }, window(x, from + 2.2, to - 2.2, 1.3));
    }
    // For the picture, the camera goes to the middle and gets low, as on the cover.
    const click = ramp(x, 32.4, 34.4) * (1 - ramp(x, 38, 40));
    const cover = tall > 0.5
      ? { at: [MIDDLE, 1.1, 12.2], look: [MIDDLE, 2.25, 0], fov: 36, focus: [12, 5, 0.6] } as const
      : { at: [MIDDLE, 0.8, 7.4], look: [MIDDLE, 1.5, 0], fov: 32, focus: [7.2, 4.4, 0.8] } as const;
    return dive(mixShots(shot, cover as any, click), x - track.length, tall, (at) => track.at(Math.max(0, at + track.length)).y, track.length);
  },

  play(set: LiveSet, m: Moment): Mood {
    const { x } = m;
    // Each part only has the figures that it needs.
    const get = (name: string) => set.rigs.get(name);
    hide(...set.rigs.values());
    const [guiCover, rafaCover, golden, dalmatian, cd] = ['gui-capa', 'rafa-capa', 'golden', 'dalmata', 'cd'].map(get);
    const go = (name: string, at: number, how: Walk) => { const it = get(name); if (it) travel(it, track, at, m, how); };
    const behind = x - 1.05;
    /** They change clothes at the frame of the screen. */
    const wears = (at: number) => (at > SCREENS.clipe[0] + 0.3 && at < SCREENS.clipe[1] - 0.3 ? 'clipe' : 'tv');
    const posing = x > CLICK.pose && x < CLICK.free;
    if (posing) {
      const hop = Math.max(0, 1 - (x - CLICK.pose) * 5) * 0.2;
      [guiCover, rafaCover].forEach((it, i) => { if (!it) return; it.reset(); it.visible = true; it.root.position.set(MIDDLE + (i ? 0.98 : -0.98), hop, i ? 0.5 : 0.4); it.root.rotation.set(0, i ? -0.12 : 0.16, 0); });
    } else {
      if (!gigAt(x)) go(`gui-${wears(x)}`, x, { z: 0.08 });
      if (!gigAt(behind)) go(`rafa-${wears(behind)}`, behind, { z: -0.62, shift: 0.31 });
    }
    playGigs(set, track, m, behind);
    playRaul(set, m);
    playHosts(set, m);

    // The dogs come out of the house right after “O Meu Cão”, one and then the other, and go in front from there on. At the
    // soap opera they sit down, to listen to their own song, and there they stay.
    if (x < SCREENS.novela[1] + 13) {
      const { tall } = m;
      const last = SCREENS.novela[0] + 5.8;
      const follow = (dog: Rig | undefined, born: number, lead: number, z: number, place: number, beside: number, face: number) => {
        const t = clamp((x - born) / 1.2);
        if (t <= 0 || !dog) return;
        // While the two are on a stage, the dogs sit beside them.
        const stage = LISTEN.find(([id]) => Math.abs(x - GIGS[id].at) < 2.8);
        const show = stage ? GIGS[stage[0]].at : 0;
        const listen = stage ? ramp(x, show - 2.7, show - 1.5) * (1 - ramp(x, show + 1.4, show + 2.6)) : 0;
        const at = lerp(Math.min(x + lead, place), show + (stage?.[1] ?? 0) + beside, listen);
        const proud = Math.max(ramp(x, place - lead, place - lead + 1), ramp(listen, 0.7, 1));
        const still = at === place || proud > 0.5;
        const out = ease(t);
        trot(dog, track, lerp(HOUSE.x, at, out), { ...m, rest: still ? 1 : m.rest, way: still ? 1 : m.way }, { z: lerp(HOUSE.z + 0.2, z, out), lift: Math.sin(t * Math.PI) * 0.24, sit: proud, size: lerp(0.5, 1.12, clamp(t * 1.8)), look: proud * lerp(-0.25, 0.75, listen), y: at === place ? SCREEN_FLOOR : undefined });
        const turn = dog.root.rotation;
        turn.y = lerp(m.way >= 0 ? -Math.PI / 2 : Math.PI * 1.5, turn.y, out);
        // Seated, they show their faces: at the Todo Seu they look at the two of them, and at the soap opera at who is here.
        if (proud > 0) turn.y = lerp(turn.y, lerp(face, -2.3, listen), proud);
      };
      follow(golden, HOUSE.opens, lerp(LEAD, 0.95, tall), 0.6, last, 0, -0.75);
      follow(dalmatian, HOUSE.opens + 0.7, lerp(1.95, 1.5, tall), -0.45, last + 1.2, 0.84, -1.0);
    }

    // The record comes out of the flash and falls in the bag of Gui.
    if (cd && x > CLICK.flash && x < 41) {
      const show = ramp(x, CLICK.flash, CLICK.flash + 0.7);
      const away = ease((x - 38) / 1.7);
      const here = track.at(Math.min(x, 40.4));
      cd.visible = true;
      const beat = m.pulse.kick * 0.02;
      cd.root.position.set(lerp(MIDDLE, x - 0.15, away), lerp(lerp(2.6, m.tall > 0.5 ? 4.2 : 3.12, show), here.y + 0.75, away) + Math.sin(away * Math.PI) * 0.9, lerp(m.tall > 0.5 ? 0.6 : -0.4, -0.1, away));
      cd.root.scale.setScalar(Math.max(0.001, lerp(0.95 * show, 0.12, away)) * (1 + beat));
      cd.root.rotation.set(0, Math.sin(m.pulse.time * 0.9) * 0.16 * (1 - away) + away * 7, 0.05 * (1 - away));
      if (away >= 1) cd.visible = false;
    }

    const mood: Mood = { contrast: 1, colour: 1, tint: [1, 1, 1], exposure: 1 + burst(x - track.length) * 0.7, flash: 0 };
    for (const [id, look] of Object.entries(LOOKS)) {
      const [a, b] = SCREENS[id as keyof typeof SCREENS];
      const w = window(x, a + 1.1, b - 1.1, 0.8);
      if (!w) continue;
      mood.contrast! += ((look.contrast ?? 1) - 1) * w;
      mood.colour! += ((look.colour ?? 1) - 1) * w;
      mood.exposure! += ((look.exposure ?? 1) - 1) * w;
      look.tint?.forEach((v, i) => (mood.tint![i] += (v - 1) * w));
    }
    const since = x - CLICK.flash;
    mood.flash = since > -0.12 && since < 1.3 ? (since < 0 ? 1 + since / 0.12 : clamp(1 - since / 1.3) ** 2) : 0;
    return mood;
  },
};

/** One part of the years of television, with its own zero. */
function part(id: (typeof PARTS)[number]['id']): Act {
  const { from, to } = PARTS.find((p) => p.id === id)!;
  return {
    length: to - from,
    camera(m) {
      const shot = years.camera({ ...m, x: m.x + from });
      return { ...shot, at: [shot.at[0] - from, shot.at[1], shot.at[2]], look: [shot.look[0] - from, shot.look[1], shot.look[2]] };
    },
    play(set, m) {
      const mood = years.play(set, { ...m, x: m.x + from });
      // Past the ends, the next part has its own copy of who walks.
      const here = m.x >= 0 && m.x < to - from;
      for (const it of set.rigs.values()) {
        if (!here && it.name.match(/^(gui|rafa)-|^golden$|^dalmata$|^cd$/)) it.visible = false;
        if (it.visible) it.root.position.x -= from;
      }
      // The plate of the lift is the one of the theatre until the two of them get off.
      const plate = set.rigs.get('plataforma');
      if (plate) { plate.visible = m.x >= 0; plate.root.position.set(PLATE.middle[0] - LIFT.x, 0, PLATE.middle[1]); }
      return mood;
    },
  };
}
export const tv: Act = { ...part('tv'), dress: (set, _air, fine) => polish(set, fine) };
export const programas = part('programas');
export const telas = part('telas');
