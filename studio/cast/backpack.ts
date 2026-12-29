import { type Group, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, type Sdf, box, carve, dented, ellipsoid, melt, mesh } from '../sculpt/sdf.ts';
import { block, group, hose, piece, pill } from '../sculpt/shapes.ts';
import { type Figure, plain } from './people.ts';
import { band } from './strap.ts';

const CLOTH: Look = { kind: 'cloth', color: '#34373E', color2: '#2A2D33', rough: 0.85 };
const PANEL: Look = { kind: 'cloth', color: '#25272C', color2: '#1D1F24', rough: 0.9 };
const ZIP = plain('#0F1013', 0.35);
const PULL = plain('#B9BDC5', 0.35);

/** The backpack of who works with technology: lead grey and black, with a place for the notebook and nothing written on it. */
export function bag(k: number): Group {
  const it = group();
  // Its back is the plane z = 0, and it grows to -Z.
  const [w, h, d] = [0.16, 0.262, 0.1];
  const main: Sdf = melt(0.05, box([0, -0.012, -d], [w, h, d], 0.07), ellipsoid([0, -0.1, -d - 0.018], [w * 0.98, h * 0.72, d * 1.05]));
  const seam = (x: number, y: number, z: number) => Math.max(0, 0.004 - Math.abs(z + 0.052) * 0.8) * 0.9;
  const body = dented(main, seam);
  it.add(piece(mesh(body, { from: [-0.24, -0.34, -0.29], to: [0.24, 0.32, 0.05] }, 0.013), CLOTH));
  // The front pocket, lower, and a smaller one above it.
  const pocket: Sdf = carve(0.012, melt(0.02, box([0, -0.12, -2 * d + 0.004], [w * 0.8, h * 0.5, 0.036], 0.03)), (x, y, z) => -(z + d));
  it.add(piece(mesh(pocket, { from: [-0.2, -0.3, -0.29], to: [0.2, 0.06, 0] }, 0.012), PANEL));
  it.add(piece(hose([[-w * 0.74, -0.02, -2 * d - 0.012], [-w * 0.5, 0.008, -2 * d - 0.0285], [0, 0.013, -2 * d - 0.031], [w * 0.5, 0.008, -2 * d - 0.0285], [w * 0.74, -0.02, -2 * d - 0.012]], 0.0042, 24, 6), ZIP));
  it.add(piece(block(0.011, 0.034, 0.005, 0.002, 1), PULL, [w * 0.5, -0.012, -2 * d - 0.036]));
  // The long zip goes around the top, from one side to the other.
  const around: P3[] = [];
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; around.push([Math.cos(a) * (w - 0.004), Math.max(-0.1, 0.25 - (1 - Math.sin(a)) ** 2 * 0.35 - 0.002), -0.108]); }
  const settle = (p: P3): P3 => { const v = new Vector3(...p); for (let i = 0; i < 6; i++) { const e = 0.004; const f = body(v.x, v.y, v.z); const n = new Vector3(body(v.x + e, v.y, v.z) - body(v.x - e, v.y, v.z), body(v.x, v.y + e, v.z) - body(v.x, v.y - e, v.z), 0).normalize(); v.addScaledVector(n, -f); } return v.toArray() as P3; };
  it.add(piece(hose(around.map(settle), 0.0046, 60, 6), ZIP));
  for (const s of [-1, 1]) it.add(piece(block(0.011, 0.036, 0.006, 0.002, 1), PULL, settle([s * (w - 0.002), 0.05, -0.108])));
  // The handle at the top, a plain leather tab, and a thin band that shines at night.
  it.add(piece(hose([[-0.045, 0.232, -0.045], [-0.04, 0.275, -0.045], [0, 0.288, -0.045], [0.04, 0.275, -0.045], [0.045, 0.232, -0.045]], 0.0088, 22, 8), PANEL));
  it.add(piece(block(0.05, 0.022, 0.006, 0.004, 1), plain('#6B4A34', 0.5), [0, 0.145, -2 * d - 0.012], [-0.1, 0, 0]));
  it.add(piece(block(w * 1.2, 0.008, 0.004, 0.002, 1), plain('#C9CED6', 0.25), [0, -0.205, -2 * d - 0.034]));
  it.scale.setScalar(k);
  return it;
}

/** Puts the backpack on somebody, with its two straps tight over the shoulders. */
export function backpack(person: Figure): void {
  const { spine, shirt, build, root } = person;
  // The elbows go around it, as they do around an instrument.
  build.pack = 1;
  const { torso: T, shoulder: S, depth: D } = build;
  root.updateMatrixWorld(true);
  const it = bag(S / 0.215);
  it.userData['load'] = true;
  // It rests on the highest point of the back.
  const y = T * 0.53;
  let z = 0;
  for (let u = -0.12; u <= 0.121; u += 0.04) for (let v = -0.18; v <= 0.181; v += 0.04) {
    let far = -D * 2.4;
    while (shirt(u, y + v, far) > 0 && far < 0) far += 0.003;
    z = Math.min(z, far);
  }
  it.position.set(0, y, z + 0.014);
  spine.add(it);
  spine.updateMatrixWorld(true);
  const at = (p: P3): Vector3 => spine.worldToLocal(it.localToWorld(new Vector3(...p)));
  for (const s of [1, -1]) {
    const top = at([s * 0.075, 0.215, -0.012]);
    const low = at([s * 0.136, -0.2, -0.03]);
    band(person, [
      top, new Vector3(s * S * 0.56, T * 0.95, -D * 0.5), new Vector3(s * S * 0.65, T * 0.98, 0), new Vector3(s * S * 0.67, T * 0.86, D * 0.8),
      new Vector3(s * S * 0.7, T * 0.58, D), new Vector3(s * S * 0.88, T * 0.34, D * 0.72), new Vector3(s * S * 1.0, T * 0.26, 0), low,
    ], PANEL, (t) => S * 0.235 * (t < 0.62 ? 1 : 1 - 0.62 * Math.min(1, (t - 0.62) / 0.06)), (t) => (t < 0.62 ? 0.017 : 0.006), new Vector3(0, 0, 1));
  }
}
