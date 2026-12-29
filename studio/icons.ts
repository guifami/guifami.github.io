import { readFileSync } from 'node:fs';
import { Path, Shape, ShapeUtils, Vector2 } from 'three';

/**
 * One small picture for each technology, in a box of 24 by 24. The marks of the projects come from Simple Icons
 * (public domain, CC0) and belong to their owners; they only say of which technology it is. What is not there, as the
 * services of the clouds, is drawn here with a few shapes, in the colour of its family.
 */
interface Part { readonly d: string; readonly fill: string }
export interface Icon { readonly tile: string; readonly parts: readonly Part[] }

const n = (v: number) => String(Math.round(v * 100) / 100);
/** A ring of points, that goes round the other way when it is a hole. */
const ring = (points: readonly (readonly [number, number])[], hole = false): string => { const all = points.map(([x, y]) => new Vector2(x, y)); const it = ShapeUtils.area(all) > 0 === hole ? [...points].reverse() : points; return `M${it.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`; };
const circle = (x: number, y: number, r: number, hole = false, k = 1, count = 36): string => ring(Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r * k] as const; }), hole);
const box = (x: number, y: number, w: number, h: number, r = 0.6, hole = false): string => ring([[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].flatMap(([cx, cy, q]) => [0, 0.25, 0.5, 0.75, 1].map((t) => { const a = ((q + t) * Math.PI) / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const; })), hole);
/** A line with round ends. */
const line = (x0: number, y0: number, x1: number, y1: number, w: number): string => { const a = Math.atan2(y1 - y0, x1 - x0); const cap = (x: number, y: number, from: number) => Array.from({ length: 7 }, (_, i) => { const b = from + (i / 6) * Math.PI; return [x + (Math.cos(b) * w) / 2, y + (Math.sin(b) * w) / 2] as const; }); return ring([...cap(x1, y1, a - Math.PI / 2), ...cap(x0, y0, a + Math.PI / 2)]); };
const lines = (points: readonly (readonly [number, number])[], w: number): string[] => points.slice(1).map((p, i) => line(...points[i], ...p, w));
const hexagon = (r: number, hole = false): string => ring(Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i * Math.PI) / 3; return [12 + Math.cos(a) * r, 12 + Math.sin(a) * r] as const; }), hole);
const white = (...d: string[]): Part[] => d.map((it) => ({ d: it, fill: '#FFFFFF' }));
const cylinder = (x: number, y: number, r: number, h: number): string[] => [0, 1, 2].map((i) => { const [top, low] = [y + (h * i) / 3 + (i ? 0.75 : 0), y + (h * (i + 1)) / 3]; const arc = (yy: number, k: number, back: boolean) => Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI; return [x + (back ? 1 : -1) * Math.cos(a) * r, yy + Math.sin(a) * k] as const; }); return i ? ring([...arc(top, 1.5, false), ...arc(low, 1.5, true)]) : ring([...arc(top, -1.5, false), ...arc(low, 1.5, true)]); });

const mark = (slug: string, fill: string): Icon => {
  const svg = readFileSync(new URL(`./icons/simple/${slug}.svg`, import.meta.url), 'utf8');
  return { tile: '#FFFFFF', parts: [{ d: svg.match(/<path d="([^"]+)"/)![1], fill }] };
};
const service = (tile: string, ...d: string[]): Icon => ({ tile, parts: white(...d) });
const [COMPUTE, STORE, DATA, APPS, NET, AZURE, IDEA] = ['#D45B07', '#4F7A10', '#B71FC1', '#D6166C', '#7C3FE4', '#0067B8', '#0E6F5C'];

export const ICONS: Readonly<Record<string, Icon>> = {
  // A cup, with its steam. It is not the mark of Oracle.
  java: { tile: '#FFFFFF', parts: [
    { d: 'M5 11.2h11.4v5.3a4.3 4.3 0 0 1-4.3 4.3H9.3A4.3 4.3 0 0 1 5 16.500z', fill: '#1565A8' }, { d: 'M16.4 12.2h1.5a2.900 2.900 0 0 1 0 5.800h-1.700v-1.700h1.600a1.200 1.200 0 0 0 0-2.400h-1.400z', fill: '#1565A8' }, { d: box(3.6, 21.6, 14.4, 1.4, 0.7), fill: '#1565A8' },
    { d: 'M8.300 9.700C6.200 7.600 9.900 6.400 8.200 3.900 11.300 5.700 8.100 7.300 9.600 9.700z', fill: '#E2620B' }, { d: 'M12.300 9.700C9.600 6.900 14.300 5 12.200 1.300 16.200 4 11.900 6.500 13.700 9.700z', fill: '#E2620B' },
  ] },
  typescript: mark('typescript', '#2F6FB8'), python: mark('python', '#2F6BA0'), go: mark('go', '#007D9C'),
  csharp: { tile: '#FFFFFF', parts: [{ d: hexagon(11.4), fill: '#68217A' }, ...white(
    ring([...Array.from({ length: 25 }, (_, i) => { const a = (0.22 + (i / 24) * 1.56) * Math.PI; return [9.4 + Math.cos(a) * 4.8, 12 + Math.sin(a) * 4.8] as const; }), ...Array.from({ length: 25 }, (_, i) => { const a = (1.78 - (i / 24) * 1.56) * Math.PI; return [9.4 + Math.cos(a) * 2.7, 12 + Math.sin(a) * 2.7] as const; })]),
    line(15.500, 9.400, 15.500, 14.600, 0.9), line(17.800, 9.400, 17.800, 14.600, 0.9), line(14.200, 10.900, 19.100, 10.900, 0.9), line(14.200, 13.100, 19.100, 13.100, 0.9))] },
  spring: mark('springboot', '#4C8C2B'), quarkus: mark('quarkus', '#2C6FBF'), angular: mark('angular', '#C3002F'), gin: mark('gin', '#00728F'), dotnet: mark('dotnet', '#512BD4'),
  'api-gateway': service(NET, ring([[4, 5], [7.200, 5], [7.200, 7], [6, 7], [6, 17], [7.200, 17], [7.200, 19], [4, 19]]), ring([[20, 5], [16.800, 5], [16.800, 7], [18, 7], [18, 17], [16.800, 17], [16.800, 19], [20, 19]]), line(13.600, 7.600, 10.400, 16.400, 1.700)),
  ecs: service(COMPUTE, hexagon(9.600) + hexagon(7.800, true), box(8.100, 7.800, 3.300, 3.300, 0.4), box(12.600, 7.800, 3.300, 3.300, 0.4), box(8.100, 12.600, 3.300, 3.300, 0.4), box(12.600, 12.600, 3.300, 3.300, 0.4)),
  eks: service(COMPUTE, hexagon(9.600) + hexagon(7.800, true), line(9.500, 8.200, 9.500, 15.800, 1.900), line(10.200, 12.200, 14.700, 8.400, 1.900), line(11, 11.600, 14.900, 15.700, 1.900)),
  s3: service(STORE, circle(12, 6, 7.400, false, 0.3), ring([[4.700, 8.200], [7.500, 9.200], [12, 9.600], [16.500, 9.200], [19.300, 8.200], [17.300, 18.600], [15, 19.600], [12, 19.900], [9, 19.600], [6.700, 18.600]]) + circle(12, 13.600, 1.700, true)),
  lambda: service(COMPUTE, 'M6.6 4.400h4.300l6 12.700h1.900v2.500h-3.500L12.100 12.700 8.700 19.600H5.400L10.500 9.300 9.300 6.900H6.600z'),
  sqs: service(APPS, box(3.600, 6.600, 16.800, 10.800, 1.300) + box(5.300, 8.300, 13.400, 7.400, 0.5, true), box(7, 9.700, 2.200, 4.600, 0.3), box(10.900, 9.700, 2.200, 4.600, 0.3), box(14.800, 9.700, 2.200, 4.600, 0.3)),
  sns: service(APPS, circle(7, 12, 3.300), line(8, 12, 17, 6.300, 1.500), line(8, 12, 18, 12, 1.500), line(8, 12, 17, 17.700, 1.500), circle(17.600, 6, 2.100), circle(18.400, 12, 2.100), circle(17.600, 18, 2.100)),
  rds: service(DATA, ...cylinder(12, 5.600, 6.200, 12.200)),
  dynamodb: service(DATA, ...cylinder(9.800, 5.600, 5.600, 12.200), ring([[19.400, 5.200], [15.700, 12.300], [18, 12.300], [16.300, 18.600], [21.600, 10.500], [19, 10.500], [21, 5.200]])),
  kafka: mark('apachekafka', '#231F20'), postgresql: mark('postgresql', '#336791'), docker: mark('docker', '#1C7ED0'), kubernetes: mark('kubernetes', '#326CE5'), terraform: mark('terraform', '#7440B0'),
  cloudwatch: service(APPS, circle(10.600, 10.600, 7) + circle(10.600, 10.600, 5.300, true), line(16.400, 16.400, 19.800, 19.800, 2.300), ...lines([[7, 11.200], [8.900, 11.200], [10.200, 8.300], [11.700, 13.200], [12.700, 10.700], [14.200, 10.700]], 1.150)),
  'log-analytics': service(AZURE, box(3.600, 4.200, 11.400, 1.900, 0.9), box(3.600, 8, 7.200, 1.900, 0.9), box(3.600, 11.800, 5.200, 1.900, 0.9), box(3.600, 15.600, 4, 1.900, 0.9), box(11.800, 14.400, 2.200, 5.200, 0.4), box(15.200, 11.200, 2.200, 8.400, 0.4), box(18.600, 7.600, 2.200, 12, 0.4)),
  datadog: mark('datadog', '#632CA6'), splunk: mark('splunk', '#111111'), grafana: mark('grafana', '#D9480F'),
  // The map of an application, which is what one looks at there. It is not the mark of Cisco.
  appdynamics: service('#0A3F7A', line(5.600, 12, 12, 6.600, 1.400), line(5.600, 12, 12, 17.400, 1.400), line(12, 6.600, 18.600, 12, 1.400), line(12, 17.400, 18.600, 12, 1.400), circle(5.600, 12, 2.600), circle(12, 6.400, 2.600), circle(12, 17.600, 2.600), circle(18.400, 12, 2.600)),
  mcp: mark('modelcontextprotocol', '#111111'), langchain4j: mark('langchain', '#1C3C3C'), 'spring-ai': mark('spring', '#4C8C2B'),
  rag: service(IDEA, box(4, 3.600, 11.400, 14, 1.200) + box(5.700, 5.300, 8, 10.600, 0.4, true), line(7.500, 8, 11.900, 8, 1.200), line(7.500, 10.700, 10, 10.700, 1.200), circle(15.300, 14.700, 4.300) + circle(15.300, 14.700, 2.600, true), line(18, 17.500, 20.300, 19.900, 2)),
  'fine-tuning': service(IDEA, ...[[6, 8.600], [12, 14.600], [18, 7]].flatMap(([x, y]) => [line(x, 4.600, x, 19.400, 1.500), circle(x, y, 2.700)])),
};

/** A path, as three.js wants it. Circles and curves become short lines. */
function paths(d: string): Vector2[][] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)!;
  const out: Vector2[][] = [];
  let [i, x, y, sx, sy, px, py, last] = [0, 0, 0, 0, 0, 0, 0, ''];
  let now: Vector2[] = [];
  let command = '';
  // The two switches of an arc may be written without anything between them.
  const flag = (): number => { const t = tokens[i]; if (t.length > 1) { tokens[i] = t.slice(1); return +t[0]; } i++; return +t; };
  const num = (): number => +tokens[i++];
  const to = (nx: number, ny: number) => { x = nx; y = ny; now.push(new Vector2(x, y)); };
  const curve = (points: number[], steps = 9) => {
    const all = [x, y, ...points];
    for (let k = 1; k <= steps; k++) {
      const t = k / steps; const u = 1 - t;
      const w = all.length === 8 ? [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3] : [u * u, 2 * u * t, t * t];
      now.push(new Vector2(w.reduce((s, v, j) => s + v * all[j * 2], 0), w.reduce((s, v, j) => s + v * all[j * 2 + 1], 0)));
    }
    [x, y] = all.slice(-2);
  };
  while (i < tokens.length) {
    if (/[a-z]/i.test(tokens[i])) command = tokens[i++];
    const c = command.toUpperCase();
    const [ox, oy] = command === c ? [0, 0] : [x, y];
    if (c === 'Z') { x = sx; y = sy; }
    else if (c === 'M') { if (now.length > 2) out.push(now); now = []; to(ox + num(), oy + num()); [sx, sy] = [x, y]; command = command === 'M' ? 'L' : 'l'; }
    else if (c === 'L') to(ox + num(), oy + num());
    else if (c === 'H') to(ox + num(), y);
    else if (c === 'V') to(x, oy + num());
    else if (c === 'C') { const p = Array.from({ length: 6 }, (_, k) => (k % 2 ? oy : ox) + num()); [px, py] = [p[2], p[3]]; curve(p); }
    else if (c === 'S') { const p = Array.from({ length: 4 }, (_, k) => (k % 2 ? oy : ox) + num()); const [ax, ay] = /[CS]/i.test(last) ? [2 * x - px, 2 * y - py] : [x, y]; [px, py] = [p[0], p[1]]; curve([ax, ay, ...p]); }
    else if (c === 'Q') { const p = Array.from({ length: 4 }, (_, k) => (k % 2 ? oy : ox) + num()); [px, py] = [p[0], p[1]]; curve(p); }
    else if (c === 'T') { const p = [ox + num(), oy + num()]; const [ax, ay] = /[QT]/i.test(last) ? [2 * x - px, 2 * y - py] : [x, y]; [px, py] = [ax, ay]; curve([ax, ay, ...p]); }
    else if (c === 'A') {
      let [rx, ry] = [Math.abs(num()), Math.abs(num())];
      const tilt = (num() * Math.PI) / 180;
      const [large, sweep] = [flag(), flag()];
      const [nx, ny] = [ox + num(), oy + num()];
      const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
      const [dx, dy] = [(x - nx) / 2, (y - ny) / 2];
      const [ux, uy] = [cos * dx + sin * dy, cos * dy - sin * dx];
      const grow = Math.sqrt((ux / rx) ** 2 + (uy / ry) ** 2);
      if (grow > 1) { rx *= grow; ry *= grow; }
      const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * uy * uy - ry * ry * ux * ux) / (rx * rx * uy * uy + ry * ry * ux * ux || 1)));
      const [cx, cy] = [(k * rx * uy) / ry, (-k * ry * ux) / rx];
      const [mx, my] = [cos * cx - sin * cy + (x + nx) / 2, sin * cx + cos * cy + (y + ny) / 2];
      const from = Math.atan2((uy - cy) / ry, (ux - cx) / rx);
      let turn = Math.atan2((-uy - cy) / ry, (-ux - cx) / rx) - from;
      if (sweep && turn < 0) turn += Math.PI * 2;
      if (!sweep && turn > 0) turn -= Math.PI * 2;
      const steps = Math.max(2, Math.ceil(Math.abs(turn) / 0.28));
      for (let q = 1; q <= steps; q++) { const a = from + (turn * q) / steps; now.push(new Vector2(mx + cos * rx * Math.cos(a) - sin * ry * Math.sin(a), my + sin * rx * Math.cos(a) + cos * ry * Math.sin(a))); }
      [x, y] = [nx, ny];
    }
    last = c;
  }
  if (now.length > 2) out.push(now);
  return out;
}

const within = (p: Vector2, r: readonly Vector2[]): boolean => r.reduce((odd, a, i) => { const b = r[(i + r.length - 1) % r.length]; return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !odd : odd; }, false);
/** An icon as shapes, one unit high and with its middle at zero. What is inside an odd number of lines is a hole. */
export function iconShapes(icon: Icon): { shapes: Shape[]; fill: string }[] {
  return icon.parts.map(({ d, fill }) => {
    const rings = paths(d).map((r) => {
      const points = r.map((p) => new Vector2(p.x / 24 - 0.5, 0.5 - p.y / 24)).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 1e-4);
      if (points.length > 3 && points[0].distanceTo(points[points.length - 1]) < 1e-4) points.pop();
      return { points, area: Math.abs(ShapeUtils.area(points)) };
    }).filter((r) => r.points.length > 2 && r.area > 2e-6);
    const deep = rings.map((r) => rings.filter((o) => o !== r && o.area > r.area && within(r.points[0], o.points)));
    const solid = rings.map((r, i) => (deep[i].length % 2 ? null : new Shape(r.points)));
    rings.forEach((r, i) => { if (deep[i].length % 2) { const around = deep[i].toSorted((a, b) => a.area - b.area)[0]; solid[rings.indexOf(around)]?.holes.push(new Path(r.points)); } });
    return { shapes: solid.filter((s): s is Shape => !!s), fill };
  });
}

/** One file with all of them, for the page. */
export const sheet = (): string => `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(ICONS).map(([id, { tile, parts }]) => {
  const [inset, k] = tile === '#FFFFFF' ? [3.4, 17.2 / 24] : [1.8, 20.4 / 24];
  return `<symbol id="${id}" viewBox="0 0 24 24"><rect x=".4" y=".4" width="23.2" height="23.2" rx="5.4" fill="${tile}"${tile === '#FFFFFF' ? ' stroke="#C3C8D0" stroke-width=".8"' : ''}/><g transform="translate(${inset} ${inset}) scale(${n(k)})">${parts.map((p) => `<path fill="${p.fill}" d="${p.d}"/>`).join('')}</g></symbol>`;
}).join('')}</svg>\n`;
