// Aura Libris - Eleventy configuration.
// Static site: Nunjucks templates in src/, output in _site/.
import fs from 'node:fs';
import path from 'node:path';
import { HtmlBasePlugin } from '@11ty/eleventy';
import Image from '@11ty/eleventy-img';

// URL prefix. Served from the root of a domain (custom domain, local) it is "/".
// On GitHub Pages without a custom domain the site lives under "/<repository>/":
// the deploy workflow sets PATH_PREFIX for that case. See README.md.
const pathPrefix = process.env.PATH_PREFIX || '/';

const SRC = 'src';
const SIZES = '(min-width: 1360px) 1280px, 100vw';

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Files copied as they are: the design kit, the page CSS and the optional custom-domain file.
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  eleventyConfig.addPassthroughCopy({ 'src/css': 'css' });
  eleventyConfig.addPassthroughCopy({ 'src/js': 'js' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/favicon.png': 'favicon.png' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/share.jpg': 'share.jpg' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/logo-monogramma-sm.png': 'img/logo-monogramma-sm.png' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/logo-monogramma-chiaro-sm.png': 'img/logo-monogramma-chiaro-sm.png' });
  if (fs.existsSync(path.join(SRC, 'CNAME'))) {
    eleventyConfig.addPassthroughCopy({ 'src/CNAME': 'CNAME' });
  }
  eleventyConfig.ignores.add('_import/**');
  eleventyConfig.ignores.add('README.md');

  // The books: one Markdown file per book in src/libri. Unpublished books are left out.
  eleventyConfig.addCollection('libri', (api) =>
    api
      .getFilteredByGlob('src/libri/*.md')
      .filter((b) => b.data.pubblicato !== false)
      .sort((a, b) => (Number(b.data.ordine) || 0) - (Number(a.data.ordine) || 0))
  );

  // {% img "/img/libri/x/copertina.jpg", "alt text", "sizes", "eager" | "lazy", "class" %}
  // Generates webp + jpeg at 480 / 960 / 1600 px and returns a <picture>.
  eleventyConfig.addAsyncShortcode('img', async function (src, alt = '', sizes = SIZES, loading = 'lazy', cls = '', extra = '') {
    const file = path.join(SRC, src.replace(/^\/+/, ''));
    const meta = await Image(file, {
      widths: [480, 960, 1600],
      formats: ['webp', 'jpeg'],
      urlPath: '/img/',
      outputDir: './_site/img/',
      sharpWebpOptions: { quality: 76 },
      sharpJpegOptions: { quality: 78, progressive: true },
    });
    const jpeg = meta.jpeg;
    const last = jpeg[jpeg.length - 1];
    const first = jpeg[0];
    const hero = loading === 'eager';
    const sources = Object.values(meta)
      .filter((fmt) => fmt[0].format !== 'jpeg')
      .map((fmt) => `<source type="${fmt[0].sourceType}" srcset="${fmt.map((e) => e.srcset).join(', ')}" sizes="${sizes}">`)
      .join('');
    return `<picture>${sources}<img${cls ? ` class="${cls}"` : ''} src="${first.url}" srcset="${jpeg.map((e) => e.srcset).join(', ')}" sizes="${sizes}" width="${last.width}" height="${last.height}" alt="${String(alt).replace(/"/g, '&quot;')}" loading="${hero ? 'eager' : 'lazy'}" decoding="${hero ? 'sync' : 'async'}"${hero ? ' fetchpriority="high"' : ''}${extra ? ' ' + extra : ''}></picture>`;
  });

  // {% imgurl "/img/x.jpg" %} -> URL of the 1600px jpeg (for the lightbox links)
  eleventyConfig.addAsyncShortcode('imgurl', async (src) => {
    const meta = await Image(path.join(SRC, src.replace(/^\/+/, '')), { widths: [1600], formats: ['jpeg'], urlPath: '/img/', outputDir: './_site/img/', sharpJpegOptions: { quality: 80, progressive: true } });
    return meta.jpeg[0].url;
  });
  // {% ratio "/img/x.jpg" %} -> "w / h", the natural aspect ratio of a photograph (gallery frames keep it, so nothing is cropped).
  eleventyConfig.addAsyncShortcode('ratio', async (src) => {
    const meta = await Image(path.join(SRC, src.replace(/^\/+/, '')), { widths: [480], formats: ['jpeg'], urlPath: '/img/', outputDir: './_site/img/' });
    return `${meta.jpeg[0].width} / ${meta.jpeg[0].height}`;
  });
  // Price: 2500 -> "2.500" (Italian thousands separator, no decimals).
  eleventyConfig.addFilter('euro', (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  // Splits a book's rendered body into paragraphs, then groups them so that one group fills about one screen
  // (cap = characters per group; "first" = characters already used in the first group, e.g. by the full title).
  eleventyConfig.addFilter('paragrafi', (html) => String(html || '').split('</p>').map((p) => p.trim()).filter(Boolean).map((p) => p + '</p>'));
  eleventyConfig.addFilter('gruppi', (paras, cap, first = 0) => {
    const out = [];
    let cur = [];
    let n = first;
    for (const p of paras) {
      if (cur.length && n + p.length > cap) { out.push(cur); cur = []; n = 0; }
      cur.push(p);
      n += p.length;
    }
    if (cur.length) out.push(cur);
    return out;
  });
  // Rows of n items (the catalogue grid).
  eleventyConfig.addFilter('righe', (arr, n) => { const o = []; for (let i = 0; i < (arr || []).length; i += n) o.push(arr.slice(i, i + n)); return o; });
  // {% email "css classes", "label (optional)", "subject (optional)" %}
  // The e-mail address is never written in the HTML: only its two halves, in data attributes.
  // js/email.js assembles the visible text and the mailto: link in the browser (see README.md).
  const sito = JSON.parse(fs.readFileSync(path.join(SRC, '_data', 'sito.json'), 'utf8'));
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  eleventyConfig.addShortcode('email', (cls = '', label = '', oggetto = '') =>
    `<a${cls ? ` class="${esc(cls)}"` : ''} data-email data-u="${esc(sito.email_utente)}" data-d="${esc(sito.email_dominio)}"${oggetto ? ` data-subject="${esc(oggetto)}"` : ''}${label ? ' data-keep' : ''}>${esc(label || sito.email_fallback)}</a>`);
  // {% telefono "css classes", "label (optional)" %}
  // Like the e-mail, the phone number is never written in the HTML: it is stored reversed and
  // base64-encoded in data-t, and js/email.js turns it back into the visible text and the tel: link.
  const codifica = (s) => Buffer.from([...String(s)].reverse().join(''), 'utf8').toString('base64');
  eleventyConfig.addShortcode('telefono', (cls = '', label = '') =>
    `<a${cls ? ` class="${esc(cls)}"` : ''} data-tel data-t="${codifica(sito.telefono_visibile)}"${label ? ' data-keep' : ''}>${esc(label || sito.telefono_fallback)}</a>`);
  // First n items of a list.
  eleventyConfig.addFilter('primi', (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter('mailto', (s) => encodeURIComponent(s));

  return {
    dir: { input: SRC, output: '_site', includes: '_includes', data: '_data' },
    pathPrefix,
    templateFormats: ['njk', 'md', 'html'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
  };
}
