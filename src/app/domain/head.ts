import { LANGUAGES, type Language } from './content.ts';
import { WORDS } from './words.ts';

export const SITE = 'https://guifami.github.io/';
/** The game, and three pages for who prefers to read: the whole profile, half a minute of it, and the résumé to download. */
export const PATHS = {
  game: { pt: '', en: 'en/', es: 'es/' },
  profile: { pt: 'perfil/', en: 'en/profile/', es: 'es/perfil/' },
  brief: { pt: 'resumo/', en: 'en/brief/', es: 'es/resumen/' },
  cv: { pt: 'curriculo/', en: 'en/resume/', es: 'es/curriculum/' },
  missing: { pt: '404', en: '404', es: '404' },
} as const;
export type PageName = keyof typeof PATHS;
export const PAGES = ['game', 'profile', 'brief', 'cv'] as const satisfies readonly PageName[];
/** As the router writes it: with a bar before, and none after. */
export const linkTo = (page: PageName, language: Language): string => `/${PATHS[page][language].replace(/\/$/, '')}`;

export interface Head {
  title: string;
  meta: { name?: string; property?: string; content: string }[];
  links: Record<string, string>[];
  person?: object;
}

/** What search engines and messengers read before the page. */
export function headFor(page: PageName, language: Language): Head {
  const words = WORDS[language];
  const [title, about] = page === 'missing' ? [words.missing.title, words.missing.text] : words.meta[page];
  const url = SITE + PATHS[page][language];
  const image = `${SITE}share/${page === 'missing' ? 'game' : page}-${language}.jpg`;
  const meta = [
    { name: 'description', content: about },
    { name: 'robots', content: page === 'missing' ? 'noindex' : 'index, follow' },
    { property: 'og:type', content: page === 'game' || page === 'missing' ? 'website' : 'profile' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: about },
    { property: 'og:url', content: url },
    { property: 'og:image', content: image },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: title },
    { property: 'og:locale', content: words.lang.replace('-', '_') },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
  if (page === 'missing') return { title, meta, links: [] };
  const links = [
    { rel: 'canonical', href: url },
    ...LANGUAGES.map((l) => ({ rel: 'alternate', hreflang: WORDS[l].lang, href: SITE + PATHS[page][l] })),
    { rel: 'alternate', hreflang: 'x-default', href: SITE + PATHS[page].en },
  ];
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Guilherme Ruiz da Silva',
    alternateName: ['Guilherme Ruiz', 'Gui'],
    url: SITE,
    jobTitle: 'Tech Lead',
    worksFor: { '@type': 'Organization', name: 'Bradesco' },
    alumniOf: [{ '@type': 'CollegeOrUniversity', name: 'USCS' }, { '@type': 'CollegeOrUniversity', name: 'MIT Professional Education' }],
    address: { '@type': 'PostalAddress', addressLocality: 'São Caetano do Sul', addressRegion: 'SP', addressCountry: 'BR' },
    knowsLanguage: ['pt-BR', 'en', 'es'],
    sameAs: ['https://www.linkedin.com/in/guilherme-ruiz-da-silva-007005228/', 'https://github.com/guifami'],
  };
  return { title, meta, links, person };
}
