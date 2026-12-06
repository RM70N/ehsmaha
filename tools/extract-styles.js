#!/usr/bin/env node
'use strict';
/* ينقل كتلة <style> إلى <مجلد>/<اسم>.css إذا كانت كل مراجع #pg-… فيها تخص مساراً واحداً فقط وفيها مرجع واحد على الأقل. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const { ROUTES } = require(path.join(ROOT, 'shared', 'routes.js'));
const pages = new Map(); ROUTES.forEach((r) => { if (r.page && !pages.has(r.page)) pages.set(r.page, r); });
const lines = fs.readFileSync(path.join(ROOT, 'app', 'shell.html'), 'utf8').split('\n');
const jobs = []; let other = 0;
for (let i = 0; i < lines.length; i++) if (/^<style[^>]*>$/.test(lines[i])) {
  let j = i + 1; while (j < lines.length && lines[j] !== '</style>') j++;
  const t = lines.slice(i + 1, j).join('\n'); const refs = new Set(); let m; const re = /#pg-([a-z0-9-]+)/g;
  while ((m = re.exec(t))) refs.add(m[1]);
  const mine = [...refs].filter((p) => pages.has(p)), foreign = [...refs].filter((p) => !pages.has(p));
  const rs = new Set(mine.map((p) => pages.get(p)));
  if (rs.size === 1 && foreign.length === 0 && j - i > 1) jobs.push({ a: i + 2, b: j, r: [...rs][0] }); else other++;
  i = j;
}
jobs.sort((x, y) => y.a - x.a);
const used = new Set();
for (const j of jobs) {
  const folder = j.r.path.replace(/^\//, ''), base = path.basename(folder);
  let f = folder + '/' + base + '.css', n = 2; while (used.has(f) || fs.existsSync(path.join(ROOT, f))) f = folder + '/' + base + '-' + n++ + '.css'; used.add(f);
  cp.execFileSync('node', ['tools/split.js', 'extract', f, String(j.a), String(j.b)], { cwd: ROOT, stdio: 'pipe' });
}
console.log('نُقل ستايل', jobs.length, 'مسار؛ كتل ستايل أخرى (مشتركة/عامة/مختلطة) بقيت:', other);
