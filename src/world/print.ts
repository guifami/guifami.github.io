import { HalfFloatType, type Object3D, type PerspectiveCamera, RenderPipeline, type Scene, Vector3, type WebGPURenderer } from 'three/webgpu';
import { abs, dot, float, max, mix, mrt, normalView, output, packNormalToRGB, pass, rand, renderOutput, sample, saturate, screenSize, screenUV, smoothstep, floor, uniform, unpackRGBToNormal, vec2, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';

type N = any;

/** How much the device can take. */
export interface Tier {
  name: 'high' | 'middle' | 'low';
  /** Relief on the surfaces and reflections of the room. */
  fine: boolean;
  corners: boolean;
  blur: boolean;
  shadow: number;
  samples: number;
  /** Most pixels per point of the screen. */
  ratio: number;
}
export const TIERS: Record<Tier['name'], Tier> = {
  high: { name: 'high', fine: true, corners: true, blur: true, shadow: 3072, samples: 4, ratio: 2 },
  middle: { name: 'middle', fine: true, corners: false, blur: true, shadow: 2048, samples: 4, ratio: 1.5 },
  low: { name: 'low', fine: false, corners: false, blur: false, shadow: 1024, samples: 4, ratio: 1.4 },
};

/** From the picture that the lens takes to the one that gets to the screen. */
export class Print {
  private readonly pipeline: RenderPipeline;
  private readonly shot: N;
  private readonly lens = { distance: uniform(10), range: uniform(6), blur: uniform(1) };
  private readonly look = { bloom: uniform(0.1), flash: uniform(0), contrast: uniform(1), colour: uniform(1), tint: uniform(new Vector3(1, 1, 1)) };

  constructor(private readonly renderer: WebGPURenderer, private readonly scene: Scene, private readonly camera: PerspectiveCamera, tier: Tier) {
    const { lens, look } = this;
    const shot: N = (this.shot = pass(scene, camera, { type: HalfFloatType, samples: tier.samples }));
    if (tier.corners) {
      shot.setMRT(mrt({ output, normal: packNormalToRGB(normalView) }));
      // Both pictures have to exist before the first material is prepared. Otherwise it is made for one, and fails when the second one comes.
      shot.getTexture('normal');
    }
    const picture: N = shot.getTextureNode('output');
    const depth: N = shot.getTextureNode('depth');
    const far: N = shot.getViewZNode();
    let lit: N = picture;
    if (tier.corners) {
      const normals: N = sample((uv: N) => unpackRGBToNormal((shot.getTextureNode('normal') as N).sample(uv)));
      const corners: N = ao(depth, normals, camera);
      corners.resolutionScale = 0.5;
      corners.radius.value = 0.22;
      corners.samples.value = 12;
      corners.scale.value = 1.25;
      lit = vec4(picture.rgb.mul(mix(float(1), corners.getTextureNode().r, 0.85)), 1);
    }
    const sharp: N = tier.blur ? dof(lit, far, lens.distance, lens.range, lens.blur) : lit;
    const shine: N = bloom(sharp, 1, 0.5, 1.6);
    const seen: N = renderOutput(sharp.add(shine.mul(look.bloom)));

    const edge: N = float(1).sub(smoothstep(0.45, 1.05, screenUV.sub(0.5).length().mul(1.25)).mul(0.28));
    // Print: a little more contrast and colour.
    const curve: N = mix(seen.rgb, seen.rgb.mul(seen.rgb).mul(float(3).sub(seen.rgb.mul(2))), look.contrast.mul(0.24));
    const print: N = mix(vec3(dot(curve, vec3(0.3, 0.59, 0.11))), curve, look.colour.mul(1.03)).mul(look.tint).clamp(0, 1);
    this.pipeline = new RenderPipeline(renderer);
    this.pipeline.outputColorTransform = false;
    this.pipeline.outputNode = vec4(mix(print.mul(edge).add((rand(screenUV) as N).sub(0.5).mul(0.016)), vec3(1, 0.99, 0.95), look.flash), 1) as N;
  }

  set({ bloom: shine, flash, contrast, colour, tint }: { bloom: number; flash: number; contrast: number; colour: number; tint: [number, number, number] }): void {
    this.look.bloom.value = shine; this.look.flash.value = flash; this.look.contrast.value = contrast; this.look.colour.value = colour;
    this.look.tint.value.set(...tint);
  }
  focus(distance: number, range: number, blur: number): void {
    this.lens.distance.value = distance; this.lens.range.value = range; this.lens.blur.value = blur;
  }
  /** Prepares only what is new, for the same target and the same scene that will draw it. */
  async compile(group: Object3D): Promise<void> {
    const { renderer, shot } = this;
    if (!this.ready) { this.ready = true; return shot.compileAsync(renderer); }
    const [target, outputs] = [renderer.getRenderTarget(), renderer.getMRT()];
    renderer.setRenderTarget(shot.renderTarget);
    renderer.setMRT(shot.getMRT());
    const work = renderer.compileAsync(group, this.camera, this.scene);
    renderer.setRenderTarget(target);
    renderer.setMRT(outputs);
    await work;
  }
  private ready = false;
  render(): void {
    this.pipeline.render();
  }
}
