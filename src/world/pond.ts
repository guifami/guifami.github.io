import { Color, Group, HalfFloatType, LinearMipmapLinearFilter, type Material, Mesh, type PerspectiveCamera, RenderTarget, RendererUtils, Scene, Vector2, type Vector3, type WebGPURenderer } from 'three/webgpu';
import { cameraPosition, clamp, float, log2, max, positionWorld, screenSize, screenUV, texture, uniform, vec2, vec3 } from 'three/tsl';
import { ECHO_HIGH } from './paint.ts';

type N = any;
const SIZE = new Vector2();
const NIGHT = new Color(0, 0, 0);

/**
 * A wet floor. The set is drawn once more, upside down, in a small picture of plain colours, and the stone shows it again: sharp where
 * a thing touches the floor, and softer the higher it goes. That is what the eye takes for real.
 */
export class Pond {
  /** Nobody pays for it while the floor is not on the screen. */
  awake = true;
  private readonly scene = new Scene();
  private readonly root = new Group();
  private readonly target = new RenderTarget(8, 8, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  private readonly picture: N = texture(this.target.texture, screenUV);
  /** How many pixels of the picture there are in one unit of the slope of a ray. */
  private readonly lens = uniform(500);
  private readonly twins: [of: Mesh, it: Mesh][] = [];
  private readonly state = {} as ReturnType<typeof RendererUtils.resetRendererState>;

  /** `scale` is the size of the picture, in parts of the one on the screen. `taps` is how many times the stone reads it. */
  constructor(private readonly scale: number, private readonly taps: number) {
    this.scene.add(this.root);
  }
  /** Puts a thing in the water. Its material there is its own: it never shares a program with the ones of the lens. */
  add(of: Mesh, material: Material): void {
    if (!material.userData['pond']) { const own = material.customProgramCacheKey(); material.customProgramCacheKey = () => `pond-${own}`; material.userData['pond'] = true; }
    const it = new Mesh(of.geometry, material);
    it.userData = of.userData; it.frustumCulled = of.frustumCulled; it.renderOrder = of.renderOrder;
    this.root.add(it);
    this.twins.push([of, it]);
  }
  draw(renderer: WebGPURenderer, camera: PerspectiveCamera, at: Vector3): void {
    const { root, target, scale } = this;
    root.position.copy(at);
    root.scale.y = -1;
    for (const [of, it] of this.twins) { it.visible = of.visible; it.position.copy(of.position); it.quaternion.copy(of.quaternion); it.scale.copy(of.scale); }
    renderer.getDrawingBufferSize(SIZE);
    const [w, h] = [Math.max(8, Math.round(SIZE.x * scale)), Math.max(8, Math.round(SIZE.y * scale))];
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    this.lens.value = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    RendererUtils.resetRendererState(renderer, this.state);
    renderer.setClearColor(NIGHT, 1);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, camera);
    RendererUtils.restoreRendererState(renderer, this.state);
  }
  /** Prepares its programs, so that the first picture does not stop the walk. */
  async compile(renderer: WebGPURenderer, camera: PerspectiveCamera): Promise<void> {
    RendererUtils.resetRendererState(renderer, this.state);
    renderer.setRenderTarget(this.target);
    const work = renderer.compileAsync(this.scene, camera);
    RendererUtils.restoreRendererState(renderer, this.state);
    await work;
  }

  /**
   * What the floor shows at the point that is being painted. `rough` goes from 0, still water, to about 0.3, honed stone. `tilt` is how
   * much the floor leans there, along the picture and away from the eye.
   */
  shine(rough: N, tilt: N): N {
    const eye: N = cameraPosition.sub(positionWorld);
    const away: N = eye.length();
    const rise: N = eye.y.div(away).max(0.01);
    const read = (uv: N, level: N): N => (this.picture.sample(uv) as N).level(level);
    // How far the ray goes from the floor to the thing that it finds, and what part of the way to the eye that is.
    const high: N = read(screenUV, float(2.5)).w.mul(ECHO_HIGH);
    const go: N = high.div(rise);
    const part: N = go.div(go.add(away));
    const spread: N = rough.mul(part).mul(this.lens);
    // The reflection of a rough floor is always longer than it is wide, along the way to the eye.
    const bent: N = screenUV.add(tilt.mul(part));
    const level: N = clamp(log2(max(spread.mul(1.1), 1)), 0, 6);
    const long: N = spread.mul(1.9).div(screenSize.y.mul(this.scale));
    const wide: N = spread.mul(0.55).div(screenSize.x.mul(this.scale));
    let sum: N = vec3(0);
    let all = 0;
    for (let i = 0; i < this.taps; i++) {
      const t = this.taps > 1 ? (i / (this.taps - 1)) * 2 - 1 : 0;
      const weight = Math.exp(-t * t * 1.6);
      all += weight;
      sum = sum.add(read(bent.add(vec2(wide.mul(Math.sin(i * 2.4)), long.mul(t))), level).xyz.mul(weight));
    }
    return sum.div(all);
  }

  dispose(): void {
    this.target.dispose();
    this.root.traverse((it) => it instanceof Mesh && (it.material as Material).dispose());
  }
}
