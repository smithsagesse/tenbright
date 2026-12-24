import http.server,threading,functools,json,os
from playwright.sync_api import sync_playwright as X
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site')); threading.Thread(target=h.serve_forever,daemon=True).start(); u=f'http://127.0.0.1:{h.server_port}/'
MOCK='''window.__ed=EDIT;(()=>{const K='mockdb',D=()=>JSON.parse(localStorage.getItem(K)||'{}'),W=(o)=>{localStorage.setItem(K,JSON.stringify(o));subs.forEach((f)=>f())},subs=[];
const col=(c)=>({limit(){return this},orderBy(){this.o=1;return this},doc(){return doc(c+'/x'+Math.random().toString(36).slice(2))},onSnapshot(n){const f=()=>{const o=D();const docs=Object.keys(o).filter((k)=>k.startsWith(c+'/')).map((k)=>({id:k.split('/')[1],exists:true,data:()=>o[k]}));if(this.o)docs.sort((a,b)=>b.data().at-a.data().at);n({docs,size:docs.length,metadata:{fromCache:false}})};subs.push(f);setTimeout(f,50)}});
const merge=(a,b)=>{for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&a[k]?merge(a[k],b[k]):b[k];return a};
const doc=(p)=>({async set(v){if(window.__fail)throw{code:'unavailable'};const o=D();o[p]=v;W(o)},async update(v){const o=D();if(!o[p])throw{code:'invalid_argument'};merge(o[p],v);W(o)},async delete(){const o=D();delete o[p];W(o)}});
window.claude={use:async(n)=>n==='db'?{collection:col,doc}:n==='user'?{canEdit:async()=>window.__ed}:null}})()'''
def ck(n,c): print('ok  ' if c else 'FAIL',n)
with X() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w in (1280,390):
        c=b.new_context(viewport={'width':w,'height':900}); g=c.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x))); g.route('**/fonts.g*',lambda r:r.abort()); g.add_init_script(MOCK.replace('EDIT','true')); g.goto(u+'#L-GE06'); g.wait_for_selector('.review')
        ck('edit buttons',g.locator('#show .ln button').count()>5)
        g.locator('#show .ln button').first.click(); ta=g.locator('#show textarea'); old=ta.input_value(); ck('starts with current words, focused',old!='' and g.evaluate("document.activeElement.tagName")=='TEXTAREA')
        ta.fill('One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen 55 borrow.'); t=g.inner_text('#show .warn'); ck('live advice',all(x in t for x in('guideline for Grade 5','numbers are different','never “borrow”')))
        g.evaluate('window.__fail=1'); g.click('.go'); g.wait_for_timeout(80); ck('failed save keeps words','not saved' in g.inner_text('#show .warn') and 'nineteen' in ta.input_value()); g.evaluate('window.__fail=0')
        g.fill('#q','GE06'); g.wait_for_timeout(400); ck('draft survives search','nineteen' in g.locator('#show textarea').input_value()); 
        g.locator('#show textarea').fill('Can a shape have more than one name?'); g.locator('#show .edit input').fill('Shorter <b>x</b>'); g.screenshot(path=f'e1-{w}.png'); g.click('.go'); g.wait_for_selector('.now'); ck('saved in place',g.inner_text('#show .now')=='Can a shape have more than one name?')
        g.check('.review input'); g.wait_for_timeout(100); ck('review marked','Marked as reviewed' in g.inner_text('.review')); g.click('text=Next page to review'); g.wait_for_timeout(100); ck('moves to next page',not g.url.endswith('L-GE06')); n2=g.url.split('#')[1]; g.check('.review input'); g.wait_for_timeout(100)
        g.reload(); g.wait_for_selector('.review'); ck('kept after reload; count',g.inner_text('#t-mine')=='Your changes (1)' and g.is_checked('.review input'))
        g.select_option('#fr','yes'); g.wait_for_timeout(350); ck('reviewed filter',g.inner_text('#status').startswith('2 pages')); g.select_option('#fr','edit'); g.wait_for_timeout(350); print('    with changes:',g.inner_text('#status')); g.select_option('#fr','')
        g.click('#t-mine'); g.screenshot(path=f'e2-{w}.png'); m=g.inner_text('#p-mine'); ck('list shows change, note as text',old in m and '<b>x</b>' in m and '2 of' in m); g.click('#p-mine >> text=Open page'); ck('opens the line',g.locator('#show .now').first.is_visible())
        g.click('#t-mine'); g.click('#p-mine >> text=Remove'); g.wait_for_timeout(100); ck('removed',g.inner_text('#t-mine')=='Your changes' and 'No changes yet' in g.inner_text('#p-mine'))
        g.click('#t-log'); g.wait_for_timeout(100); m=g.inner_text('#mylog'); ck('log keeps both entries after removal',m.index('Edit removed')<m.index('Edited ·') and g.locator('#mylog .chg').count()==2 and old in m); ck('app history','146 shorter' in g.inner_text('#p-log')); g.screenshot(path=f'e3-{w}.png')
        ck('no sideways scroll',g.evaluate('document.documentElement.scrollWidth')<=w); ck('no errors '+str(e),not e); c.close()
    for m,n in((MOCK.replace('EDIT','false'),'reader'),('','no storage')):
        c=b.new_context(); g=c.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x))); g.route('**/fonts.g*',lambda r:r.abort()); 
        if m: g.add_init_script(m)
        g.goto(u); g.wait_for_timeout(1500); g.click('#t-mine'); ck(n+': reads, cannot edit',g.locator('#show .ln').count()>3 and g.locator('#show .ln button').count()==0 and 'Only the owner' in g.inner_text('#p-mine') and not e)
