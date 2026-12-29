import { Fn, color, dot, float, fog, fract, max, mix, positionWorld, positionWorldDirection, pow, rangeFogFactor, saturate, sin, smoothstep, step, texture, vec2, vec3, vec4, floor } from 'three/tsl';
import type { Air } from './paint.ts';

type N = any;

export function haze(air: Air): N {
  const amount: N = rangeFogFactor(air.fogFrom, air.fogTo);
  const tint: N = mix(air.fogNear, air.fogHigh, smoothstep(0, 14, positionWorld.y));
  return fog(tint, amount.mul(float(1).sub(smoothstep(4, 22, positionWorld.y).mul(0.45).mul(air.morning))));
}

export function sky(air: Air): N {
  return Fn(() => {
    const d: N = (positionWorldDirection as N).normalize();
    const read = (uv: N): N => texture(air.noise, uv);
    const up: N = pow(saturate(d.y), 0.55);
    let it: N = mix(air.horizon, air.top, up);
    it = mix(it, air.ground, smoothstep(0, -0.05, d.y));
    // Sunset: ragged clouds, brighter underneath, and the sun behind the letters.
    const uv: N = vec2(d.x, d.y.mul(2.6)).div(d.z.abs().add(0.35)).mul(0.42);
    const a: N = read(uv.add(vec2(0.13, 0.07))).y;
    const b: N = read(uv.mul(2.7)).y;
    const puff: N = smoothstep(0.47, 0.72, a.mul(0.7).add(b.mul(0.3))).mul(smoothstep(0.02, 0.2, d.y));
    it = mix(it, color('#FFE3A0').mul(1.15), puff.mul(0.75).mul(air.sunset));
    const under: N = smoothstep(0.5, 0.8, read(uv.add(vec2(0.13, 0.095))).y.mul(0.7).add(b.mul(0.3)));
    it = mix(it, color('#C9501F'), under.mul(0.4).mul(smoothstep(0.08, 0.35, d.y)).mul(air.sunset));
    const sun: N = dot(d, air.sunset2);
    it = it.add(color('#FFD98A').mul(pow(saturate(sun), 90).mul(1.6)).add(color('#FFF3C8').mul(smoothstep(0.9975, 0.9988, sun).mul(9))).mul(air.sunset));
    // Morning.
    const m: N = air.morning;
    it = mix(it, color('#FFB9A6'), smoothstep(0.02, 0.14, d.y).mul(float(1).sub(smoothstep(0.14, 0.42, d.y))).mul(0.7).mul(m));
    it = it.add(color('#FFC873').mul(pow(saturate(dot(d, vec3(0.42, 0.13, -1).normalize())), 24).mul(0.75)).mul(m));
    const uw: N = vec2(d.x, d.y.mul(3.2)).mul(0.5);
    const c: N = read(uw).y.mul(0.65).add(read(uw.mul(2.3)).y.mul(0.35));
    it = mix(it, color('#FFF1E0'), smoothstep(0.52, 0.72, c).mul(0.7).mul(smoothstep(0, 0.25, d.y)).mul(m));
    // Stars.
    const grid: N = vec2(d.x, d.y).div(max(d.z.abs(), 0.2)).mul(46);
    const cell: N = floor(grid);
    const luck: N = fract(sin(dot(cell, vec2(12.9898, 78.233))).mul(43758.5453));
    const dot2: N = smoothstep(0.2, 0.02, fract(grid).sub(0.5).length());
    it = it.add(vec3(0.8, 0.9, 1).mul(dot2.mul(step(0.965, luck)).mul(smoothstep(0.02, 0.3, d.y)).mul(air.stars)));
    return vec4(it.mul(air.seen), 1);
  })();
}
