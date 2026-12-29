import { FILES } from '../generated/files.ts';

/** Where a file is, with a mark of what is inside it. Without the mark, a browser could mix a scene that it kept with the code of a newer version. */
export function addressOf(path: string, base: string): string {
  const mark = FILES[path];
  return new URL(mark ? `${path}?v=${mark}` : path, base).href;
}
