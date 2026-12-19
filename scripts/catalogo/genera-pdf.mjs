// Render a built print page from _site to an A4 PDF using headless Chrome,
// then pad it to a multiple of 4 pages with blank A4 pages before the closing page.
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import puppeteer from 'puppeteer';
import { aggiungiBianche } from './bianche.mjs';

const ATTESA_RISORSE_MS = 60_000;
const FONT_RICHIESTI = ['16px "Instrument Serif"', '16px "Instrument Sans"'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
};

function normalizzaPrefisso(valore) {
  const pulito = (valore || '/').trim().replace(/^\/+|\/+$/g, '');
  return pulito ? `/${pulito}/` : '/';
}

// Start a local static file server mapping PATH_PREFIX to siteRoot on an ephemeral port.
async function avviaServer(siteRoot, prefisso) {
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end('Method Not Allowed');
      return;
    }

    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    if (!reqUrl.pathname.startsWith(prefisso)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    let rel;
    try {
      rel = decodeURIComponent(reqUrl.pathname.slice(prefisso.length));
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    let filePath = path.resolve(siteRoot, rel);
    if (filePath !== siteRoot && !filePath.startsWith(siteRoot + path.sep)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    try {
      let info = await stat(filePath);
      if (info.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        info = await stat(filePath);
      }
      if (!info.isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const tipo = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      const dati = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': dati.length });
      res.end(req.method === 'HEAD' ? undefined : dati);
    } catch {
      res.writeHead(404);
      res.end('Not Found');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server;
}

async function main() {
  const { values } = parseArgs({
    options: {
      pagina: { type: 'string' },
      uscita: { type: 'string' },
    },
  });

  if (!values.pagina || !values.uscita) {
    console.error('Uso: node scripts/catalogo/genera-pdf.mjs --pagina <percorso> --uscita <file>');
    process.exitCode = 1;
    return;
  }

  const prefisso = normalizzaPrefisso(process.env.PATH_PREFIX);
  const siteRoot = path.resolve('_site');
  const percorso = values.pagina.replace(/^\/+/, '');

  const server = await avviaServer(siteRoot, prefisso);
  let browser;
  try {
    const { port } = server.address();
    const url = `http://127.0.0.1:${port}${prefisso}${percorso}`;

    browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();

    const risorseFallite = [];
    page.on('response', (res) => {
      const reqUrl = res.url();
      if (reqUrl.startsWith('data:')) return;
      if (res.status() >= 400) {
        risorseFallite.push(`HTTP ${res.status()} ${reqUrl}`);
      }
    });
    page.on('requestfailed', (req) => {
      const reqUrl = req.url();
      if (reqUrl.startsWith('data:')) return;
      const motivo = req.failure()?.errorText || 'request failed';
      risorseFallite.push(`${motivo} ${reqUrl}`);
    });

    const risposta = await page.goto(url, { waitUntil: 'networkidle0' });
    if (!risposta || !risposta.ok()) {
      const dettagli = risorseFallite.length ? `\n${risorseFallite.join('\n')}` : '';
      throw new Error(`HTTP ${risposta ? risposta.status() : 'nessuna risposta'} per ${url}${dettagli}`);
    }

    // Wait for Google Fonts and all images before printing to PDF (bounded by a 60s timeout).
    let timer;
    try {
      await Promise.race([
        page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.images, (img) => {
              if (img.complete) return img.decode?.().catch(() => {});
              return new Promise((resolve) => {
                img.addEventListener('load', () => resolve(img.decode?.().catch(() => {})), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              });
            }),
          );
        }),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Timeout (${ATTESA_RISORSE_MS / 1000}s) waiting for fonts and images to load.`)),
            ATTESA_RISORSE_MS,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }

    if (risorseFallite.length > 0) {
      throw new Error(`Failed to load required resources:\n${risorseFallite.join('\n')}`);
    }

    const fontMancanti = await page.evaluate(
      (richiesti) => richiesti.filter((font) => !document.fonts.check(font)),
      FONT_RICHIESTI,
    );
    if (fontMancanti.length > 0) {
      throw new Error(`Required fonts did not load: ${fontMancanti.join(', ')}`);
    }

    const pdfGrezzo = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
    const pdfFinale = await aggiungiBianche(pdfGrezzo);

    await mkdir(path.dirname(values.uscita), { recursive: true });
    await writeFile(values.uscita, pdfFinale);
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

try {
  await main();
} catch (err) {
  console.error(err?.message || err);
  process.exitCode = 1;
}
