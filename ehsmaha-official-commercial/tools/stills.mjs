import { bundle } from '@remotion/bundler'; import { renderStill, selectComposition } from '@remotion/renderer'; import path from 'node:path'; import fs from 'node:fs';
const [comp = 'Master', scale = '0.25', ...frames] = process.argv.slice(2); const out = '/tmp/stills_' + comp; fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.jsx'), publicDir: path.resolve('public') });
const opts = { browserExecutable: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', chromiumOptions: { gl: 'swangle' }, logLevel: 'error' };
const c = await selectComposition({ serveUrl, id: comp, ...opts });
for (const f of frames) { try { await renderStill({ composition: c, serveUrl, frame: +f, scale: +scale, output: `${out}/f${String(f).padStart(4, '0')}.png`, ...opts }); } catch (e) { console.log('ERR', f, e.message.slice(0, 160)); } }
console.log('done'); process.exit(0);
