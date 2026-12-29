import { LANGUAGES, type Language } from './content.ts';
import { WORDS } from './words.ts';

export const SITE = 'https://guifami.github.io/';
export const PATHS = { game: { pt: '', en: 'en/', es: 'es/' }, resume: { pt: 'resumo/', en: 'en/resume/', es: 'es/resumen/' }, missing: { pt: '404', en: '404', es: '404' } } as const;
export type PageName = keyof typeof PATHS;

export interface Head {
  title: string;
  meta: { name?: string; property?: string; content: string }[];
  links: Record<string, string>[];
  person?: object;
}

/** What search engines and messengers read before the page. */
export function headFor(page: PageName, language: Language): Head {
  const words = WORDS[language];
  const [title, about] = page === 'resume' ? [words.meta.resumeTitle, words.meta.resumeAbout] : page === 'missing' ? [words.missing.title, words.missing.text] : [words.meta.title, words.meta.about];
  const url = SITE + PATHS[page][language];
  const image = `${SITE}share/${page === 'resume' ? 'resumo' : 'jogo'}-${language}.jpg`;
  const meta = [
    { name: 'description', content: about },
    { name: 'robots', content: page === 'missing' ? 'noindex' : 'index, follow' },
    { property: 'og:type', content: page === 'resume' ? 'profile' : 'website' },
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
