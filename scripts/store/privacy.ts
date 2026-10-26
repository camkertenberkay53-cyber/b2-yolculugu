// Writes the in-app privacy policy (src/content/legal.ts) as docs/privacy-policy.md and a
// standalone page docs/privacy-policy.html that can be hosted anywhere (store listing URL).
//   npx tsx scripts/store/privacy.ts
import { writeFileSync } from 'fs';
import { join } from 'path';

import { PRIVACY_TR, PRIVACY_UPDATED } from '../../src/content/legal';
import { STORE_TITLE } from '../../src/lib/brand';

const root = join(__dirname, '../..');
const title = `${STORE_TITLE} — Gizlilik Politikası`;

writeFileSync(join(root, 'docs/privacy-policy.md'), `# ${title}\n\nSon güncelleme: ${PRIVACY_UPDATED}\n\n${PRIVACY_TR}\n`);

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const body = PRIVACY_TR.split(/\n{2,}/)
  .map((block) => {
    const b = block.trim();
    if (b.startsWith('## ')) {
      const [h, ...rest] = b.split('\n');
      return `<h2>${esc(h.slice(3))}</h2>${rest.length ? `\n<p>${esc(rest.join(' '))}</p>` : ''}`;
    }
    return `<p>${esc(b.replace(/\n/g, ' '))}</p>`;
  })
  .join('\n');

writeFileSync(
  join(root, 'docs/privacy-policy.html'),
  `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gizlilik Politikası</title>
<style>
:root{--bg:#ffffff;--text:#1f1e1c;--muted:#6f6e69;--accent:#4f46e5;--line:#e6e5e1}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141414;--text:#ececea;--muted:#a09f9a;--accent:#8b85ff;--line:#2f2f2f}}
:root[data-theme="dark"]{--bg:#141414;--text:#ececea;--muted:#a09f9a;--accent:#8b85ff;--line:#2f2f2f}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:720px;margin:0 auto;padding:40px 16px 64px}
h1{font-size:28px;line-height:1.25;margin:0 0 6px}
.meta{color:var(--muted);font-size:14px;margin:0 0 28px;padding-bottom:20px;border-bottom:1px solid var(--line)}
h2{font-size:19px;margin:30px 0 6px;color:var(--accent)}
p{margin:0 0 12px}
</style>
</head>
<body>
<main>
<h1>${esc(title)}</h1>
<p class="meta">Son güncelleme: ${esc(PRIVACY_UPDATED)}</p>
${body}
</main>
</body>
</html>
`,
);
console.log('docs/privacy-policy.md, docs/privacy-policy.html');
