// App icon set (design A: a speech bubble with a rising line). Renders the SVGs below to
// the PNGs in assets/images with the system Chromium (Playwright).
//   node scripts/icons/make-icons.js
// iOS needs an opaque 1024×1024 icon; the alpha channel is removed afterwards with
// ImageMagick (`convert icon.png -alpha off icon.png`), see the end of this file.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, '../../assets/images');
const BG = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#4338CA"/></linearGradient></defs>';
const BUBBLE = 'M300 268h424a84 84 0 0 1 84 84v262a84 84 0 0 1-84 84H486l-128 104v-104h-58a84 84 0 0 1-84-84V352a84 84 0 0 1 84-84z';
const LINE = '<polyline points="318,566 434,474 518,522 676,382" fill="none" stroke="LINE" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/><polyline points="590,376 682,376 682,468" fill="none" stroke="LINE" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>';

/** Bubble with the line drawn in `line`; `cut` = line punched out (for one-colour icons). */
const mark = ({ bubble = '#fff', line = '#4F46E5', cut = false, scale = 1 }) => {
  const t = `translate(${512 * (1 - scale)} ${512 * (1 - scale)}) scale(${scale})`;
  const lines = LINE.replaceAll('LINE', cut ? '#000' : line);
  if (!cut) return `<g transform="${t}"><path d="${BUBBLE}" fill="${bubble}"/>${lines}</g>`;
  return `<defs><mask id="m"><rect width="1024" height="1024" fill="#fff"/><g transform="${t}">${lines}</g></mask></defs><g mask="url(#m)"><path transform="${t}" d="${BUBBLE}" fill="${bubble}"/></g>`;
};
const svg = (inner, bg = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${bg}${inner}</svg>`;
const gradient = `${BG}<rect width="1024" height="1024" fill="url(#g)"/>`;

// Android adaptive icons are masked to a circle/squircle; the safe zone is the centre 66%,
// so the foreground mark is scaled down to stay inside it.
const FILES = {
  'icon.png': [svg(mark({}), gradient), 1024],
  'android-icon-foreground.png': [svg(mark({ scale: 0.8 })), 1024],
  'android-icon-background.png': [svg('', gradient), 1024],
  'android-icon-monochrome.png': [svg(mark({ cut: true, scale: 0.8 })), 1024],
  'notification-icon.png': [svg(mark({ cut: true, scale: 1.15 })), 96],
  'splash-icon.png': [svg(mark({ scale: 1.25 })), 1024],
  'favicon.png': [svg(mark({}), gradient), 48],
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, [src, size]] of Object.entries(FILES)) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${src.replace('width="1024" height="1024"', `width="${size}" height="${size}"`)}</body></html>`);
    await page.screenshot({ path: path.join(OUT, name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    console.log(name, size);
  }
  await browser.close();
  // iOS rejects icons with an alpha channel.
  execFileSync('convert', [path.join(OUT, 'icon.png'), '-alpha', 'off', path.join(OUT, 'icon.png')]);
  fs.writeFileSync(path.join(__dirname, 'icon.svg'), svg(mark({}), gradient));
})();
