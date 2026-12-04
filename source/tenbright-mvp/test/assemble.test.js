// The app page is split into parts (Dec 4, 2026): src/app.html is a template, src/styles/*.css and src/app/*.js are its pieces,
// joined by src/assemble.js. Checks that the split stays safe to edit:
// 1 every part is included exactly once and exists (assemble.js throws otherwise), and nothing else is in the part folders;
// 2 the styles come in file-name order with the readability standard last (it must override every earlier rule);
// 3 the app code comes in file-name order inside the one closure, and the template holds no app code of its own;
// 4 every part ends with a newline and has no stray include line of its own (no nesting).
// Run: node test/assemble.test.js
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../src');
const fail = (m) => { console.error('FAIL ' + m); process.exitCode = 1; };
const { appSource } = require('../src/assemble.js');
let page = '';
try { page = appSource(); } catch (e) { fail(e.message); }
const tpl = fs.readFileSync(path.join(SRC, 'app.html'), 'utf8');
const inc = [...tpl.matchAll(/^[ \t]*\/\*@include ([\w./-]+)\*\/$/gm)].map((m) => m[1]);
for (const sub of ['styles', 'app']) {
  const listed = inc.filter((r) => r.startsWith(sub + '/'));
  const files = fs.readdirSync(path.join(SRC, sub)).map((f) => sub + '/' + f);
  if (JSON.stringify(listed) !== JSON.stringify([...files].sort())) fail(sub + ': the template must list every file once, in file-name order');
  for (const f of files) {
    if (!/\.(css|js)$/.test(f)) fail(f + ' is not a .css or .js part');
    const t = fs.readFileSync(path.join(SRC, f), 'utf8');
    if (!t.endsWith('\n')) fail(f + ' does not end with a newline');
    if (/\/\*@include /.test(t)) fail(f + ' has an include line (parts are not nested)');
  }
}
const css = inc.filter((r) => r.startsWith('styles/'));
if (!/readability/.test(css[css.length - 1] || '')) fail('the readability standard is not the last style part');
const styleBlock = tpl.slice(tpl.indexOf('<style>'), tpl.indexOf('</style>'));
if (css.some((r) => !styleBlock.includes(r))) fail('a style part is included outside the <style> block');
const open = tpl.indexOf('(function () {'), close = tpl.indexOf('})();');
const js = inc.filter((r) => r.startsWith('app/'));
if (open < 0 || close < open || js.some((r) => { const i = tpl.indexOf(r); return i < open || i > close; })) fail('an app part is included outside the app closure');
const between = tpl.slice(open, close).split('\n').filter((l) => l.trim() && !/\/\*@include /.test(l) && !/^\(function \(\) \{$/.test(l.trim()));
if (between.length) fail('the template holds app code of its own: ' + between[0]);
if ((page.match(/\(function \(\) \{\n  'use strict';/g) || []).length !== 1) fail('the joined page does not have exactly one app closure');
if (!process.exitCode) console.log('All assemble checks passed (' + css.length + ' style parts, ' + js.length + ' app parts, ' + page.length + ' characters)');
