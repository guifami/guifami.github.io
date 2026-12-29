import type { Set3D } from '../build.ts';
import { years } from './tv.ts';

/** After the record: the clip, the Todo Seu, the talk, and the noise. */
export default (): Set3D => years('programas');
