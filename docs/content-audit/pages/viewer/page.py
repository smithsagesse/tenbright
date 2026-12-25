import json,re,os,sys,collections
H0=os.path.dirname(os.path.abspath(__file__))+'/'; S=sys.argv[1].rstrip('/')+'/'  # folder with viewer.json from build.py; writes site/
sys.path.insert(0,H0); SRC=H0+'base.html'
h=open(SRC,encoding='utf8',newline='').read(); v=json.load(open(S+'viewer.json')); c=v['counts']; n=lambda x:format(x,',')
P=json.load(open(S+'viewer.json.full')); sec=c['bysec']; real={k:x for k,x in sec.items() if k[0]!='H'}; items=sum(x[1] for x in real.values()); H=sum(x[1] for k,x in sec.items() if k[0]=='H')
NEW=sorted({p['id'] for p in P}-set(json.load(open(H0+'scored-ids.json'))))  # pages made after the December 22 review
rows=lambda r:''.join(f'<tr><td>{a}</td><td class="n">{b}</td></tr>' for a,b in r)
SKIP={'Button','Screen-reader label','Form label or option','Short working (on the paper view)','Words in a picture','Phrase','Heading'}
tot,ov=collections.Counter(),collections.Counter(); bt=collections.Counter()
for p in P:
    if p['section'][0]!='H':
        for i in p['items']: bt[i['type']]+=1
    m=re.search('[1-5]',p.get('grade') or '')
    if p['section'][0]=='B' and m:
        for i in p['items']:
            if i['type'] not in SKIP: tot[m[0]]+=1; ov[m[0]]+=i['over']
sp={w:len(next(p for p in P if p['id']=='Z-spoken-'+w)['items']) for w in ('pip','zuri')}
def sub(a,b,rx=False):
    global h
    k=len(re.findall(a,h,re.S)) if rx else h.count(a); assert k==1,(k,a[:80]); h=re.sub(a,lambda m:b,h,flags=re.S) if rx else h.replace(a,b)
sub('copied from the running app on December 22, 2026. Nothing in the app was changed. No page has been reviewed yet.','copied from the running app on December 25, 2026. It includes the approved review fixes, the shorter sentences, the trapezoid definition, the Shape families questions, the lock and hint messages, the Grade 2 cheat sheet with its 14 hack lessons, the owner’s script edits, the fixes from the second full check, the 13 new lessons and Draw a Shape. The owner can edit any line right here.')
sub('Also holds the audit method, what could not be reached, and first findings.','Also holds the method, what could not be reached, and what the checks show.')
sub(r'<dl class="nums">.*?</dl>','<dl class="nums">'+''.join(f'<div><dt>{a}</dt><dd>{n(b)}</dd></div>' for a,b in [('pages and printed sheets',c['pages']),('lines on those pages, shared buttons included',items),('different wordings',c['unique']),('different spoken lines',c['spoken'])])+'</dl>',True)
sub('>First findings</button>','>What the checks show</button>'); sub('>Review method</button>','>Method</button>')
names={k:k.split('. ',1)[1] for k in real}
sub(r'(?<=<th class="n">Pages</th><th class="n">Lines</th></tr></thead><tbody>).*?(?=</tbody>)',''.join(f'<tr><td>{names[k]}</td><td class="n">{n(x[0])}</td><td class="n">{n(x[1])}</td></tr>' for k,x in real.items())+f'<tr><td>Total</td><td class="n">{n(c["pages"])}</td><td class="n">{n(items)}</td></tr>',True)
sub(r'(?<=<tr><th>Kind</th><th class="n">Lines</th></tr></thead><tbody>).*?(?=</tbody>)',rows((k,n(x)) for k,x in bt.most_common()),True)
sub(r'<h2>Status today</h2>.*?</table></div>','<h2>Status on December 25, 2026</h2><div class="scroll"><table><thead><tr><th>Measure</th><th class="n">Count</th></tr></thead><tbody>'+rows([('Pages found and extracted',n(c['pages'])),('Pages reviewed and scored on December 22, before the fixes',n(c['pages']-len(NEW))),('Pages added since then, not scored',n(len(NEW))),('Pages scored again since the fixes','0'),('Review findings fixed','66 of 67'),('Shorter sentences added','146'),('Games, adventures, projects and activities',n(c['activities'])),('Pages with freshly made questions',n(c['dynamic'])),('Screen states opened',n(c['states']))])+'</tbody></table></div>',True)
g=lambda k:f'{n(ov[k])} of {n(tot[k])} lines ({ov[k]/tot[k]*100:.1f}%)'
sub(r'(?<=<section id="p-found" role="tabpanel" hidden class="txt">).*?(?=</section>)',f'''<h2>Fixed since December 22</h2><ul><li><b>Repeated openings.</b> Four lessons said their opening sentence twice (PV04, PV05, AS03 and WP02). Each now opens with a question.OLDCOPY</li><li><b>The frozen question.</b> "Fix Pip’s mistake" on place value (F-PV04) now goes through to the end.</li><li><b>Percentages.</b> The Number Line warm-up (called Lantern Line until December 24) no longer gives children percentages. The only percentages left are on pages for grown-ups.</li><li><b>The review findings.</b> 66 of the 67 are fixed. The last one is the company’s name, address, email and phone.</li><li><b>Shorter sentences.</b> All 146 are in. Eight were adapted so they stay true.</li></ul>
<h2>What the automatic checks show</h2><ul><li><b>Math:</b> SUMS simple number sentences were recalculated. The FALSE false ones are all on pages that show a mistake on purpose: "Fix Pip’s mistake", the untrue card in "Teach Pip", and the mistake question on worksheets. This does not check pictures, wording or longer working.</li><li><b>Sentence length:</b> on lesson and question pages, {g('1')} in Grade 1 have a sentence over 10 words. In Grade 2, {g('2')} have one over 12. Grades 3 to 5 have {ov['3']+ov['4']+ov['5']} in all.</li><li><b>AI mentions:</b> only on the welcome, consent and privacy pages, which are for grown-ups. They are promises that children’s data is not used to train AI. Pip and Zuri never mention it.</li></ul><p>These checks are pointers. They do not replace a teacher’s review.</p><h2>How to change the script</h2><p>Open Page scripts, find the line and press Edit. Your new words are saved here, and nothing in the app changes until you ask Claude to apply them. Then the change is made in the app, translated, recorded and tested.</p>''',True)
sub(r'1,099(?= pages make new questions each time)',n(c['dynamic']),True)
sub('6,623 lines on the recording lists (4,852 for Pip, 1,771 for Zuri)',f"{n(sp['pip']+sp['zuri'])} lines on the recording lists ({n(sp['pip'])} for Pip, {n(sp['zuri'])} for Zuri)")
sub('Of the 7,590 phrases the app can translate, 759 were not matched. 141 of them are in the app code, on screens that need a special state. The other 618 have',f"Of the {n(c['phrases'])} phrases the app can translate, {n(c['incode']+c['notfound'])} were not matched. {n(c['incode'])} of them are in the app code, on screens that need a special state. The other {n(c['notfound'])} have")
sub('<li><b>F-PV04.</b> The page freezes, so what comes after it could not be read.</li>','')
sub('<h2>How each page will be graded</h2>','<h2>How each page was graded</h2>'); sub('so they will not decide a result','so they did not decide a result')
sub(r'<h2>How the review will run</h2>.*?</ol>','<h2>The review</h2><p>Every page the app had on December 22, 2026 was read and scored out of 100 that day. Pages added since then have not been scored. The findings, scores and proposed sentences are in the <a href="https://claude.ai/artifact/EALnBp1sXUtHDsKkVq7Mbe">content review</a>, which describes the app before the fixes. The wording here is newer and has not been scored again.</p>',True)
sub("['Review status','Not reviewed']","['Review status',p.s.startsWith('H')?'Not reviewed':UNSCORED.has(p.i)?'New since the December 22 review. Not scored yet.':'Reviewed December 22, 2026. Wording changed since then has not been scored again.']")
sub(r'const TY=\[.*?\]','const UNSCORED=new Set('+json.dumps(NEW)+'),TY='+json.dumps(v['types']),True)
sub('.txt{max-width:76ch}','.txt{max-width:76ch}.txt a{color:var(--link)}')
num=r'\$?[\d,]+(?:\.\d+)?(?:/\d+)?'; from fractions import Fraction as F
def f(x):
    x=x.replace('$','').replace(',',''); a,_,b=x.partition('/'); return F(a)/F(b) if b else F(a)
seen={}
for p in P:
    for i in p['items']:
        for m in re.finditer(r'(?<![\d/.,+−×÷=)a-zA-Z] )(?<![\d/.,$(])('+num+r') ([+−×÷]) ('+num+r') = ('+num+r')(?![\d/]| [+−×÷/]| ?remainder| R)',i['text']):
            a,op,b,r=m.groups()
            try: a,b,r=[f(x.rstrip(',')) for x in (a,b,r)]; ok=r=={'+':a+b,'−':a-b,'×':a*b,'÷':a/b if b else None}[op]
            except Exception: continue
            seen.setdefault(m[0],[ok,set()])[1].add(p['id'])
bad={k:x[1] for k,x in seen.items() if not x[0]}; assert all(q[0] in 'FTW' for x in bad.values() for q in x),bad
sub('OLDCOPY',' This copy of the script was made just before that fix, so it still shows the old openings.' if any('Every digit sits in a place' in x for x in v['T']) else '')
sub('SUMS',n(len(seen))); sub('FALSE',n(len(bad)))
from editor import apply; apply(sub,json.load(open(S+'moved.json')) if os.path.exists(S+'moved.json') else {})
os.makedirs(S+'site',exist_ok=True); open(S+'site/index.html','w',encoding='utf8',newline='').write(h)
D=lambda o,f:json.dump(o,open(S+'site/'+f,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
D(v['T'],'texts.json'); D(v['pages'],'pages.json')
print('items',items,'long',dict(ov),dict(tot),'sums',len(seen),len(bad),'left:',re.findall(r'.{30}December 22.{30}|.{20}(?:84,543|1,368|20,059).{10}',h))
