import { mrt, normalView, packNormalToRGB, vec4 } from 'three/tsl';

/** For the materials that one sees through: they add nothing to the picture of the shapes, which is what darkens the corners. */
export const UNSHAPED = mrt({ normal: vec4(0) });
/** For the ones that already say how much light leaves them: the corners do not darken it. */
export const SELF_LIT = mrt({ normal: vec4(packNormalToRGB(normalView), 0) });
