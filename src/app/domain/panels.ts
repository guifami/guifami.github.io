import type { Family, Skill, SkillGroup, Words } from './content.ts';

/** The sections, in the order of the wall and of the page. */
export const GROUPS: readonly SkillGroup[] = ['linguagens', 'frameworks', 'aws', 'outras', 'observabilidade', 'ia'];
export const FAMILIES: readonly Family[] = ['mensageria', 'bancos', 'containers', 'infra'];
/** `edge` is the colour of the border of the badge, and `url` is where whoever gave it says that it is his. */
export interface Certificate { by: 'aws' | 'itau'; name: Words; badge: string; edge: string; date?: string; url?: string }
const same = (text: string): Words => ({ pt: text, en: text, es: text });
const CHECK = 'https://www.brasilopenbadge.com.br/pages/badge/';
/** The badges of the AWS are the official ones, as they come from Credly. Those of the Itaú are drawn in studio/badges, over the originals. */
export const CERTIFICATES: readonly Certificate[] = [
  { by: 'aws', name: same('Solutions Architect Associate'), badge: 'images/aws-solutions-architect-associate.png', edge: '#3C92F9' },
  { by: 'aws', name: same('Cloud Practitioner'), badge: 'images/aws-cloud-practitioner.png', edge: '#D4DADA' },
  { by: 'itau', name: { pt: 'Arquitetura de Soluções Expert', en: 'Solutions Architecture Expert', es: 'Arquitectura de Soluciones Expert' }, badge: 'images/itau-arquitetura-de-solucoes-expert.webp', edge: '#8E9194', date: '2023-07-20', url: `${CHECK}1a3aa7bab246413dd3ca90a1c82c0b75/ot` },
  { by: 'itau', name: same('RPA Automation Anywhere Expert'), badge: 'images/itau-rpa-automation-anywhere-expert.webp', edge: '#8E9194', date: '2023-02-17', url: `${CHECK}3f75052bf33e6faa7836fd08ce3dc754` },
  { by: 'itau', name: same('Hacka Itaú Pró'), badge: 'images/itau-hacka-pro.webp', edge: '#5A5A5C', date: '2022-08-22', url: `${CHECK}649c19233a78835a043226bd23004943/ot` },
];
/** A skill on its panel: the middle of its icon, and from where to where who walks by has it lit. */
export interface Tile { id: string; group: SkillGroup; level: number; x: number; y: number; from: number; to: number }
export interface Panel { id: SkillGroup; from: number; to: number; columns: number; wide: number }
export interface Wall { tiles: Tile[]; panels: Panel[]; /** Where the badges hang, between two panels. */ badges: { by: Certificate['by']; x: number }[]; length: number }
/** After the sign of the checkpoint has gone. */
const START = 6.2;
const GAP = 1.7;
/** The lower edge of a panel, its height, and the height of each row. All of them have three. */
export const PANEL = { low: 1.6, high: 4.36, row: 1.02, side: 0.34, icon: 0.78 } as const;
/** How much wall the badges take, after the panel to which they belong. */
const BADGES: Partial<Record<SkillGroup, { by: Certificate['by']; wide: number }>> = { aws: { by: 'aws', wide: 7.6 }, outras: { by: 'itau', wide: 10 } };

/** Lays the skills on the wall: one panel for each section, from the strongest to the newest, column by column. */
export function layPanels(skills: readonly Skill[]): Wall {
  const wall: Wall = { tiles: [], panels: [], badges: [], length: 0 };
  let x = START;
  for (const id of GROUPS) {
    const all = skills.filter((s) => s.group === id).toSorted((a, b) => (b.level ?? 0) - (a.level ?? 0));
    const columns = Math.ceil(all.length / 3);
    const wide = columns > 2 ? 2.62 : 3.3;
    const to = x + columns * wide + PANEL.side * 2 - 0.2;
    all.forEach((skill, i) => {
      const step = (to - x) / all.length;
      wall.tiles.push({ id: skill.id, group: id, level: skill.level ?? 0, x: x + PANEL.side + PANEL.icon / 2 + Math.floor(i / 3) * wide, y: PANEL.low + 2.74 - (i % 3) * PANEL.row, from: x + i * step, to: x + (i + 1) * step });
    });
    wall.panels.push({ id, from: x, to, columns, wide });
    const hang = BADGES[id];
    if (hang) wall.badges.push({ by: hang.by, x: to + hang.wide / 2 });
    x = to + (hang?.wide ?? GAP);
  }
  wall.length = x + 0.6;
  return wall;
}
/** The skill that is lit for who is at `x`. Between two panels there is none. */
export const tileAt = ({ tiles, panels }: Wall, x: number): Tile | undefined => (panels.some((p) => x > p.from - 0.7 && x < p.to + 0.5) ? tiles.reduce((a, b) => (Math.abs((b.from + b.to) / 2 - x) < Math.abs((a.from + a.to) / 2 - x) ? b : a)) : undefined);
