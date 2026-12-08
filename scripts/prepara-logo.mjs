// One-off helper: turns the client's white-background logo PNGs into transparent ones
// (dark ink and paper-coloured ink), so the mark sits on the site's paper ground and on the dark footer.
// The logo is the client's own mark; only the white background is removed. Run: node scripts/prepara-logo.mjs
import sharp from 'sharp';

const dir = new URL('../', import.meta.url);
const p = (f) => new URL(f, dir).pathname.replace(/^\/([A-Za-z]:)/, '$1');

async function make(src, out, width, ink) {
  const { data, info } = await sharp(p(src)).flatten({ background: '#fff' }).greyscale().resize({ width }).raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) {
    // luminance 255 (white) -> alpha 0; luminance 0 (black) -> alpha 255
    const a = 255 - data[i];
    rgba[i * 4] = ink[0]; rgba[i * 4 + 1] = ink[1]; rgba[i * 4 + 2] = ink[2]; rgba[i * 4 + 3] = a;
  }
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 9 }).toFile(p(out));
  console.log(out, info.width + 'x' + info.height);
}

const ink = [0x1c, 0x18, 0x14];
const paper = [0xf3, 0xee, 0xe4];
await make('_import/00_home-catalogo-condizioni-valutazioni-con.png', 'src/img/sito/logo-monogramma.png', 480, ink);
await make('_import/00_home-catalogo-condizioni-valutazioni-con.png', 'src/img/sito/logo-monogramma-chiaro.png', 480, paper);
await make('_import/09_contatti.png', 'src/img/sito/logo-completo.png', 800, ink);
await make('_import/09_contatti.png', 'src/img/sito/logo-completo-chiaro.png', 800, paper);
await make('_import/00_home-catalogo-condizioni-valutazioni-con.png', 'src/img/sito/favicon.png', 96, ink);
// small versions for the navigation bar and the footer (displayed at about 40px)
await make('_import/00_home-catalogo-condizioni-valutazioni-con.png', 'src/img/sito/logo-monogramma-sm.png', 160, ink);
await make('_import/00_home-catalogo-condizioni-valutazioni-con.png', 'src/img/sito/logo-monogramma-chiaro-sm.png', 160, paper);
