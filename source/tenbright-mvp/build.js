const fs = require('fs');
const path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const tpl = require('./src/assemble.js').appSource();
const shapes = R('src/shapes.js');
const engine = R('src/engine.js');
const content = R('src/content.js');
const speech = R('src/speech.js');
const explain = R('src/explain.js');
const strategies = R('src/strategies.js');
// each language's phrases are their own file (i18n/<lang>.js), loaded when that language is chosen (Dec 6, 2026): the page
// holds English only, so adding a language (Korean) no longer grows the page for everyone
const I18N_LANGS = ['es', 'fr', 'ht', 'zh', 'ar', 'ko'].filter((l) => fs.existsSync(path.join(__dirname, 'src/i18n', l + '.js')));
const i18n = R('src/i18n.js');
// TB_EN_VOICE_SRC=<dir> takes the English recordings from <dir>/audio and <dir>/audio-zuri (a smaller copy made with
// tools/narration/shrink_en.py, for a family link that also carries a large recorded language)
const EN_SRC = process.env.TB_EN_VOICE_SRC ? path.resolve(process.env.TB_EN_VOICE_SRC) : path.join(__dirname, 'narration');
const audioDir = path.join(EN_SRC, 'audio');
const audioMap = fs.existsSync(path.join(audioDir, 'map.json')) ? fs.readFileSync(path.join(audioDir, 'map.json'), 'utf8').trim() : 'null';
// Zuri's voice (Kokoro af_heart): her own clips, recorded by narration/record.py --speaker zuri
const zuriDir = path.join(EN_SRC, 'audio-zuri');
const zuriMap = fs.existsSync(path.join(zuriDir, 'map.json')) ? fs.readFileSync(path.join(zuriDir, 'map.json'), 'utf8').trim() : 'null';
// recorded narration in the other languages (narration/record_lang.py): narration/audio-<lang>/index.json names each
// speaker's map; the maps and packs are copied to dist/audio/<lang>/ and the page only gets this small index
// TB_VOICE_LANGS=ht,es limits which recorded languages a build carries (the claude.ai family link holds 256 MB in all);
// a language left out keeps its device voice of the same language
const VOICE_PICK = process.env.TB_VOICE_LANGS ? process.env.TB_VOICE_LANGS.split(',') : null;
// TB_VOICE_SRC=<dir> takes the language recordings from <dir>/audio-<lang> (a smaller copy made with record_lang.py --out --bitrate)
const VOICE_SRC = process.env.TB_VOICE_SRC ? path.resolve(process.env.TB_VOICE_SRC) : path.join(__dirname, 'narration');
const LANG_REC = ['es', 'fr', 'ht', 'zh', 'ar'].filter((l) => (!VOICE_PICK || VOICE_PICK.includes(l)) && fs.existsSync(path.join(VOICE_SRC, 'audio-' + l, 'index.json')));
const audioLangs = JSON.stringify(Object.fromEntries(LANG_REC.map((l) => [l, JSON.parse(fs.readFileSync(path.join(VOICE_SRC, 'audio-' + l, 'index.json'), 'utf8'))])));
if (/<\/script/i.test(shapes + engine + content + speech + explain + audioMap + zuriMap + i18n)) throw new Error('script close tag in source');
const face = (family, file, weight) => `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'src/fonts', file)).toString('base64')}) format("woff2");}`;
const fonts = '/* Nunito, Atkinson Hyperlegible, Cairo (Arabic) and Playwrite US Modern (the map\'s cursive names), SIL Open Font License 1.1, embedded so no outside server is contacted */\n' + [
  face('Tenbright Script', 'playwrite-us-modern-latin-400-normal.woff2', 400),
  face('Nunito', 'nunito-latin-600-normal.woff2', 600), face('Nunito', 'nunito-latin-700-normal.woff2', 700), face('Nunito', 'nunito-latin-800-normal.woff2', 800),
  face('Atkinson Hyperlegible', 'atkinson-hyperlegible-latin-400-normal.woff2', 400), face('Atkinson Hyperlegible', 'atkinson-hyperlegible-latin-700-normal.woff2', 700),
  face('Cairo', 'cairo-arabic-400-normal.woff2', 400), face('Cairo', 'cairo-arabic-600-normal.woff2', 600), face('Cairo', 'cairo-arabic-700-normal.woff2', 700), face('Cairo', 'cairo-arabic-800-normal.woff2', 800)
].join('\n');
// background music (tools/art/bgmusic.py): only the loop points go into the page; the files stay in sounds/music/
const musicFile = path.join(__dirname, 'src/sounds/music/music.json');
const musicMap = fs.existsSync(musicFile) ? JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(musicFile, 'utf8'))).map(([k, v]) => [k, { env: v.env, loop: v.loop, pad: v.pad }]))) : '{}';
const full = tpl.replace('/*FONTS*/', () => fonts).replace('/*SHAPES*/', () => shapes).replace('/*ENGINE*/', () => engine).replace('/*CONTENT*/', () => content).replace('/*SPEECH*/', () => speech).replace('/*EXPLAIN*/', () => explain).replace('/*STRATEGIES*/', () => strategies).replace('/*I18N*/', () => i18n).replace('/*AUDIOMAP*/null', () => audioMap).replace('/*MUSICMAP*/{}', () => musicMap).replace('/*AUDIOMAP_ZURI*/null', () => zuriMap).replace('/*AUDIOLANGS*/{}', () => audioLangs);
const release = full.replace(/\/\*SELFTEST-START\*\/[\s\S]*?\/\*SELFTEST-END\*\//, '');
if (/https?:\/\/(?!www\.w3\.org)/.test(release.replace(/<!--[\s\S]*?-->/g, ''))) {
  const m = release.match(/https?:\/\/(?!www\.w3\.org)[^\s"'<)]+/g); throw new Error('external URL in release build: ' + m.slice(0, 5).join(', '));
}
// a translation may only use the slots its English line has: "{Q}" or a second "{N}" with nothing to fill it was shown to children (QC, Dec 24, 2026)
for (const f of fs.readdirSync(path.join(__dirname, 'src/i18n'))) {
  const re = /^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")/gm, src = fs.readFileSync(path.join(__dirname, 'src/i18n', f), 'utf8'); let m;
  while ((m = re.exec(src))) {
    const k = JSON.parse(m[1]), v = JSON.parse(m[2]), used = {};
    for (const s of v.match(/\{[NWPTQC]\d*\}/g) || []) {
      const ty = s[1], ix = s.slice(2, -1), need = ix ? +ix : (used[ty] = (used[ty] || 0) + 1);
      if (need > (k.match(new RegExp('\\{' + ty + '\\}', 'g')) || []).length) throw new Error('translation slot with nothing to fill it in ' + f + ': ' + k + ' => ' + v);
    }
  }
}
// Safari before 16.4 (iPhone 6s/7, iPad Air 2, iPad mini 4 on iOS 15) cannot parse regex lookbehind: one would blank the app
if (/\(\?<[=!]/.test(release)) throw new Error('regex lookbehind in release build (breaks Safari before 16.4)');
// the page must stand on its own (standards mode, phone viewport, browser-enforced no-outside-connections policy)
if (!/^<!doctype html>/i.test(release) || !/name="viewport"/.test(release) || !/Content-Security-Policy/.test(release)) throw new Error('release page is missing its doctype, viewport or security policy');
// test hooks must never ship to families (compliance finding F11)
// size budget (architecture review, Dec 1, 2026): translations and the audio maps are inline, so every phrase adds to the
// page in six languages. Raise this only on purpose, after checking load time on an older phone.
const PAGE_BUDGET = 6 * 1024 * 1024;
if (Buffer.byteLength(release) > PAGE_BUDGET) throw new Error('release page is ' + Buffer.byteLength(release) + ' bytes, over the ' + PAGE_BUDGET + '-byte budget');
if (/__tb[A-Z]|SELFTEST/.test(release)) throw new Error('test hook in release build: ' + release.match(/__tb[A-Z]\w*|SELFTEST\w*/)[0]);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), release);
fs.writeFileSync(path.join(__dirname, 'dist/test.html'), full);
// offline app: service worker, manifest and icons (used when the page is served from a website)
const version = require('crypto').createHash('sha1').update(release + audioMap + zuriMap).digest('hex').slice(0, 10);
// story-object pictures (art/obj/*.svg) are cached for offline use with the rest of the artwork
const OBJ_FILES = fs.readdirSync(path.join(__dirname, 'src/art/obj')).filter((f) => /\.svg$/.test(f)).sort();
OBJ_FILES.forEach((f) => { const t = fs.readFileSync(path.join(__dirname, 'src/art/obj', f), 'utf8'); if (/https?:\/\/(?!www\.w3\.org\/)/.test(t) || /<script|href="(?!#)/i.test(t)) throw new Error('art/obj/' + f + ' has a link or script'); });
fs.rmSync(path.join(__dirname, 'dist/i18n'), { recursive: true, force: true }); fs.mkdirSync(path.join(__dirname, 'dist/i18n'), { recursive: true });
I18N_LANGS.forEach((l) => {
  const t = R('src/i18n/' + l + '.js');
  if (/<\/script/i.test(t) || /https?:\/\//.test(t)) throw new Error('i18n/' + l + '.js: script tag or outside address');
  fs.writeFileSync(path.join(__dirname, 'dist/i18n', l + '.js'), t);
});
const i18nVersion = require('crypto').createHash('sha1').update(I18N_LANGS.map((l) => R('src/i18n/' + l + '.js')).join('')).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(__dirname, 'dist/sw.js'), R('src/pwa/sw.js').replace('__VERSION__', version + i18nVersion.slice(0, 4)).replace("'./art/coin-quarter.webp']", "'./art/coin-quarter.webp'" + OBJ_FILES.map((f) => ", './art/obj/" + f + "'").join('') + I18N_LANGS.map((l) => ", './i18n/" + l + ".js'").join('') + ']'));
['manifest.webmanifest', 'icon-192.png', 'icon-512.png'].forEach((f) => fs.copyFileSync(path.join(__dirname, 'src/pwa', f), path.join(__dirname, 'dist', f)));
// artwork: copied next to the page (no outside image hosts)
fs.mkdirSync(path.join(__dirname, 'dist/art'), { recursive: true });
fs.readdirSync(path.join(__dirname, 'src/art')).filter((f) => /\.webp$/.test(f)).forEach((f) => fs.copyFileSync(path.join(__dirname, 'src/art', f), path.join(__dirname, 'dist/art', f)));
fs.rmSync(path.join(__dirname, 'dist/sounds'), { recursive: true, force: true }); if (fs.existsSync(path.join(__dirname, 'src/sounds'))) fs.cpSync(path.join(__dirname, 'src/sounds'), path.join(__dirname, 'dist/sounds'), { recursive: true });
fs.rmSync(path.join(__dirname, 'dist/art/obj'), { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'src/art/obj'), path.join(__dirname, 'dist/art/obj'), { recursive: true });
// Pip's recorded voice: copy the audio files next to the page
if (audioMap !== 'null') {
  fs.mkdirSync(path.join(__dirname, 'dist/audio'), { recursive: true });
  JSON.parse(audioMap).sprites.forEach((rel) => fs.copyFileSync(path.join(audioDir, path.basename(rel)), path.join(__dirname, 'dist', rel)));
  if (zuriMap !== 'null') JSON.parse(zuriMap).sprites.forEach((rel) => fs.copyFileSync(path.join(zuriDir, path.basename(rel)), path.join(__dirname, 'dist', rel)));
  // remove voice files left over from an earlier build
  const keep = new Set(JSON.parse(audioMap).sprites.concat(zuriMap !== 'null' ? JSON.parse(zuriMap).sprites : []).map((rel) => path.basename(rel)));
  fs.readdirSync(path.join(__dirname, 'dist/audio')).filter((f) => !keep.has(f) && !fs.statSync(path.join(__dirname, 'dist/audio', f)).isDirectory()).forEach((f) => fs.unlinkSync(path.join(__dirname, 'dist/audio', f)));
  // each recorded language: its speaker maps and the packs they name
  ['es', 'fr', 'ht', 'zh', 'ar'].forEach((l) => fs.rmSync(path.join(__dirname, 'dist/audio', l), { recursive: true, force: true }));
  LANG_REC.forEach((l) => {
    const src = path.join(VOICE_SRC, 'audio-' + l), dst = path.join(__dirname, 'dist/audio', l);
    fs.mkdirSync(dst, { recursive: true });
    new Set(Object.values(JSON.parse(fs.readFileSync(path.join(src, 'index.json'), 'utf8')))).forEach((rel) => {
      const name = path.basename(rel), raw = fs.readFileSync(path.join(src, name), 'utf8'), m = JSON.parse(raw);
      if (/https?:/.test(raw)) throw new Error('outside address in ' + name);
      fs.copyFileSync(path.join(src, name), path.join(dst, name));
      m.sprites.forEach((sp) => fs.copyFileSync(path.join(src, path.basename(sp)), path.join(__dirname, 'dist', sp)));
    });
  });
}
console.log('Built dist/index.html (release)', Buffer.byteLength(release), 'bytes (budget ' + PAGE_BUDGET + '); dist/test.html (with self-test)');
