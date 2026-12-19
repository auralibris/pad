// Aura Libris - Eleventy configuration.
// Static site: Nunjucks templates in src/, output in _site/.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { HtmlBasePlugin } from '@11ty/eleventy';
import Image from '@11ty/eleventy-img';
import MarkdownIt from 'markdown-it';
import QRCode from 'qrcode';
import stampaData from './src/_data/stampa.js';
import { inVendita, vendutiNellAnno, vendutiSenzaData, ordineAlfabetico } from './scripts/catalogo/selezione.mjs';
import { dataCambioStato } from './scripts/catalogo/data-git.mjs';

// URL prefix. Served from the root of a domain (custom domain, local) it is "/".
// On GitHub Pages without a custom domain the site lives under "/<repository>/":
// the deploy workflow sets PATH_PREFIX for that case. See README.md.
const pathPrefix = process.env.PATH_PREFIX || '/';

const SRC = 'src';
const SIZES = '(min-width: 1360px) 1280px, 100vw';
// A photo left empty or pointing at a missing file (e.g. after a Pages CMS edit) falls back to this one,
// with a warning in the build log, so the site still publishes instead of failing the whole build.
const FOTO_RISERVA = '/img/sito/lettore-sulla-scala.jpg';
const fotoSicura = (src, dove) => {
  if (typeof src === 'string' && src.trim() && fs.existsSync(path.join(SRC, src.trim().replace(/^\/+/, '')))) return src.trim();
  console.warn(`[foto] ${dove}: missing or empty photo ${JSON.stringify(src)}, using ${FOTO_RISERVA}`);
  return FOTO_RISERVA;
};

export default function (eleventyConfig) {
  // Cache busting: GitHub Pages serves every file with max-age=600 and no way to change it, so a
  // browser can keep an old stylesheet or script after a deploy. {{ '/css/site.css' | ver }} adds
  // ?v=<hash of the file's content>: the URL changes only when the file does, so the browser fetches
  // the new file at once and keeps using its cached copy otherwise.
  const verCache = new Map();
  eleventyConfig.addFilter('ver', (url) => {
    if (!verCache.has(url)) {
      const file = path.join(SRC, url.replace(/^\/+/, ''));
      const hash = fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10) : '';
      verCache.set(url, hash ? `${url}?v=${hash}` : url);
    }
    return verCache.get(url);
  });
  eleventyConfig.on('eleventy.before', () => verCache.clear());

  // One id per build, written to /versione.json and into every page. A page the browser kept in its cache
  // (GitHub Pages lets browsers keep HTML for 10 minutes) asks for /versione.json and reloads itself once
  // when a newer build is online (see the script at the end of base.njk).
  eleventyConfig.addGlobalData('build', { id: Date.now().toString(36) });

  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Files copied as they are: the design kit, the page CSS and the optional custom-domain file.
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  eleventyConfig.addPassthroughCopy({ 'src/css': 'css' });
  eleventyConfig.addPassthroughCopy({ 'src/js': 'js' });
  // The annual catalogue PDFs (src/cataloghi/<year>.pdf), without the .gitkeep placeholder.
  eleventyConfig.addPassthroughCopy({ 'src/cataloghi/*.pdf': 'cataloghi' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/favicon.png': 'favicon.png' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/logo-monogramma-chiaro-sm.png': 'img/logo-monogramma-chiaro-sm.png' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/logo-monogramma-sm.png': 'img/logo-monogramma-sm.png' });
  eleventyConfig.addPassthroughCopy({ 'src/img/sito/logo-completo.png': 'img/logo-completo.png' });
  if (fs.existsSync(path.join(SRC, 'CNAME'))) {
    eleventyConfig.addPassthroughCopy({ 'src/CNAME': 'CNAME' });
  }
  eleventyConfig.ignores.add('_import/**');
  eleventyConfig.ignores.add('README.md');

  // The books: one Markdown file per book in src/libri, used as data only (the files have no page of their own;
  // pagine/libro.njk generates /catalogo/<file name>/ by pagination over this collection). Unpublished books are left out.
  eleventyConfig.addCollection('libri', (api) =>
    api
      .getFilteredByGlob('src/libri/*.md')
      .filter((b) => b.data.pubblicato !== false)
      .sort((a, b) => (Number(b.data.ordine) || 0) - (Number(a.data.ordine) || 0))
  );

  // Alphabetical collections for the printable PDF catalogue (both start from all books, including hidden ones).
  eleventyConfig.addCollection('libriInVendita', (api) =>
    ordineAlfabetico(inVendita(api.getFilteredByGlob('src/libri/*.md')))
  );
  eleventyConfig.addCollection('vendutiAnno', (api) => {
    const { anno } = stampaData();
    if (anno === null) return [];
    const tutti = api.getFilteredByGlob('src/libri/*.md');
    const cache = new Map();
    const riserva = (libro) => {
      if (!cache.has(libro.inputPath)) {
        cache.set(libro.inputPath, dataCambioStato(libro.inputPath));
      }
      return cache.get(libro.inputPath);
    };
    for (const libro of vendutiSenzaData(tutti, riserva)) {
      console.log(`::warning::Libro venduto senza data di vendita: ${libro.inputPath}`);
    }
    return ordineAlfabetico(vendutiNellAnno(tutti, anno, riserva));
  });

  // Markdown to HTML (the book descriptions).
  const md = new MarkdownIt({ html: true });
  // 2500 -> "2.500" (Italian thousands separator).
  eleventyConfig.addFilter('euro', (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  eleventyConfig.addFilter('md', (s) => md.render(String(s || '')));

  // {% img "/img/libri/x/copertina.jpg", "alt text", "sizes", "eager" | "lazy", "class" %}
  // Generates webp + jpeg at 240 / 480 / 960 / 1600 px and returns a <picture>.
  eleventyConfig.addAsyncShortcode('img', async function (src, alt = '', sizes = SIZES, loading = 'lazy', cls = '', extra = '') {
    src = fotoSicura(src, 'img ' + alt);
    const file = path.join(SRC, src.replace(/^\/+/, ''));
    const meta = await Image(file, {
      widths: [240, 480, 960, 1600],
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

  // {% imgurl "/img/x.jpg" %} gives a 1600px JPEG URL for sharing; pass "webp" for lightbox links.
  eleventyConfig.addAsyncShortcode('imgurl', async (src, format = 'jpeg') => {
    src = fotoSicura(src, 'imgurl');
    const meta = await Image(path.join(SRC, src.replace(/^\/+/, '')), {
      widths: [1600],
      formats: [format],
      urlPath: '/img/',
      outputDir: './_site/img/',
      ...(format === 'webp' ? { sharpWebpOptions: { quality: 80 } } : { sharpJpegOptions: { quality: 80, progressive: true } }),
    });
    return meta[format][0].url;
  });
  // {% ratio "/img/x.jpg" %} -> "w / h", the natural aspect ratio of a photograph (gallery frames keep it, so nothing is cropped).
  eleventyConfig.addAsyncShortcode('ratio', async (src) => {
    const meta = await Image(path.join(SRC, src.replace(/^\/+/, '')), { widths: [480], formats: ['jpeg'], urlPath: '/img/', outputDir: './_site/img/' });
    return `${meta.jpeg[0].width} / ${meta.jpeg[0].height}`;
  });
  // {% email "css classes", "label (optional)", "subject (optional)" %}
  // The e-mail address is never written in the HTML: only its two halves, in data attributes.
  // js/email.js assembles the visible text and the mailto: link in the browser (see README.md).
  const sito = JSON.parse(fs.readFileSync(path.join(SRC, '_data', 'sito.json'), 'utf8'));
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // The no-JavaScript fallback text comes from src/_data/testi.json (ui.email_fallback, ui.telefono_fallback).
  const testoUi = (ctx, chiave) => ctx?.testi?.ui?.[chiave] || '';
  eleventyConfig.addShortcode('email', function (cls = '', label = '', oggetto = '', corpo = '') {
    return `<a${cls ? ` class="${esc(cls)}"` : ''} data-email data-u="${esc(sito.email_utente)}" data-d="${esc(sito.email_dominio)}"${oggetto ? ` data-subject="${esc(oggetto)}"` : ''}${corpo ? ` data-body="${esc(corpo)}"` : ''}${label ? ' data-keep' : ''}>${esc(label || testoUi(this.ctx, 'email_fallback'))}</a>`;
  });
  // {% telefono "css classes", "label (optional)", "url (optional)" %}
  // With a url, the link goes there (e.g. the Contatti page) and js/email.js turns it into tel: on phones only.
  // Like the e-mail, the phone number is never written in the HTML: it is stored reversed and
  // base64-encoded in data-t, and js/email.js turns it back into the visible text and the tel: link.
  const codifica = (s) => Buffer.from([...String(s)].reverse().join(''), 'utf8').toString('base64');
  eleventyConfig.addShortcode('telefono', function (cls = '', label = '', altrove = '') {
    return `<a${cls ? ` class="${esc(cls)}"` : ''}${altrove ? ` href="${esc(altrove)}" data-solo-telefono` : ''} data-tel data-t="${codifica(sito.telefono_visibile)}"${label ? ' data-keep' : ''}>${esc(label || testoUi(this.ctx, 'telefono_fallback'))}</a>`;
  });
  // {% qr "https://example.com", "accessible name" %} -> inline SVG of a QR code (used by the printable catalogue).
  eleventyConfig.addAsyncShortcode('qr', async (url, etichetta = '') => {
    const svg = await QRCode.toString(String(url), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1c1814', light: '#ffffff' } });
    return svg.replace('<svg ', `<svg class="qr" role="img" aria-label="${String(etichetta).replace(/"/g, '&quot;')}" `);
  });

  // The printable catalogue pages go through headless Chrome, which would embed the WebP sources of every <picture> as
  // uncompressed pixels (huge PDFs). Keeping only the JPEG fallback lets Chrome embed the JPEG as it is.
  eleventyConfig.addTransform('stampa-solo-jpeg', function (content) {
    if (!this.page.outputPath || !/[\\/](catalogo|cataloghi)[\\/]stampa[\\/]index\.html$/.test(this.page.outputPath)) return content;
    return content.replace(/<source[^>]*>/g, '');
  });

  // First n items of a list.
  eleventyConfig.addFilter('primi', (arr, n) => (arr || []).slice(0, n));

  return {
    dir: { input: SRC, output: '_site', includes: '_includes', data: '_data' },
    pathPrefix,
    templateFormats: ['njk', 'md', 'html'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
  };
}
