// node studio/papers.ts: the résumés in Word, from content/resume.json. The PDFs come from the same words, printed by studio/print.ts.
// One column, no tables, boxes, pictures, headers or footers: whoever reads it, a person or a program, finds the same order.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { LANGUAGES } from '../src/app/domain/content.ts';
import { FOCUSES, type Entry, type ResumeBook, type Sheet, layOut } from '../src/app/domain/cv.ts';
import { WORDS } from '../src/app/domain/words.ts';

const BOOK = JSON.parse(readFileSync(new URL('../content/resume.json', import.meta.url), 'utf8')) as ResumeBook;
export const SHEETS: readonly Sheet[] = LANGUAGES.flatMap((l) => FOCUSES.map((focus) => layOut(BOOK, focus, l)));
/** The paper, in twentieths of a point, and its margins. */
const A4 = { wide: 11906, high: 16838, side: 980, top: 780 } as const;
const tidy = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const titleOf = (sheet: Sheet) => `${sheet.name} - ${sheet.headline.split(' | ')[0]}`;
/** Changes when a word or the drawing of the paper changes, so that no old PDF stays behind. */
export const markOf = (sheet: Sheet): string => createHash('sha256').update(page(sheet)).digest('hex').slice(0, 16);

/** The page that becomes the PDF. */
export function page(sheet: Sheet): string {
  const { titles } = sheet;
  const entry = (it: Entry) => `<div class="job"><h3${it.lines.length ? '' : ' class="alone"'}>${tidy(it.title)} <span>| ${sheet.tight ? `${tidy(it.where.join(' | '))} | ` : ''}<i>${it.when}</i></span></h3>${sheet.tight ? '' : `<p class="where">${tidy(it.where.join(', '))}</p>`}${it.lines.length ? `<ul>${it.lines.map((line) => `<li>${tidy(line)}</li>`).join('')}</ul>` : ''}</div>`;
  const section = (title: string, inside: string) => `<section><h2>${title}</h2>${inside}</section>`;
  return `<!doctype html><html lang="${WORDS[sheet.language].lang}"><head><meta charset="utf-8"><title>${tidy(titleOf(sheet))}</title><meta name="author" content="${sheet.name}"><style>
@page { size: A4; margin: ${A4.top / 20}pt ${A4.side / 20}pt; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font: 10pt/${sheet.tight ? 1.21 : 1.32} Arial, Helvetica, sans-serif; color: #111; font-variant-ligatures: none; font-kerning: none; }
h1 { font-size: 19pt; line-height: 1.15; } .headline { font-size: 11pt; font-weight: bold; margin-top: 2pt; } .headline + .contact { margin-top: 3pt; } a { color: inherit; text-decoration: none; }
h2 { font-size: 11.5pt; line-height: 1.15; margin: ${sheet.tight ? '6.5pt 0 2.5pt' : '10pt 0 4pt'}; padding-bottom: 1.5pt; border-bottom: 0.75pt solid #777; break-after: avoid; }
h3 { font-size: 10pt; margin-top: ${sheet.tight ? 3.5 : 6}pt; break-after: avoid; }${sheet.tight ? ' .alone { break-after: auto; margin-top: 1.5pt; }' : ''} h3 span { font-weight: normal; } h3 i { font-style: normal; white-space: nowrap; } .where { break-after: avoid; }
.job { break-inside: avoid; } h2 + .job h3 { margin-top: 0; } ul { padding-left: 11pt; margin-top: 1.5pt; } li { margin-top: ${sheet.tight ? 1 : 1.5}pt; break-inside: avoid; } p + p { margin-top: 1.5pt; }
</style></head><body><h1>${sheet.name}</h1><p class="headline">${tidy(sheet.headline)}</p>${sheet.contact.map((row) => `<p class="contact">${row.map((it) => (it.url ? `<a href="${it.url}">${tidy(it.text)}</a>` : tidy(it.text))).join(' | ')}</p>`).join('')}
${section(titles.summary, `<p>${tidy(sheet.summary)}</p>`)}
${section(titles.jobs, sheet.jobs.map(entry).join('\n'))}
${section(titles.skills, sheet.skills.map((it) => `<p><b>${it.name}:</b> ${tidy(it.text)}</p>`).join('\n'))}
${section(titles.projects, sheet.projects.map((it) => `<p><b>${tidy(it.name)}</b> (<a href="${it.url}">${it.url.replace('https://', '')}</a>): ${tidy(it.text)}</p>`).join('\n'))}
${section(titles.studies, sheet.studies.map(entry).join('\n'))}
${section(titles.certificates, sheet.tight ? `<p>${tidy(sheet.certificates.join(' | '))}</p>` : sheet.certificates.map((it) => `<p>${tidy(it)}</p>`).join('\n'))}
${section(titles.languages, `<p>${sheet.languages}</p>`)}
</body></html>`;
}

/** The same paper for Word, with its own styles, so that it can be edited before it goes to a job. */
export function docx(sheet: Sheet): Buffer {
  const { titles, language: l } = sheet;
  const links: string[] = [];
  const run = (text: string, bold = false) => `<w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${tidy(text)}</w:t></w:r>`;
  const link = (text: string, url: string) => `<w:hyperlink r:id="rLink${links.push(url)}" w:history="1">${run(text)}</w:hyperlink>`;
  const p = (style: string, inside: string, hold = false) => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${hold ? '<w:keepNext/>' : ''}</w:pPr>${inside}</w:p>`;
  const entry = (it: Entry) => [
    p('Heading2', `${run(it.title)}<w:r><w:rPr><w:b w:val="0"/></w:rPr><w:t xml:space="preserve"> | ${tidy([...(sheet.tight ? it.where : []), it.when].join(' | '))}</w:t></w:r>`),
    ...(sheet.tight ? [] : [p(it.lines.length ? 'Place' : 'Text', run(it.where.join(', ')))]),
    // Each line holds the next one, so that the end of a page never cuts a job in two.
    ...it.lines.map((line, i) => p('ListBullet', run(line), i < it.lines.length - 1)),
  ];
  const body = [
    p('Title', run(sheet.name)),
    p('Subtitle', run(sheet.headline)),
    ...sheet.contact.map((row, i) => p(i ? 'Text' : 'Contact', row.map((it) => (it.url ? link(it.text, it.url) : run(it.text))).join(run(' | ')))),
    p('Heading1', run(titles.summary)), p('Text', run(sheet.summary)),
    p('Heading1', run(titles.jobs)),
    ...sheet.jobs.flatMap(entry),
    p('Heading1', run(titles.skills)), ...sheet.skills.map((it) => p('Text', run(`${it.name}:`, true) + run(` ${it.text}`))),
    p('Heading1', run(titles.projects)), ...sheet.projects.map((it) => p('Text', `${run(it.name, true)}${run(' (')}${link(it.url.replace('https://', ''), it.url)}${run(`): ${it.text}`)}`)),
    p('Heading1', run(titles.studies)), ...sheet.studies.flatMap(entry),
    p('Heading1', run(titles.certificates)), ...(sheet.tight ? [sheet.certificates.join(' | ')] : sheet.certificates).map((it) => p('Text', run(it))),
    p('Heading1', run(titles.languages)), p('Text', run(sheet.languages)),
  ].join('');
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const style = (id: string, name: string, para: string, letters: string, more = '') => `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${more}<w:qFormat/><w:pPr>${para}</w:pPr><w:rPr>${letters}</w:rPr></w:style>`;
  const lang = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[l];
  const when = `${BOOK.updated}T12:00:00Z`;
  const files: [string, string][] = [
    ['[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${R}/extended-properties" Target="docProps/app.xml"/></Relationships>`],
    ['docProps/core.xml', `${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${tidy(titleOf(sheet))}</dc:title><dc:creator>${sheet.name}</dc:creator><cp:lastModifiedBy>${sheet.name}</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${when}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${when}</dcterms:modified><dc:language>${lang}</dc:language></cp:coreProperties>`],
    ['docProps/app.xml', `${head}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Office Word</Application></Properties>`],
    ['word/document.xml', `${head}<w:document ${W} xmlns:r="${R}"><w:body>${body}<w:sectPr><w:pgSz w:w="${A4.wide}" w:h="${A4.high}"/><w:pgMar w:top="${A4.top}" w:right="${A4.side}" w:bottom="${A4.top}" w:left="${A4.side}" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', `${head}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:color w:val="111111"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="${lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="${sheet.tight ? 250 : 270}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
      style('Normal', 'Normal', '', ''),
      style('Title', 'Title', '<w:keepNext/>', '<w:b/><w:sz w:val="38"/><w:szCs w:val="38"/>', '<w:next w:val="Subtitle"/>'),
      style('Subtitle', 'Subtitle', '<w:keepNext/><w:spacing w:before="40"/>', '<w:b/><w:sz w:val="22"/><w:szCs w:val="22"/>'),
      style('Contact', 'Contact', '<w:spacing w:before="60"/>', ''),
      style('Heading1', 'heading 1', `<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="777777"/></w:pBdr><w:spacing w:before="${sheet.tight ? 130 : 200}" w:after="${sheet.tight ? 40 : 80}"/><w:outlineLvl w:val="0"/>`, '<w:b/><w:sz w:val="23"/><w:szCs w:val="23"/>', '<w:next w:val="Text"/>'),
      style('Heading2', 'heading 2', `<w:keepNext/><w:spacing w:before="${sheet.tight ? 70 : 120}"/><w:outlineLvl w:val="1"/>`, '<w:b/>', '<w:next w:val="Place"/>'),
      style('Place', 'Place', '<w:keepNext/>', ''),
      style('Text', 'Text', '<w:spacing w:after="20"/>', ''),
      style('ListBullet', 'List Bullet', '<w:keepLines/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:before="20"/>', ''),
    ].join('')}</w:styles>`],
    ['word/numbering.xml', `${head}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="227" w:hanging="227"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ['word/settings.xml', `${head}<w:settings ${W}><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`],
    ['word/_rels/document.xml.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${R}/settings" Target="settings.xml"/>${links.map((url, i) => `<Relationship Id="rLink${i + 1}" Type="${R}/hyperlink" Target="${tidy(url)}" TargetMode="External"/>`).join('')}</Relationships>`],
  ];
  return zip(files.map(([name, text]) => [name, Buffer.from(text, 'utf8')]));
}

/** A zip with nothing that changes from one day to the next: the same words always give the same file. */
function zip(files: readonly (readonly [string, Buffer])[]): Buffer {
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  for (const [name, bytes] of files) {
    const packed = deflateRawSync(bytes, { level: 9 });
    const label = Buffer.from(name, 'utf8');
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); common.writeUInt16LE(8, 4); common.writeUInt16LE(0, 6); common.writeUInt16LE(0x21, 8);
    common.writeUInt32LE(crc32(bytes), 10); common.writeUInt32LE(packed.length, 14); common.writeUInt32LE(bytes.length, 18); common.writeUInt16LE(label.length, 22);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), common, label, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), common, tail, label);
    at += 4 + 26 + label.length + packed.length;
  }
  const list = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, list, end]);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  mkdirSync(new URL('../public/word/', import.meta.url), { recursive: true });
  for (const sheet of SHEETS) writeFileSync(new URL(`../public/word/${sheet.file}.docx`, import.meta.url), docx(sheet));
  console.log(`${SHEETS.length} résumés in Word`);
}
