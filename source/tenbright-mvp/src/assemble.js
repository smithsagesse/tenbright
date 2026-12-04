// Joins the app page back together: src/app.html is a short template, and each /*@include path*/ line in it is replaced by
// that file from src/ (styles/*.css inside the <style> block, app/*.js inside the one app closure, in the order listed).
// The parts are plain text pieces of one page, not separate modules: the JS parts share the closure's variables, so a part
// may use what an earlier part defined. build.js, the tests and the tools all read the page through this function.
// Run directly (node src/assemble.js) to print the joined source.
const fs = require('fs'), path = require('path');
const INCLUDE = /^[ \t]*\/\*@include ([\w./-]+)\*\/$/gm;
function appSource() {
  const dir = __dirname, seen = new Set();
  const tpl = fs.readFileSync(path.join(dir, 'app.html'), 'utf8');
  const out = tpl.replace(INCLUDE, (m, rel) => {
    if (seen.has(rel)) throw new Error('src/app.html includes ' + rel + ' twice');
    seen.add(rel);
    const f = path.join(dir, rel);
    if (!fs.existsSync(f)) throw new Error('src/app.html includes ' + rel + ', which does not exist');
    const txt = fs.readFileSync(f, 'utf8');
    if (!txt.endsWith('\n')) throw new Error(rel + ' must end with a newline');
    return txt.slice(0, -1);
  });
  // every part file must be included, so a new file cannot be silently left out of the page
  for (const sub of ['styles', 'app']) for (const f of fs.readdirSync(path.join(dir, sub))) {
    if (!seen.has(sub + '/' + f)) throw new Error('src/' + sub + '/' + f + ' is not included in src/app.html');
  }
  return out;
}
module.exports = { appSource };
if (require.main === module) process.stdout.write(appSource());
