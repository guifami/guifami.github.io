import { BackSide, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshBasicNodeMaterial, MeshStandardNodeMaterial, AdditiveBlending, RGBAFormat, RepeatWrapping, SRGBColorSpace, type Texture, Vector3, Vector4 } from 'three/webgpu';
import {
  Fn, abs, attribute, cameraPosition, cameraWorldMatrix, color, cross, dFdx, dFdy, dot, exp, float, floor, fract, int, interleavedGradientNoise, ivec2, max, mix, mod, normalLocal, normalView, normalWorld, normalize,
  pmremTexture, positionGeometry, positionLocal, positionView, positionWorld, pow, reference, reflect, renderGroup, saturate, screenCoordinate, sign, sin, smoothstep, step, texture, textureLoad, uniform, varying, vec2, vec3, vec4,
  vogelDiskSample,
} from 'three/tsl';
import { type Family, LIGHT_RANGE } from './format.ts';
import type { SceneInfo } from './look.ts';
import { UNSHAPED } from './shaped.ts';

// The shading language of Three.js builds graphs whose types TypeScript cannot follow well.
type N = any;

/**
 * Shadows as a real lamp makes them: sharp at the foot of who throws them, and softer as they get farther, which is what `spread` says.
 * The library looks at five places around each point, too few for an edge as wide as that.
 */
export const penumbra = (spread: N, taps: number): N => Fn(({ depthTexture, shadowCoord, shadow }: N) => {
  const texel: N = (reference('radius', 'float', shadow) as N).setGroup(renderGroup).mul(max(positionWorld.x.negate(), 0).mul(spread).add(1)).div(shadow.mapSize.x);
  const turn: N = interleavedGradientNoise(screenCoordinate.xy).mul(Math.PI * 2);
  let all: N = float(0);
  for (let i = 0; i < taps; i++) all = all.add((texture(depthTexture, shadowCoord.xy.add((vogelDiskSample as N)(i, taps, turn).mul(texel))) as N).compare(shadowCoord.z));
  return all.div(taps);
});

/** One small square with four kinds of noise, made here. Every texture in the world comes out of it. */
export function noiseSquare(size = 256): DataTexture {
  const data = new Uint8Array(size * size * 4);
  let s = 7;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) / 4294967296;
  const grid = (n: number) => Float32Array.from({ length: n * n }, rnd);
  const layers = [4, 8, 16, 32, 64, 128].map((n) => ({ n, g: grid(n) }));
  const read = ({ n, g }: { n: number; g: Float32Array }, u: number, v: number) => {
    const [x, y] = [u * n, v * n];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const f = (t: number) => t * t * (3 - 2 * t);
    const [a, b] = [f(x - i), f(y - j)];
    const at = (p: number, q: number) => g[(p % n) + n * (q % n)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [u, v, o] = [x / size, y / size, (y * size + x) * 4];
    let [soft, w, sum] = [0, 1, 0];
    for (const layer of layers.slice(0, 5)) { soft += read(layer, u, v) * w; sum += w; w *= 0.55; }
    data[o] = rnd() * 255; // grain
    data[o + 1] = (soft / sum) * 255; // clouds
    data[o + 2] = (read(layers[4], u, v) * 0.6 + read(layers[5], u, v) * 0.4) * 255; // leather
    data[o + 3] = read(layers[2], u, v) * 255; // big spots
  }
  const it = new DataTexture(data, size, size, RGBAFormat);
  it.wrapS = it.wrapT = RepeatWrapping;
  it.minFilter = LinearMipmapLinearFilter;
  it.magFilter = LinearFilter;
  it.generateMipmaps = true;
  it.anisotropy = 4;
  it.needsUpdate = true;
  return it;
}

/** Everything that changes from one place of the world to another, or with the music. All sets share it. */
export class Air {
  readonly noise = noiseSquare();
  readonly time = uniform(0);
  /** Kick, snare and melody, from 0 to 1. */
  readonly kick = uniform(0);
  readonly snare = uniform(0);
  readonly tune = uniform(0);
  /** Sixteenth notes since the start. */
  readonly tick = uniform(0);
  /** How much the light fails, in the incident. */
  readonly fault = uniform(0);
  readonly keyDir = uniform(new Vector3(0, 1, 0));
  readonly keyRgb = uniform(new Color());
  readonly rimDir = uniform(new Vector3(0, 0, -1));
  readonly rimRgb = uniform(new Color());
  readonly top = uniform(new Color());
  readonly horizon = uniform(new Color());
  readonly ground = uniform(new Color());
  readonly seen = uniform(1);
  readonly power = uniform(1);
  readonly fogNear = uniform(new Color());
  readonly fogHigh = uniform(new Color());
  readonly fogFrom = uniform(20);
  readonly fogTo = uniform(80);
  readonly sunset = uniform(0);
  readonly morning = uniform(0);
  readonly stars = uniform(0);
  /** Where the sun of the sunset is, so that it follows the camera. */
  readonly sunset2 = uniform(new Vector3(0.03, 0.165, -1).normalize());

  /** How much of the key light there is out of the pools of the two follow spots: x, z, radius and floor. */
  readonly dim = uniform(1);
  readonly pools = [uniform(new Vector4(0, 0, 1, 0)), uniform(new Vector4(0, 0, 1, 0))] as const;

  /** Takes the light of a place, or of the middle of the way between two. */
  mix(a: SceneInfo, b: SceneInfo, t: number): { exposure: number; bloom: number } {
    const n = (x: number, y: number) => x + (y - x) * t;
    const c = (node: N, x: string, y: string, px = 1, py = 1) => node.value.copy(C1.set(x).multiplyScalar(px)).lerp(C2.set(y).multiplyScalar(py), t);
    const dir = (i: SceneInfo, out: Vector3) => out.set(...i.key.from).sub(V2.set(...i.key.to)).normalize();
    this.keyDir.value.copy(dir(a, V1)).lerp(dir(b, V3), t).normalize();
    c(this.keyRgb, a.key.color, b.key.color, a.key.power, b.key.power);
    const [ra, rb] = [a.rim ?? DARK, b.rim ?? DARK];
    this.rimDir.value.set(...ra.from).normalize().lerp(V1.set(...rb.from).normalize(), t).normalize();
    c(this.rimRgb, ra.color, rb.color, ra.power, rb.power);
    c(this.top, a.sky.top, b.sky.top); c(this.horizon, a.sky.horizon, b.sky.horizon); c(this.ground, a.sky.ground, b.sky.ground);
    this.seen.value = n(a.sky.seen ?? a.sky.power, b.sky.seen ?? b.sky.power);
    this.power.value = n(a.sky.power, b.sky.power);
    const [fa, fb] = [a.fog ?? CLEAR(a), b.fog ?? CLEAR(b)];
    c(this.fogNear, fa.color, fb.color); c(this.fogHigh, fa.high ?? fa.color, fb.high ?? fb.color);
    this.fogFrom.value = n(fa.from, fb.from); this.fogTo.value = n(fa.to, fb.to);
    this.sunset.value = n(a.mood?.sunset ?? 0, b.mood?.sunset ?? 0);
    this.morning.value = n(a.mood?.morning ?? 0, b.mood?.morning ?? 0);
    this.stars.value = n(a.mood?.stars ?? 0, b.mood?.stars ?? 0);
    return { exposure: n(a.exposure, b.exposure), bloom: n(a.bloom, b.bloom) };
  }
}
const [C1, C2] = [new Color(), new Color()];
const [V1, V2, V3] = [new Vector3(), new Vector3(), new Vector3()];
const DARK = { from: [0, 0.5, -1] as [number, number, number], color: '#000000', power: 0 };
const CLEAR = (i: SceneInfo) => ({ color: i.sky.horizon, high: undefined as string | undefined, from: 60, to: 200 });

/** Columns of the table of joints: three rows of the matrix and six sides of light. */
export const JOINT_WIDTH = 9;

/** The picture inside a wet floor says how high each thing is, in parts of this many metres. */
export const ECHO_HIGH = 16;

/** The materials of one set. */
export class Paint {
  private readonly envs: N[] = [];
  private readonly made = new Map<string, MeshStandardNodeMaterial | MeshBasicNodeMaterial>();
  constructor(private readonly air: Air, private mirror: Texture, private readonly photos: Record<string, Texture>, private readonly fine: boolean) {}

  reflectFrom(env: Texture): void {
    this.mirror = env;
    for (const node of this.envs) node.value = env;
  }
  dispose(): void {
    for (const it of this.made.values()) it.dispose();
  }

  material(family: Family, photo: string | undefined, joints: DataTexture | null): MeshStandardNodeMaterial | MeshBasicNodeMaterial {
    const name = `${family}/${photo ?? ''}/${joints ? 'live' : 'still'}`;
    let it = this.made.get(name);
    if (!it) this.made.set(name, (it = family === 'beam' ? this.beam() : this.surface(family, photo, joints)));
    return it;
  }

  /** Light that can be seen in the air. */
  private beam(): MeshBasicNodeMaterial {
    const it = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false, mrtNode: UNSHAPED });
    const tint: N = pow(attribute('tint', 'vec4') as N, vec4(2.2));
    const mat: N = attribute('mat', 'vec4');
    const facing: N = abs(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))));
    const along: N = (attribute("own", "vec4") as N).y.add(0.5);
    const dust: N = (texture(this.air.noise, positionWorld.xy.mul(0.11).add(vec2(this.air.time.mul(0.012), this.air.time.mul(-0.02)))) as N).y;
    it.colorNode = vec4(tint.rgb.mul(mat.z.mul(mat.z).mul(10)).mul(pow(facing, 1.6)).mul(smoothstep(0, 1, along)).mul(dust.mul(0.9).add(0.4)).mul(this.glow()), 1);
    return it;
  }

  /** How each lamp answers to the music. */
  private glow(): N {
    const { kick, snare, tune, tick, fault, time } = this.air;
    const code: N = floor((attribute('position', 'vec4') as N).w.mul(32767).add(0.5));
    const kind: N = mod(code, 8);
    const phase: N = floor(code.div(8)).div(64);
    const is = (k: number): N => step(abs(kind.sub(k)), 0.5);
    const blink: N = step(0.42, fract(sin(floor(tick.mul(0.5)).add(phase.mul(64)).mul(12.9898)).mul(43758.5453)));
    const run: N = exp(fract(positionWorld.x.mul(0.09).sub(time.mul(0.55)).add(phase)).mul(-7));
    const bad: N = step(fault, fract(sin(floor(time.mul(11).add(phase.mul(37))).mul(78.233)).mul(43758.5453)));
    return varying(
      float(1).add(is(1).mul(blink.mul(1.1).sub(0.85))).add(is(2).mul(kick.mul(1.5).sub(0.55))).add(is(3).mul(tune.mul(1.4).sub(0.5)))
        .add(is(5).mul(bad.sub(1).mul(0.93))).add(is(6).mul(run.mul(5).sub(0.8))).add(snare.mul(0)),
    );
  }

  /** Puts each point where it is, and says how much light gets there and how high it is. */
  private stand(it: MeshStandardNodeMaterial | MeshBasicNodeMaterial, joints: DataTexture | null): { light: N; high: N; normal: N } {
    const { air } = this;
    const spot: N = attribute('position', 'vec4');
    const span: N = (uniform(1) as N).onObjectUpdate(({ object }: any) => object.userData.k ?? 1);
    const corner: N = (uniform(new Vector3()) as N).onObjectUpdate(({ object }: any, self: any) => self.value.fromArray(object.userData.o ?? [0, 0, 0]));
    const own: N = (attribute('normal', 'vec4') as N).xyz;
    if (joints) {
      const id: N = int(spot.w.mul(32767).add(0.5));
      const cell = (c: number): N => textureLoad(joints, ivec2(int(c), id));
      const [r0, r1, r2] = [cell(0), cell(1), cell(2)];
      const turn = (n: N): N => normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
      const p: N = vec4(positionGeometry.mul(span).add(corner), 1);
      it.positionNode = Fn(() => {
        normalLocal.assign(turn(own));
        return vec3(dot(r0, p), dot(r1, p), dot(r2, p));
      })();
      const n: N = turn(own);
      const q: N = n.mul(n);
      const side = (a: N, b: N, v: N): N => mix(b.xyz, a.xyz, step(0, v));
      return { light: varying(side(cell(3), cell(4), n.x).mul(q.x).add(side(cell(5), cell(6), n.y).mul(q.y)).add(side(cell(7), cell(8), n.z).mul(q.z))), high: varying(dot(r1, p)), normal: varying(n) };
    }
    // The crowd jumps with the kick, each one at its own height.
    const code: N = floor(spot.w.mul(32767).add(0.5));
    const phase: N = floor(code.div(8)).div(64);
    const hop: N = step(abs(mod(code, 8).sub(4)), 0.5).mul(abs(sin(air.tick.mul(Math.PI / 8).add(phase.mul(1.3)))).mul(0.13).mul(phase.mul(0.7).add(0.5)));
    it.positionNode = positionGeometry.add(vec3(0, hop.div(span), 0));
    const c: N = attribute('light', 'vec4');
    const root: N = c.rgb.mul(c.a);
    return { light: varying(root.mul(root).mul(LIGHT_RANGE)), high: varying(positionGeometry.y.mul(span).add(corner.y)), normal: varying(own) };
  }

  /** For the picture inside a wet floor: the plain colour of a thing in its light. The fourth number is how high it is. */
  echo(joints: DataTexture | null): MeshBasicNodeMaterial {
    const it = new MeshBasicNodeMaterial({ fog: false });
    const { light, high, normal } = this.stand(it, joints);
    const mat: N = attribute('mat', 'vec4');
    const tint: N = varying(pow((attribute('tint', 'vec4') as N).rgb, vec3(2.2)));
    const key: N = this.air.keyRgb.mul(saturate(dot(normal, this.air.keyDir)));
    const glow: N = mat.z.mul(mat.z).mul(10).mul(joints ? 1 : this.glow());
    it.fragmentNode = vec4(tint.mul(light.add(key).add(glow)), high.div(ECHO_HIGH));
    return it;
  }

  private surface(family: Family, photo: string | undefined, joints: DataTexture | null): MeshStandardNodeMaterial {
    const { air, fine } = this;
    const it = new MeshStandardNodeMaterial();
    const { light } = this.stand(it, joints);

    const tone: N = attribute('tint', 'vec4');
    const base: N = varying(pow(tone.rgb, vec3(2.2)));
    const mat: N = attribute('mat', 'vec4');
    const { tint, rough, relief } = this.pattern(family, photo, base, tone.a, !!joints);
    const [metal, coat, soft]: N[] = [mat.x, mat.y, mat.w];
    const glow: N = mat.z.mul(mat.z).mul(10);
    const bent: N = relief ? this.bump(relief, normalView) : normalView;
    if (relief) it.normalNode = bent;
    const nw: N = relief ? normalize(bent.transformDirection(cameraWorldMatrix)) : normalWorld;
    const toEye: N = normalize(cameraPosition.sub(positionWorld));
    const facing: N = saturate(dot(nw, toEye));

    // Reflection of the room, dimmer where little light gets.
    const mirror: N = this.reflection(reflect(toEye.negate(), nw), rough);
    const f0: N = mix(vec3(0.04), tint, metal);
    const f: N = f0.add(max(vec3(float(1).sub(rough)), f0).sub(f0).mul(pow(float(1).sub(facing), 5)));
    const shade: N = joints ? float(1) : saturate(dot(light, vec3(0.33)).mul(4).add(0.25));
    let extra: N = tint.mul(float(1).sub(metal)).mul(light).add(mirror.mul(f).mul(shade));
    if (fine || family !== 'solid') {
      const edge: N = float(0.04).add(float(0.96).mul(pow(float(1).sub(saturate(dot(normalWorld, toEye))), 5)));
      extra = extra.add(this.reflection(reflect(toEye.negate(), normalWorld), float(0.06)).mul(edge).mul(coat).mul(shade));
    }
    // Light that goes round the corner, as in skin, felt and vinyl.
    const d: N = dot(nw, air.keyDir);
    const wrap: N = max(saturate(d.add(0.55).div(1.55)).sub(saturate(d)), 0);
    extra = extra.add(tint.mul(mix(vec3(1), vec3(1, 0.42, 0.28), 0.6)).mul(air.keyRgb).mul(wrap).mul(soft));
    if (joints) {
      const edge: N = pow(float(1).sub(facing), 2.6).mul(saturate(dot(nw, air.rimDir).mul(1.4).add(0.25)));
      extra = extra.add(air.rimRgb.mul(edge).mul(tint.mul(0.7).add(0.3)));
      extra = extra.add(tint.mul(glow));
    } else extra = extra.add(tint.mul(glow).mul(this.glow()));
    it.colorNode = tint;
    it.roughnessNode = rough;
    it.metalnessNode = metal;
    it.emissiveNode = extra;
    it.envMapIntensity = 0;
    // On a dark stage, the key light becomes two follow spots.
    const pool = (at: N): N => {
      const down: N = positionWorld.xz.sub(air.keyDir.xz.div(air.keyDir.y).mul(positionWorld.y.sub(at.w)));
      return float(1).sub(smoothstep(at.z.mul(0.72), at.z, down.sub(at.xy).length()));
    };
    (it as N).receivedShadowNode = Fn(([shadow]: N[]) => shadow.mul(mix(air.dim, float(1), max(pool(air.pools[0]), pool(air.pools[1])))));
    return it;
  }

  private reflection(dir: N, rough: N): N {
    if (this.fine) {
      const node: N = pmremTexture(this.mirror, dir, rough);
      this.envs.push(node);
      return node;
    }
    // On weaker devices the room is only its sky, its floor and one big lamp.
    const { top, horizon, ground, power, keyDir, keyRgb } = this.air;
    const sky: N = mix(mix(horizon, top, saturate(dir.y)), ground, smoothstep(0.1, -0.25, dir.y)).mul(power).mul(0.8);
    return sky.add(keyRgb.mul(pow(saturate(dot(dir, keyDir)), mix(float(90), float(4), rough))).mul(mix(float(1.6), float(0.1), rough)));
  }

  private bump(height: N, normal: N): N {
    return Fn(() => {
      const [px, py]: N[] = [dFdx(positionView), dFdy(positionView)];
      const [r1, r2]: N[] = [cross(py, normal), cross(normal, px)];
      const det: N = dot(px, r1);
      const slope: N = sign(det).mul(dFdx(height).mul(r1).add(dFdy(height).mul(r2)));
      return normalize(abs(det).mul(normal).sub(slope));
    })();
  }

  /** Noise laid on the three sides of the thing, so that it never stretches. */
  private wrap(own: N, k: number, channel: 'x' | 'y' | 'z' | 'w'): N {
    const n: N = abs(normalize(varying((attribute('normal', 'vec4') as N).xyz)));
    const w: N = pow(n, vec3(4));
    const read = (uv: N): N => (texture(this.air.noise, uv.mul(k)) as N)[channel];
    return read(own.zy).mul(w.x).add(read(own.xz).mul(w.y)).add(read(own.xy).mul(w.z)).div(w.x.add(w.y).add(w.z));
  }

  private pattern(family: Family, photo: string | undefined, base: N, r: N, live: boolean): { tint: N; rough: N; relief: N | null } {
    const own: N = family === 'solid' ? null : (attribute('own', 'vec4') as N).xyz;
    const extra = (name: string): N => varying(pow((attribute(name, 'vec4') as N).rgb, vec3(2.2)));
    const n: N = abs(normalize(varying((attribute('normal', 'vec4') as N).xyz)));
    switch (family) {
      case 'wood': {
        const second = extra('tint2');
        const along: N = own.x;
        const across: N = own.y.add(own.z.mul(0.63));
        const drift: N = (texture(this.air.noise, vec2(along.mul(0.07), across.mul(0.12))) as N).y;
        const ring: N = fract(across.mul(0.9).add(drift.mul(5)));
        const band: N = smoothstep(0, 0.75, ring).mul(float(1).sub(smoothstep(0.82, 1, ring)));
        const fibre: N = (texture(this.air.noise, vec2(along.mul(0.05), across.mul(1.7))) as N).z;
        const t: N = saturate(band.mul(0.72).add(fibre.sub(0.5).mul(0.75)));
        return { tint: mix(base, second, t), rough: r.add(fibre.sub(0.5).mul(0.12)), relief: this.fine ? fibre.mul(0.002) : null };
      }
      case 'plaid': {
        const u: N = mix(own.x, own.z, smoothstep(0.5, 0.9, n.x));
        const v: N = own.y;
        const line = (c: N, at: number, w: number): N => {
          const f: N = abs(fract(c.sub(at)).sub(0.5)).sub(0.5).abs();
          return float(1).sub(smoothstep(w * 0.5 - 0.012, w * 0.5 + 0.012, f));
        };
        const big: N = line(u, 0, 0.36).add(line(v, 0, 0.36)).mul(0.5);
        const thin: N = max(line(u, 0.5, 0.075), line(v, 0.5, 0.075));
        return { tint: mix(mix(base, extra('tint2'), big), extra('tint3'), thin.mul(0.8)), rough: r, relief: null };
      }
      case 'tolex': {
        const bumps: N = this.wrap(own, 1, 'z');
        return { tint: base.mul(bumps.mul(0.5).add(0.72)), rough: r, relief: this.fine ? bumps.mul(0.006) : null };
      }
      case 'grille': {
        const [a, b]: N[] = [sin(own.x.mul(6.28)), sin(own.y.mul(6.28))];
        const weave: N = a.mul(b).mul(0.5).add(0.5);
        const stripe: N = smoothstep(0.78, 0.9, fract(own.x.div(8))).mul((attribute('tint2', 'vec4') as N).w);
        return { tint: mix(mix(extra('tint2'), base, weave), extra('tint3'), stripe), rough: r, relief: this.fine ? weave.mul(0.002) : null };
      }
      case 'rug': {
        const pile: N = this.wrap(own, 3.2, 'x');
        const d: N = own.xz.length();
        const bands: N = fract(d);
        const tint: N = mix(base, extra('tint2'), smoothstep(0.48, 0.52, bands));
        const zig: N = abs(fract(own.z.div(max(d, 0.01)).asin().mul(6)).sub(0.5));
        const line: N = bands.add(zig.mul(0.12));
        return { tint: mix(tint, extra('tint3'), smoothstep(0.42, 0.44, line).mul(float(1).sub(smoothstep(0.53, 0.55, line)))).mul(pile.mul(0.4).add(0.8)), rough: r, relief: null };
      }
      case 'photo':
        // A picture may have a filter, against a light that is too warm or too strong for its whites.
        return { tint: (texture(this.photos[photo!], own.xy) as N).rgb.mul(mix(vec3(1), extra('tint3'), (attribute('tint2', 'vec4') as N).w)), rough: r, relief: null };
      default: {
        const weave: N = varying((attribute('normal', 'vec4') as N).w);
        if (!this.fine) return { tint: base, rough: r, relief: null };
        const place: N = live ? positionGeometry.mul(0.55) : positionWorld;
        const dust: N = this.wrap(place, 1.3, 'y');
        const grain: N = this.wrap(place, live ? 13 : 9, 'z');
        return { tint: base.mul(dust.mul(0.1).add(0.95)).mul(mix(float(1), grain.mul(0.35).add(0.82), weave)), rough: r.add(dust.sub(0.5).mul(0.14)).clamp(0.05, 1), relief: grain.mul(mix(float(0.0004), float(0.0011), weave)).mul(step(0.25, r)) };
      }
    }
  }
}

export function photoTexture(it: Texture): Texture {
  it.colorSpace = SRGBColorSpace;
  it.anisotropy = 8;
  return it;
}
void [color, BackSide, positionLocal];
