#!/usr/bin/env python3
"""A child who taps anything, anywhere (QC review, Dec 24, 2026): thousands of random taps through the whole app, in every language.
No crash, no dead end, no empty screen, no page wider than the window, no request outside the app, no leftover marker ("{Q}"),
and no English left on a screen in another language ("Where does", "Race" and nine names of solids had been). Seeds are fixed."""
import collections, json, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
RUNS = [('en', 390, 3), ('es', 768, 5), ('fr', 375, 4), ('ht', 375, 1), ('zh', 390, 2), ('ar', 820, 3), ('ko', 375, 5)]
JS = r"""async ([sec,seed])=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));let s=seed;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
const SKIP=new Set(['askDeleteAll','askDelete','doDelete','doDeleteAll','reloadData','copyData','wbPrint','csPrint','whoLang','lang','installVoice','testSound','soundCheck','heaven','earth_']);
const out={},views={},acts={};const note=(k,d)=>{(out[k]=out[k]||{});out[k][d]=(out[k][d]||0)+1};let n=0;const end=performance.now()+sec*1000;const recent=[];const I=TBi18n;I.misses.clear&&I.misses.clear();let same=0,last='';
while(performance.now()<end){const app=document.querySelector('#app');const modal=document.querySelector('#pause-layer:not([hidden]) button')?document.querySelector('#pause-layer'):null;
 const root=modal||app;const txt=root.innerText;const v=(app.firstElementChild&&app.firstElementChild.className||'').split(' ').slice(0,2).join('.')+'|'+(document.querySelector('h1,h2')||{}).textContent;
 views[(app.querySelector('main,.stage')||app).className.slice(0,40)]=1;
 const m=txt.match(/.{0,40}(\{[NWPTQC]\d*\}|⟨|undefined|NaN|\[object).{0,30}/);if(m)note('MARKER',m[0]+' @'+recent.slice(-2));
 if(!txt.trim())note('BLANK',recent.slice(-3).join('>'));
 const de=document.documentElement;if(de.scrollWidth>innerWidth+1)note('WIDE',(document.querySelector('h1,h2')||{}).textContent+' '+de.scrollWidth+' @'+recent.slice(-1));
 for(const b of root.querySelectorAll('button')){const r=b.getBoundingClientRect();if(!r.width||b.closest('[inert]'))continue;if(b.scrollWidth>b.clientWidth+2&&getComputedStyle(b).overflow!=='visible')note('CLIP',b.dataset.act+': '+b.textContent.trim().slice(0,40)+' '+b.scrollWidth+'>'+b.clientWidth);if((r.left<-2||r.right>innerWidth+2)&&!b.closest('.isl-wrap,.isl-scroll,[class*=scroll],.isl-frame,.island'))note('OFFSCREEN',b.dataset.act+': '+b.textContent.trim().slice(0,30)+' '+Math.round(r.left)+'-'+Math.round(r.right))}
 let bs=[...root.querySelectorAll('button,[data-act]')].filter(b=>!b.disabled&&b.offsetParent!==null&&!b.closest('[inert]')&&!SKIP.has(b.dataset.act));
 if(!bs.length){note('DEAD END',v+' @'+recent.slice(-4).join('>'));__tbView('map');continue}
 let b=bs[Math.floor(rnd()*bs.length)];
 // finish questions often: press the main button when there is one
 if(rnd()<.35){const p=bs.filter(x=>x.matches('.primary,.btn.big,.go'));if(p.length)b=p[Math.floor(rnd()*p.length)]}
 const t0=performance.now();recent.push(b.dataset.act+(b.dataset.id||b.dataset.v||''));if(recent.length>8)recent.shift();acts[b.dataset.act]=(acts[b.dataset.act]||0)+1;
 try{if(b.click)b.click();else b.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:200,clientY:200}))}catch(e){note('THROW',String(e)+recent.slice(-3))}
 const dt=performance.now()-t0;if(dt>400)note('SLOW',b.dataset.act+' '+Math.round(dt));n++;await sleep(rnd()<.1?60:4);
 if(n%400===0&&rnd()<.6)__tbView('map');if(n%300===0){const c=__tbChild();if(!c)break;c.focus=['all',1,2,3,4,5][Math.floor(rnd()*6)]}
 if(!__tbChild||n>60000)break}
return {n,out,acts:Object.keys(acts).length,views:Object.keys(views).length,miss:[...I.misses].slice(0,12),missn:I.misses.size,actl:acts}}"""
SET = """(g)=>{const c=__tbChild(),E=TBEngine;c.placementDone=true;c.focus=g;c.grade=Math.max(4,g);E.SKILL_ORDER.forEach((id,i)=>{const st=c.skills[id];if(E.gradeOf(id)<g||i%3===0){st.status='mastered';st.learned=true}});E.refreshUnlocks(c.skills);const s=__tbLife().settings;s.investing=true;s.loans=true;s.trials=true;s.adventures=true;s.invites=true;__tbView('map')}"""
BAR = r"""() => { const out = [], R = (e) => e.getBoundingClientRect(), bar = document.querySelector('.topbar, .walk-top');
  if (bar) { const bs = [...bar.querySelectorAll('button')].filter((b) => b.offsetParent);
    for (const b of bs) { const g = document.createRange(), nick = b.querySelector('.nick'); g.selectNodeContents(b); const c = R(nick || g), r = R(b); if (c.left < r.left - 1 || c.right > r.right + 1) out.push('words outside the button ' + b.textContent.trim()); }
    for (const h of bar.querySelectorAll('h1, h2, .eyebrow, .dots, strong')) { const g = document.createRange(); g.selectNodeContents(h); const c = R(g); for (const b of bs) { const r = R(b); if (!b.contains(h) && Math.min(c.right, r.right) - Math.max(c.left, r.left) > 2 && Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top) > 2) out.push('title under the button ' + b.textContent.trim()); } } }
  for (const t of document.querySelectorAll('svg text')) if (/^\d+ \d+\/\d+$/.test(t.textContent)) { if (t.getExtentOfChar(0).x > t.getExtentOfChar(t.textContent.indexOf(' ') + 1).x) out.push('mixed number backwards ' + t.textContent); }
  return out; }"""
SMALL = r"""() => { const out = {}; let n = 0; const c = __tbChild(); for (const k in c.skills) c.skills[k].status = 'mastered';
  const chk = (w) => { for (const b of document.querySelectorAll('main .choices button, main .pad button, main .checkbtn')) { const r = b.getBoundingClientRect(); if (!r.width) continue; n++; if (r.width < 63.5 || r.height < 63.5) out[w + ' ' + b.textContent.trim().slice(0, 12)] = Math.round(r.width) + ' x ' + Math.round(r.height); } };
  for (const id of TBEngine.SKILL_ORDER) { __tbShow(id, 0); chk(id); }
  for (const g of ['bridge', 'pizza', 'detective', 'friends', 'race', 'zrace']) for (let i = 0; i < 20; i++) { __tbGame(g, i); chk('game ' + g); }
  return [n, out]; }"""
def run(a):
    lang, width, grade = a
    errs, out, res = collections.Counter(), set(), {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--mute-audio'])
        pg = b.new_page(viewport={'width': width, 'height': 800})
        pg.on('pageerror', lambda e: errs.update([str(e)[:300]]))
        pg.on('request', lambda r: out.add(r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
        pg.goto('file://%s/dist/test.html#selftest' % ROOT); pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click(); pg.fill('#nick', 'Ana'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
        pg.evaluate("async (l) => { await TBi18n.ensure(l); await __tbSetLang(l); }", lang); pg.evaluate(SET, grade)
        res = pg.evaluate(JS, [22, 4000 + grade * 17 + width])
        # the places a random tap may miss: every solid in Shape Explorer, and the Number Line's question
        if lang != 'en':
            pg.evaluate("() => TBi18n.misses.clear()")
            names = pg.evaluate("""() => { const tap = (act, id) => { const b = document.createElement('button'); b.dataset.act = act; b.dataset.id = id; document.querySelector('#app').append(b); b.click(); };
                __tbView('map'); TBi18n.misses.clear(); tap('slStart', 'explorer'); let seen = 0; for (const id of TBEngine.SL_SOLIDS) { tap('slSolid', id); if (document.querySelector('.sl-facts')) seen++; }
                return seen < 12 ? ['only ' + seen + ' solids shown'] : [...TBi18n.misses]; }""")
            line = pg.evaluate("""() => { __tbView('map'); const b = document.createElement('button'); b.dataset.act = 'lineStart'; document.querySelector('#app').append(b); b.click(); return document.querySelector('.bubble p').innerText; }""")
            res['solids'], res['line'] = names, line
        # the top bar on phones: words stay inside their button and nothing lies on top of the title; "1 2/4" is never "2/4 1"
        res['bar'] = []
        for w in (320, 360, 375, 390, 430):
            pg.set_viewport_size({'width': w, 'height': 800})
            for js in ["__tbView('map')", "__tbChild().nickname = 'Maximilianawwwww', __tbView('map')", "__tbView('island')", "__tbView('shapelab')", "__tbView('games')", "__tbShow('GE05', 0)", "__tbShow('DA06', 0)", "__tbGame('race', 1)", "__tbLinePlotRace()"]:
                if 'LinePlot' in js: js = "const s = __tbGame('zrace', 5), it = TBEngine.generate('DA06', TBEngine.makeRng(3)); s.rounds[s.i] = { game: 'zrace', skill: 'DA06', item: it, prompt: it.prompt, answer: String(it.answer), how: '' }; __tbSetLang('%s')" % lang
                pg.evaluate("async () => { %s; await new Promise((r) => requestAnimationFrame(r)); }" % js); res['bar'] += ['%d px %s: %s' % (w, js[:22], x) for x in pg.evaluate(BAR)]
        # answer buttons are at least 64 px, whatever the answers are ("<" in a race had shrunk to 36 px)
        pg.set_viewport_size({'width': width, 'height': 800}); res['small'] = pg.evaluate(SMALL)
        b.close()
    return a, res, dict(errs), sorted(out)
fails = 0
def check(name, ok, detail=''):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ': ' + str(detail)[:700])); fails += not ok
with ThreadPoolExecutor(3) as ex:
    for (lang, width, grade), r, errs, out in ex.map(run, RUNS):
        w = '%s, %d px, Grade %d' % (lang, width, grade); o = r['out']
        check('%s: %d taps on %d kinds of button, no error' % (w, r['n'], r['acts']), r['n'] > 60 and not errs and not o.get('THROW'), (errs, o.get('THROW'), r['n']))
        check('%s: no dead end and no empty screen' % w, not o.get('DEAD END') and not o.get('BLANK'), o)
        check('%s: no leftover marker or "undefined"' % w, not o.get('MARKER'), o.get('MARKER'))
        check('%s: nothing wider than the window, no cut-off button' % w, not (o.get('WIDE') or o.get('CLIP') or o.get('OFFSCREEN')), {k: o.get(k) for k in ('WIDE', 'CLIP', 'OFFSCREEN')})
        check('%s: no request outside the app' % w, not out, out)
        check('%s: top bar and mixed numbers in order from 320 to 430 px' % w, not r['bar'], r['bar'][:6])
        check('%s: %d answer buttons are 64 px or more' % (w, r['small'][0]), r['small'][0] > 1500 and not r['small'][1], r['small'])
        if lang != 'en':
            check('%s: no English left on any screen' % w, not r['missn'] and not r['solids'] and 'Where' not in r['line'], (r['miss'], r['solids'], r['line']))
print('%d failed' % fails if fails else 'All random tap checks passed'); sys.exit(1 if fails else 0)
