# turns the script viewer page into one you can edit: Edit on each line, Reviewed on each page, one list of changes
H=[('December 25, 2026','The map header now shows only its title, centered. The line “Tap a place to see what you will learn.” and the small copy of the title are gone.'),
('December 25, 2026','13 new lessons went in: GE15 and WP06 (Grade 1), MS11 and MS12 (Grade 2), FR01 and FR02 (Grade 3), GE16 and MS13 (Grade 4), and FR03, FR04, FR05, EX01 and PT01 (Grade 5). The app now teaches 165 skills. The Shape Lab has a new activity, Draw a Shape.'),
('December 24, 2026','A second full check of the app. 21 faults were fixed, such as a sharing picture with the wrong number of groups, top-bar buttons cut off on small phones, and answer buttons that were too small in the races.'),
('December 24, 2026','Your script edits went in: all 65. Each one is listed under “Your changes” with the words the app shows now.'),
('December 24, 2026','Your Number Hacks Cheat Sheet for Grade 2 is in, with a seven-step lesson for each of its 14 skills. The earlier short sheet stays, and children choose. Two of your lines were corrected: “Trade 10 tens for 1 hundred. That leaves 30.” and “Putting numbers together finds how many in all.”'),
('December 24, 2026','Counting on now starts at the bigger number in every lesson and cheat sheet, and taking away within 20 is drawn as taking away.'),
('December 24, 2026','Pip’s capoeira and Zuri’s superpower now move like real bodies. Locked places name the lantern to light first, and every hint matches its question.'),
('December 24, 2026','Four lessons no longer say their opening sentence twice (PV04, PV05, AS03 and WP02). Each opens with a question.'),
('December 24, 2026','The trapezoid questions were added to the Shape families lesson. Kreyòl now writes “kap” as one word everywhere.'),
('December 23, 2026','Your trapezoid definition is used in every lesson and question.'),
('December 23, 2026','The 146 shorter sentences went in. Eight were adapted so they stay true.'),
('December 23, 2026','The 28 “polish” findings from the content review were fixed.'),
('December 23, 2026','25 of the 27 “should fix” findings were fixed. The trapezoid one followed the same day. The company details are still open.'),
('December 23, 2026','The 12 “fix first” findings were fixed, such as worksheet questions printed without their picture.'),
('December 22, 2026','The “Fix Pip’s mistake” question that froze on place value was fixed.'),
('December 11, 2026','Number Friends lessons, division facts and cheat sheets were added.'),
('December 10, 2026','146 lines were simplified for children, and several names changed, such as Money Smarts and Young Inventor.')]
APPLOG='<h3>Changes made in the app</h3><p class="m">The main wording and lesson changes since the December 10 content audit. New entries are added when your edits are applied.</p><ul>'+''.join(f'<li><b>{a}.</b> {b}</li>' for a,b in H)+'</ul>'
def apply(sub,moved={}):
    import json
    sub('.txt{max-width:76ch}','''.edit textarea,.edit input{width:100%;font:inherit;padding:10px;border:1px solid var(--soft);border-radius:8px;background:var(--bg);color:inherit}.edit textarea{min-height:88px;resize:vertical}.edit label{display:block;font-size:14px;color:var(--soft);margin:8px 0 4px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}.go{background:var(--gold);color:#14193a;border-color:var(--gold);font-weight:700}.item .ln{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}.item .ln>div{flex:1}.item .ln>button{flex:none}
.was{color:var(--soft);text-decoration:line-through}.now{border-inline-start:4px solid var(--gold);padding-inline-start:10px}.warn{color:light-dark(#96000d,#ffb4ab);font-size:14px}.review{background:var(--fill);border-radius:10px;padding:8px 14px;margin:0 0 14px}.review label{display:flex;gap:8px;align-items:center;min-height:44px;font-weight:700}.review input{width:22px;min-height:22px}.review .row{margin:0;justify-content:space-between}
.chg{border-top:1px solid var(--line);padding:14px 0}.chg p{margin:0 0 6px;overflow-wrap:anywhere}#p-mine,#p-log{max-width:90ch}#p-log h3{margin-top:1.2em}#p-log li{margin-bottom:8px}
.txt{max-width:76ch}''')
    sub('.tools{display:grid;grid-template-columns:2fr 1.3fr 1fr 1.3fr;','.tools{display:grid;grid-template-columns:2fr 1.3fr 1fr 1.3fr 1.3fr;')
    sub('</nav>','</nav><p id="note" class="m" role="status" hidden></p>')
    sub('<button role="tab" id="t-counts"','<button role="tab" id="t-mine" aria-selected="false">Your changes</button><button role="tab" id="t-log" aria-selected="false">Change log</button><button role="tab" id="t-counts"')
    sub('<option value="">All kinds</option></select></div>','<option value="">All kinds</option></select></div><div id="frw" hidden><label for="fr">Your review</label><select id="fr"><option value="">All pages</option><option value="no">Not reviewed yet</option><option value="yes">Reviewed</option><option value="edit">With your changes</option></select></div>')
    sub('<section id="p-counts"','<section id="p-mine" role="tabpanel" hidden></section><section id="p-log" role="tabpanel" hidden><h2>Change log</h2><h3>Your edits</h3><div id="mylog"></div>'+APPLOG+'</section><section id="p-counts"')
    sub("const tabs=['scripts','counts'","const tabs=['scripts','mine','log','counts'")
    sub("cur=null,max=150,shared=false;","""cur=null,max=150,shared=false;
let db=null,can=false,mode='wait',ED=new Map(),AP=new Map(),RV=new Map(),USE=[],SIG=new Map(),HAS=new Set(),MOVED=@@MOVED@@;const draft=new Map(),busy=new Set();
const key=(s)=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return'e'+(4294967296*(2097151&b)+(a>>>0)).toString(36)};
const say=(t)=>{$('note').textContent=t;$('note').hidden=!t};
const sig=(p)=>{if(!SIG.has(p.i))SIG.set(p.i,key(p.x.filter((x)=>!x[5]).map((x)=>T[x[1]]).join('|')));return SIG.get(p.i)};
const rev=(p)=>{const r=RV.get(p.i);return r?(r.sig===sig(p)?'yes':'old'):'no'};
const edits=(p)=>p.x.some((x)=>ED.has(x[1]));
const day=(n)=>new Date(n).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
const LIM={1:10,2:12,3:14,4:16,5:18};
const words=(s)=>Math.max(0,...s.split(/[.?!]["”]?(?:\\s+|$)/).map((x)=>(x.match(/[A-Za-z0-9$][A-Za-z0-9$'’,./:-]*/g)||[]).length));
function advice(old,t,p){const w=[],g=/[1-5]/.exec(p.g),lim=g&&LIM[g[0]],n=words(t);if(!t.trim())return['Type the new words, or press Cancel.'];if(lim&&n>lim)w.push('The longest sentence has '+n+' words. The guideline for Grade '+g[0]+' is '+lim+'.');
 const num=(s)=>(s.match(/\\d[\\d,.]*\\d|\\d/g)||[]).sort().join(' ');if(num(old)!==num(t))w.push('The numbers are different from the original. The app works out its own numbers, so say in the note if you meant to change one.');
 if(lim&&/\\bborrow/i.test(t))w.push('Tenbright says “regroup” or “loan”, never “borrow”.');if(lim&&/%|percent/i.test(t))w.push('Tenbright does not show percentages to children.');return w}""")
    # review filter
    sub("return P.filter((p)=>","const rf=$('fr').value,ok=(p)=>!rf||(rf==='edit'?edits(p):rf==='yes'?rev(p)==='yes':rev(p)!=='yes');return P.filter((p)=>ok(p)&&")
    sub("['q','fs','fg','ft'].forEach","['q','fs','fg','ft','fr'].forEach")
    sub("p.i+' · '+p.g+' · '+p.x.length+' lines')","p.i+' · '+p.g+' · '+p.x.length+' lines'+(can&&rev(p)==='yes'?' · Reviewed':'')+(can&&edits(p)?' · Changed':''))")
    sub("['Review status',p.s","['Content review',p.s")
    sub("'Reviewed December 22, 2026.","'Reviewed by Claude on December 22, 2026.")
    sub("a.append(d);\n","a.append(d);if(can)a.append(reviewBox(p));\n")
    sub("const b=el('div');b.append(mk(T[x[1]],q));","const b=el('div');b.append(line(x,p,q));")
    sub("async function go(){","""function line(x,p,q){const box=el('div','ln');const t=x[1],old=T[t];
 const view=()=>{box.className='ln';const l=el('div'),e=ED.get(t);if(e){const o=mk(old,q);o.className='was';l.append(o);const n=el('p','now',e.new);l.append(n);if(e.note)l.append(el('p','m','Note: '+e.note))}else l.append(mk(old,q));box.replaceChildren(l);
  if(can){const b=el('button','',e?'Change':'Edit');b.setAttribute('aria-label',(e?'Change your edit: ':'Edit: ')+old.slice(0,80));b.onclick=()=>open(true);box.append(b)}};
 const open=(focus)=>{box.className='edit';const e=ED.get(t)||{},d=draft.get(t)||{new:e.new??old,note:e.note||''};draft.set(t,d);
  const id='w'+t+'-'+Math.random().toString(36).slice(2,7),l1=el('label','','New words'),ta=el('textarea'),l2=el('label','','Note for Claude (optional)'),nt=el('input'),tip=el('div','warn'),row=el('div','row'),sv=el('button','go','Save'),cx=el('button','','Cancel'),o=el('p','m','Now: '+old);
  ta.id=id;l1.htmlFor=id;nt.id=id+'n';l2.htmlFor=id+'n';ta.value=d.new;nt.value=d.note;ta.maxLength=4000;nt.maxLength=1000;tip.setAttribute('aria-live','polite');
  const n=USE[t],chk=()=>{d.new=ta.value;d.note=nt.value;tip.replaceChildren(...advice(old,ta.value,p).map((s)=>el('p','',s)))};ta.oninput=nt.oninput=chk;
  const shut=()=>{draft.delete(t);view();box.querySelector('button')?.focus()};cx.onclick=shut;
  sv.onclick=async()=>{const w=ta.value.trim(),no=nt.value.trim();if(!w){chk();return}if(w===old&&!no){if(ED.has(t))await drop(t,tip)&&shut();else shut();return}
   if(await put(t,{old,new:w,note:no,page:p.i,title:p.t,kind:TY[x[0]],pages:n,at:Date.now()},tip,sv))shut()};
  ta.onkeydown=(k)=>{if(k.key==='Enter'&&(k.ctrlKey||k.metaKey)){k.preventDefault();sv.click()}else if(k.key==='Escape')shut()};
  row.append(sv,cx);if(ED.has(t)){const r=el('button','','Remove change');r.onclick=async()=>{if(await drop(t,tip))shut()};row.append(r)}
  box.replaceChildren(o,l1,ta,tip,l2,nt);if(n>1)box.append(el('p','m','These words are on '+n.toLocaleString()+' pages. Your change is for all of them. If you mean only this page, say so in the note.'));box.append(row);chk();if(focus)ta.focus()};
 box.t=t;box.view=view;view();if(can&&draft.has(t)&&![...$('show').querySelectorAll('.edit')].some((b)=>b.t===t))open(false);return box}
async function put(t,v,tip,b){if(busy.has(t))return false;busy.add(t);if(b){b.disabled=true;b.textContent='Saving'}try{const b4=ED.get(t),id=b4?.id||key(T[t]);await db.doc('edits/'+id).set(v);log({act:b4?'change':'add',from:b4?b4.new:v.old,to:v.new,original:v.old,note:v.note,page:v.page,title:v.title});ED.set(t,{...v,id});after(t);return true}catch(e){tip.replaceChildren(el('p','','This change was not saved. Your words are still here. Try Save again.'));return false}finally{busy.delete(t);if(b){b.disabled=false;b.textContent='Save'}}}
async function drop(t,tip){try{const b4=ED.get(t);await db.doc('edits/'+(b4?.id||key(T[t]))).delete();if(b4)log({act:'remove',from:b4.new,to:'',original:b4.old,note:b4.note,page:b4.page,title:b4.title});ED.delete(t);after(t);return true}catch(e){tip.replaceChildren(el('p','','The change was not removed. Try again.'));return false}}
const after=(t)=>{document.querySelectorAll('#show .ln').forEach((b)=>{if(b.t===t)b.view()});mine()};
// reviews are kept in one small document per kind of page (L, Q, W...), written one at a time
let line1=Promise.resolve();const CH=new Map();
function mark(id,v){const g=id.split('-')[0],go=async()=>{const d=db.doc('reviews/'+g);if(CH.has(g))await d.update({pages:{[id]:v}});else await d.set({pages:{[id]:v}});CH.set(g,1);if(v)RV.set(id,v);else RV.delete(id)};return line1=line1.catch(()=>{}).then(go)}
function reviewBox(p){const b=el('div','review'),row=el('div','row'),lb=el('label'),c=el('input'),nx=el('button','','Next page to review'),m=el('p','m');c.type='checkbox';const s=rev(p);c.checked=s==='yes';m.setAttribute('aria-live','polite');
 if(s==='yes')m.textContent='Marked '+day(RV.get(p.i).at)+'.';if(s==='old')m.textContent='The words here changed after you reviewed this page on '+day(RV.get(p.i).at)+'.';
 c.onchange=async()=>{const on=c.checked;c.disabled=true;try{const v=on?{sig:sig(p),at:Date.now()}:null;await mark(p.i,v);m.textContent=on?'Marked as reviewed.':'';list();mine()}catch(e){c.checked=!on;m.textContent='That was not saved. Try again.'}c.disabled=false};
 nx.onclick=()=>{const f=P.filter((x)=>x===p||(found.base(x)&&rev(x)!=='yes')),k=f.indexOf(p),n=f[k+1]||f.find((x)=>x!==p);if(!n){m.textContent='Every page that matches your filters is reviewed.';return}cur=n;location.hash=n.i;list0();show();$('show').scrollIntoView()};
 lb.append(c,'I have reviewed this page');row.append(lb,nx);b.append(row,m);return b}
found.base=(p)=>{const s=$('fs').value,g=$('fg').value;return(!s||p.s===s)&&(!g||p.g===g)};
let ALL=[],LG=[];
// an edit is done once the log holds an 'app' entry newer than it; 'ask' means Claude needs an answer first
const done=(e)=>{const a=AP.get(e.id);return a&&a.at>=e.at?a:null},inApp=(e)=>done(e)?.act==='app';
let AT=new Map(),IX=new Map();
function fold(){const n=new Map();ALL.forEach((v)=>{if(inApp(v))return;const i=AT.get(v.id)??IX.get(v.old)??IX.get(MOVED[v.id]);if(i!=null&&!n.has(i))n.set(i,v)});const ch=new Set([...n.keys(),...ED.keys()].filter((i)=>JSON.stringify(n.get(i))!==JSON.stringify(ED.get(i))));ED=n;ch.forEach((t)=>document.querySelectorAll('#show .ln').forEach((b)=>{if(b.t===t)b.view()}))}
// the log only ever grows: every save, change and removal adds an entry, and the page has no way to delete one
async function log(v){const d=db.collection('log').doc(),x={...v,at:Date.now()};for(let i=0;i<2;i++){try{await d.set(x);return}catch(e){await new Promise((r)=>setTimeout(r,700))}}say('Your change is saved, but it could not be added to the change log.')}
function logs(){const a=$('mylog');if(!can){a.replaceChildren(el('p','',mode==='wait'?'Checking for your log.':'Only the owner and editors can see this part.'));return}
 a.replaceChildren(el('p','m',LG.length?'Newest first. Entries stay here even if you remove an edit.':'No edits yet. Every edit you save, change or remove will be listed here with its date and time.'));
 LG.forEach((e)=>{const d=el('div','chg'),w=new Date(e.at).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'});d.append(el('p','m',w+' · '+({add:'Edited',change:'Edit changed',remove:'Edit removed',app:'Applied to the app',ask:'Question for you'}[e.act]||'Edited')+' · '+(e.title||'')+' · '+(e.page||'')),el('p','was',e.from));if(e.to)d.append(el('p','now',(e.act==='app'?'The app shows: ':'')+e.to));if(e.act==='remove')d.append(el('p','m','The original words stay.'));if(e.note)d.append(el('p','m','Note: '+e.note));a.append(d)})}
function mine(){const a=$('p-mine');a.replaceChildren(el('h2','','Your changes'));const n=ALL.filter((e)=>!inApp(e)).length;logs();$('t-mine').textContent='Your changes'+(n?' ('+n+')':'');
 if(!can){a.append(el('p','',mode==='wait'?'Checking for your saved changes.':'You can read the script here. Only the owner and editors can change it.'));return}
 const r=P.filter((p)=>rev(p)==='yes').length;a.append(el('p','',r.toLocaleString()+' of '+P.length.toLocaleString()+' pages reviewed.'+(ALL.length?'':' No changes yet. Open Page scripts and press Edit beside any line.')));
 if(!ALL.length)return;const wait=ALL.filter((e)=>!inApp(e)),ok=ALL.filter(inApp);
 if(wait.length){a.append(el('h3','','Not in the app yet ('+wait.length+')'),el('p','m','These changes are saved here. Ask Claude to apply your script changes when you are ready.'));wait.forEach(card)}
 if(ok.length){a.append(el('h3','','In the app ('+ok.length+')'),el('p','m','Where the app’s words differ from yours, the reason is given. To change one again, press Open page and edit the line there.'));ok.forEach(card)}
 function card(e){const d=el('div','chg'),A=done(e);if(A?.act==='app'){d.append(el('p','m',e.title+' · '+e.page+' · '+e.kind+' · In the app since '+day(A.at)),el('p','was',e.old),el('p','m','Your words'),el('p','',e.new));if(e.note)d.append(el('p','m','Your note: '+e.note));d.append(el('p','m','The app shows'),el('p','now',A.to));if(A.note)d.append(el('p','m','Why it differs: '+A.note));const p=P.find((x)=>x.i===e.page);if(p){const w=el('div','row'),b=el('button','','Open page');b.onclick=()=>to(p,A.line);w.append(b);d.append(w)}a.append(d);return}
  d.append(el('p','m',e.title+' · '+e.page+' · '+e.kind+' · '+day(e.at)+(!HAS.has(e.old)&&HAS.has(MOVED[e.id])?' · The app reworded this line. Your change is beside the new words.':!HAS.has(e.old)?' · The original words are no longer in the script':'')),Object.assign(el('p','was',e.old)),el('p','now',e.new));if(e.note)d.append(el('p','m','Note: '+e.note));if(A)d.append(el('p','warn','Question for you: '+A.note));
  const p=P.find((x)=>x.i===e.page),w=el('div','row');if(p){const b=el('button','','Open page');b.onclick=()=>to(p,A?.line||(HAS.has(e.old)?e.old:MOVED[e.id]));w.append(b)}
  const x=el('button','','Remove');const tip=el('p','warn');x.onclick=async()=>{x.disabled=true;try{await db.doc('edits/'+e.id).delete();log({act:'remove',from:e.new,to:'',original:e.old,note:e.note,page:e.page,title:e.title})}catch(z){tip.textContent='The change was not removed. Try again.';x.disabled=false}};w.append(x);d.append(w,tip);a.append(d)}}
function to(p,t){cur=p;location.hash=p.i;shared=true;$('t-scripts').click();list0();show();const L=[...document.querySelectorAll('#show .ln')],cut=(x)=>(x||'').replace(/\\d+ of \\d+.*$/s,''),l=L.find((y)=>T[y.t]===t)||(t&&L.find((y)=>cut(T[y.t])===cut(t)));(l||$('show')).scrollIntoView({block:l?'center':'start'})}
async function connect(){const no=()=>{mode='read';mine()};mine();if(!window.claude||!claude.use)return no();db=await claude.use('db');if(!db)return no();const u=await claude.use('user');let ok=null;try{ok=u?await u.canEdit():null}catch(e){}if(ok===false)return no();
 AT=new Map(T.map((t,i)=>[key(t),i]));IX=new Map(T.map((t,i)=>[t,i]));const got={};let tm=setTimeout(()=>say('Your saved changes are taking a while to load. Editing starts when they arrive.'),10000);
 const fail=()=>{clearTimeout(tm);can=false;mode='read';say('Your saved changes are out of reach right now, so editing is off. Reload the page to try again.');list();show();mine()};
 const ready=(k)=>{got[k]=1;if(!got.e||!got.r||!got.l)return;clearTimeout(tm);if(!can)say('');if(!can){can=true;$('frw').hidden=false;list();show()}mine()};
 db.collection('edits').limit(1000).onSnapshot((s)=>{const all=[];s.docs.forEach((d)=>{const v=d.data();if(!v||typeof v.new!=='string')return;all.push({...v,id:d.id})});ALL=all.sort((a,b)=>b.at-a.at);if(s.size>=1000)say('You have 1,000 or more changes. Ask Claude to apply them before you add more.');fold();if(!s.metadata.fromCache)ready('e');else if(can)mine()},fail);
 db.collection('log').orderBy('at','desc').limit(1000).onSnapshot((s)=>{LG=s.docs.map((d)=>d.data()).filter((x)=>x&&x.from!=null);AP=new Map();LG.forEach((x)=>{if(x.edit&&!AP.has(x.edit))AP.set(x.edit,x)});fold();logs();if(!s.metadata.fromCache)ready('l');else if(can)mine()},()=>{ready('l');say('The change log is out of reach right now. Reload the page to try again.')});
 db.collection('reviews').onSnapshot((s)=>{const n=new Map();s.docs.forEach((d)=>{CH.set(d.id,1);Object.entries(d.data().pages||{}).forEach(([k,v])=>{if(v&&v.sig)n.set(k,v)})});RV=n;if(!s.metadata.fromCache)ready('r')},fail)}
addEventListener('beforeunload',(e)=>{for(const[t,d]of draft)if(d.new.trim()!==(ED.get(t)?.new??T[t])||d.note.trim()!==(ED.get(t)?.note||'')){e.preventDefault();return}});
async function go(){""")
    sub("L=T.map((x)=>x.toLowerCase());","L=T.map((x)=>x.toLowerCase());HAS=new Set(T);P.forEach((p)=>new Set(p.x.map((x)=>x[1])).forEach((t)=>{USE[t]=(USE[t]||0)+1}));")
    sub("$('status').textContent='The scripts did not load. Reload the page to try again.'}}","$('status').textContent='The scripts did not load. Reload the page to try again.';return}connect().catch(()=>say('Editing did not start. Reload the page to try again.'))}")
    sub('@@MOVED@@',json.dumps(moved,ensure_ascii=False).replace('</','<\\/'))
