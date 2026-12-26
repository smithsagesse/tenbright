import sys,math,numpy as np
from mathutils import Vector
from PIL import Image,ImageDraw
import __main__ as K
for k,v in list(vars(K).items()):
    if not k.startswith('__'): globals()[k]=v
GOLDC='#F5AE1E'
def gold(): return mat('gold',GOLDC,.26,.6,metal=.45)
def blue(): return mat('tblue','#1B45C7',.25,.9)
def white(): return mat('white','#F6F7FB',.4,.5)
def T(s,c,sz,m,**k): return K_text(s,c,sz,m,**k)
def K_text(*a,**k): globals()['FONT']=K.FONT;return K.text(*a,**k)
def torso_y(x,z,o=0):
    y=np.linspace(-.6,0,600);d=torsof([np.full(600,x),y,np.full(600,z)]);return float(y[np.argmax(d<o)])
def badge(c1,c2,z=1.44,r=.118): y=torso_y(0,z);disc((0,y-.012,z),r,.022,c1);disc((0,y-.03,z),r*.84,.012,c2);return y-.05
def digits(s,c,sz,m): return K_text(s,c,sz,m,ext=.03,bev=.008)
def collar(m,R=.215,r=.062,z=1.715): return ring((0,.03,z),R,r,m,.82,-6)
def zh():
    red=mat('red','#C81E2C',.32,.6);g=gold();n=mat('navy','#1F3C86',.4,.4);hm=mat('h','#17120F',.38,.35);h2=mat('h2','#2B211C',.38,.35)
    face('zh','#F3C396',hm,'#7A4A22','domino',red,'open',hm);hair('zh',hm,h2)
    torso(red);legs(red);boots(g,mat('sole','#8C5607',.5,.2),red);gl=mat('gl',GOLDC,.34,.6,metal=.2)
    skirt(.80,1.14,.285,.24,red,slit=.10,sidecut=.10,trim=.055,tm=g)
    arm(RA,red,gl,red);arm(ARM['hip'],red,gl,red)
    for s in(-1,1):
        for k in range(2): sdf(lambda p:sx(sx(el(p,(s*(.37+.05*k),0,1.60-.06*k),(.205,.21,.175)),-el(p,(s*(.36+.05*k),0,1.565-.06*k),(.185,.19,.155)),k=.01),(1.60-.06*k)-p[2],k=.02),(-.75,-.3,1.4),(.75,.3,1.85),g) if s==-1 and False else pad(s,k,g)
    sdf(lambda p:sx(sx(rc([p[0],(p[1]-.03)/.9+.03,p[2]],(0,.03,1.5),(0,.03,2),.212,.198),-rc([p[0],(p[1]-.03)/.9+.03,p[2]],(0,.03,1.5),(0,.03,2),.18,.172),k=.01),np.maximum(np.abs(p[2]-1.76)-.07,-1),k=.02),(-.3,-.3,1.65),(.3,.3,1.88),red);ring((0,.03,1.835),.20,.016,g,.9);ring((0,.03,1.69),.215,.018,g,.9)
    y=badge(g,white());K_text('10',(0,y,1.435),.15,red,ext=.01,bev=.002)
    for z in(1.275,): Y=torso_y(0,z);tube([(-.09,Y-.0,z),(0,Y-.02,z),(.09,Y,z)],.014,g);ball((0,Y-.025,z),.026,g)
    belt(n,g,blue());tube([(.13,-.27,1.11),(.17,-.33,1.0),(.19,-.35,.86),(.2,-.35,.76)],.045,n,taper=[.7,1,1.1,1.2])
    cape(lambda u:1.28-.10*abs(u),.86,[mat('cape',GOLDC,.45,.3,sheen=.3),red],wind=-.12)
    for k in range(10): ball_box((.98,-.30,2.06+k*.098),.046,mat('ten','#FFBE2E',.22,.9,emit=.12))
    disc((1.31,-.24,2.56),.225,.03,g);disc((1.31,-.27,2.56),.19,.02,white());K_text('10',(1.31,-.30,2.555),.235,red,ext=.012)
def pad(s,k,m): sdf(lambda p:sx(sx(el(p,(s*(.35+.055*k),0,1.60-.07*k),(.205,.21,.17)),-el(p,(s*(.34+.055*k),0,1.56-.07*k),(.185,.19,.15)),k=.01),(1.585-.07*k)-p[2],k=.02),(min(0,s*.75),-.3,1.4),(max(0,s*.75),.3,1.85),m)
def ball_box(c,h,m): sdf(lambda p:box(p,c,(h,h,h),.014),[v-h for v in c],[v+h for v in c],m,h=.008)
RAIN=['#EF5D76','#FFC933','#3E7DE0','#F7F7FB','#EE86AF','#36A766']
def ko():
    jade=mat('jade','#3FBE8C',.4,.4);n=mat('navy','#1F3C86',.35,.5);g=gold();hm=mat('h','#12131A',.35,.4);h2=mat('h2','#23273A',.35,.4);red=mat('red','#E02F3C',.4,.4)
    face('ko','#FAD3BD',hm,'#6B4326','band',n,'closed',hm);hair('ko',hm,h2)
    def hem(d,im):
        d.rectangle((0,0,1024,1024),fill='#3FBE8C')
        for i,c in enumerate(RAIN[:5]): d.rectangle((0,1024-(i+1)*74,1024,1024-i*74),fill=c)
    p=tex('ko','hem',(1024,1024),hem);jm=mat('hem','#ffffff',.4,.4,img=p)
    torso(jade);legs(n);boots(n,white(),None,high=False,laces=white());skirt(.60,1.14,.285,.30,jm,slit=.24,ripple=.012,uv=(-1,1,.60,1.14))
    rm=[mat('r%d'%i,c,.4,.4) for i,c in enumerate(RAIN)];seg=[((0,1,.135,.108),.42+.15*i,.57+.15*i,rm[i]) for i in range(3)]+[((1,2,.108,.092),.12+.17*i,.29+.17*i,rm[3+i]) for i in range(3)]
    arm(RA,jade,n,g,seg);arm(ARM['up'],jade,n,g,seg)
    for mm,r,o in((n,.052,0),(white(),.036,.03)):
        for s in(-1,1): tube([(s*.20,.10-o,1.77),(s*.19,-.09-o,1.74),(s*.10,-.235-o,1.64),(s*-.005,-.268-o,1.555)],r,mm)
    y=badge(n,white(),1.40,.125)
    for r in range(3):
        for c in range(4): ball((-.057+c*.038,y+.005,1.438-r*.038),.0155,mat('c%d'%r,['#E23B45','#F2B21C','#2F6FE0'][r],.25,.8))
    for dx,l in((.03,.42),(.10,.34)): tube([(.11,-.25,1.53),(.15+dx*.4,-.31,1.42),(.17+dx,-.32,1.3),(.16+dx,-.31,1.53-l)],.032,red,taper=[.7,1,1.1,1.25])
    for q in(-1,1): ball((.12+q*.06,-.285,1.535+q*.01),(.068,.028,.038),red,rot=(0,.3*q,0))
    belt(g,g,blue())
    sh=lambda x,z:np.maximum(z-.33+.10*np.abs(np.abs(x)-.0)*(np.abs(x)<9)-.0,np.sqrt((np.abs(x)+.34)**2+(z-.18)**2)-.66)
    plate(lambda x,z:np.maximum(sh(x,z)-.03,-9),(1.26,-.22,2.50),.52,.03,mat('rim','#8FF0C8',.25,.8,metal=.2,emit=.15));plate(sh,(1.26,-.25,2.50),.50,.03,mat('sh','#1B3F82',.25,.9))
    for r in range(3):
        for c in range(4): ball((1.26-.18+c*.12,-.29,2.70-r*.125),(.044,.028,.044),mat('d%d'%r,['#FF5A5F','#FFCB33','#5AB8FF'][r],.2,.9,emit=.1))
    K_text('3 × 4',(1.26,-.295,2.315),.15,white(),ext=.012)
def ar():
    w=mat('w','#F4F5FA',.5,.25);e=mat('em','#0B8F70',.38,.5);g=gold();hm=mat('h','#1B120D',.5,.15);h2=mat('h2','#3A261A',.5,.15)
    face('ar','#C98650',hm,'#6A4020','wing',e,'closed',hm);hair('ar',hm,h2)
    def hem(d,im):
        d.rectangle((0,0,2048,1024),fill='#F4F5FA');d.rectangle((0,800,2048,1024),fill='#0B8F70');d.rectangle((0,776,2048,804),fill='#F5AE1E')
        for i in range(26):
            cx,cy=40+i*79,912;P=[(cx+(38 if k%2==0 else 24)*math.sin(k*pi/8)*.75,cy+(64 if k%2==0 else 40)*math.cos(k*pi/8)) for k in range(16)];d.polygon(P,fill='#FFE08A')
    hm_=mat('hem','#ffffff',.5,.25,img=tex('ar','hem',(2048,1024),hem))
    torso(w);legs(e);boots(e,mat('sole','#05473A',.5,.2),g);skirt(.56,1.14,.285,.17,hm_,slit=.09,uv=(-.5,.5,.56,1.14))
    arm(RA,w,e,g);arm(ARM['down'],w,e,g)
    for z in np.linspace(1.22,1.62,5): ball((0,torso_y(0,z)-.004,z),(.024,.012,.024),e)
    sdf(shell(torsof,-.01,.012,lambda p:np.maximum(np.abs(p[0])-.036,np.maximum(p[2]-1.7,p[1]))),(-.1,-.4,1.15),(.1,0,1.75),g,h=.008)
    y=torso_y(0,1.43);plate(lambda x,z:star2(8,.155,.112,x,z),(0,y-.02,1.43),.17,.024,g,h=.007);plate(lambda x,z:star2(8,.132,.095,x,z),(0,y-.04,1.43),.15,.018,e,h=.007);plate(lambda x,z:star2(8,.085,.05,x,z),(0,y-.058,1.43),.1,.014,mat('pale','#FFE08A',.3,.7),h=.006)
    for s in(-1,1): sdf(lambda p:sx(np.abs(np.sqrt((p[0])**2+((p[1]-.04)/.9)**2)-(.205+(p[2]-1.66)*.42))-.022,np.maximum((1.64-p[2]),p[2]-(1.90-.0*p[0]-np.clip(.24-np.abs(p[0]),0,1)*1.15*(p[1]<.04))),k=.02) if s>0 else 1+0*p[0],(-.36,-.33,1.6),(.36,.4,1.95),e) if s>0 else None
    belt(g,g,blue());c=cape(lambda u:1.30-.12*abs(u),.90,[mat('cape','#0B8F70',.5,.3,sheen=.3),g],wind=.10)
    prop=(1.30,-.24,2.48);pale=M['pale']
    plate(lambda x,z:star2(8,.42,.31,x,z),prop,.45,.035,g);plate(lambda x,z:star2(8,.375,.275,x,z),(prop[0],-.27,prop[2]),.4,.03,e)
    q=lambda a:(lambda x,z:np.abs(np.maximum(np.abs(x*math.cos(a)+z*math.sin(a)),np.abs(-x*math.sin(a)+z*math.cos(a)))-.205)-.014)
    mi=mat('mint','#8CF2D2',.25,.7,emit=.2);plate(q(0),(prop[0],-.30,prop[2]),.33,.014,mi,h=.007);plate(q(pi/4),(prop[0],-.30,prop[2]),.33,.014,mi,h=.007);plate(lambda x,z:star2(8,.15,.09,x,z),(prop[0],-.315,prop[2]),.17,.02,pale,h=.007)
def fr():
    n=mat('navy','#1F3C86',.4,.4);r=mat('red','#E02F3C',.36,.5);g=gold();hm=mat('h','#7A3C14',.4,.35);h2=mat('h2','#9C5522',.4,.35);sky=mat('sky','#4C93EA',.42,.4)
    face('fr','#FBCDB2',hm,'#4A97E8','domino',n,'open',hm);hair('fr',hm,h2)
    def st(d,im):
        d.rectangle((0,0,1024,1024),fill='#F6F7FB')
        for i in range(12): d.rectangle((0,30+i*86,1024,64+i*86),fill='#1F3C86')
    torso(mat('stripe','#ffffff',.5,.25,img=tex('fr','st',(1024,1024),st)),uv=(-.6,.6,.8,1.8));legs(n);boots(r,white(),None,high=False,laces=white())
    for s in(-1,1): sdf(lambda p:sx(rc(p,(s*.150,0,1.06),(s*.225,-.02,.70),.178,.19),np.maximum(.72-p[2],p[2]-1.12),k=.02),(s*.2-.3,-.3,.65),(s*.2+.3,.3,1.2),sky);sdf(lambda p:sx(rc(p,(s*.150,0,1.06),(s*.225,-.02,.70),.186,.199),np.abs(p[2]-.735)-.018,k=.008),(s*.2-.3,-.3,.65),(s*.2+.3,.3,.8),white());sdf(lambda p:el(p,(s*.24,-.135,.56),(.088,.055,.10)),(s*.24-.1,-.2,.44),(s*.24+.1,-.05,.68),r)
    arm(RA,n,r,white());arm(ARM['fwd'],n,r,white());y=torso_y(0,1.42);disc((0,y-.012,1.42),.122,.022,g);half((0,y-.038,1.42),.102,.012)
    sdf(shell(torsof,-.02,.03,lambda p:p[2]-1.09,k=.02),(-.5,-.4,.8),(.5,.4,1.15),sky);collar(r,.21,.07,1.715)
    sc=mat('scarf','#E02F3C',.55,.2,sheen=.3)
    for j,(dz,l) in enumerate(((0,1),(-.10,.8))):
        V=[];F=[];N=60;Wd=14
        for i in range(N+1):
            t=i/N;x=-.12-1.02*l*t;z=1.70+dz+.10*math.sin(t*6+j)+.10*t;y0=.20+.10*math.sin(t*5+1+j)+.05*j
            for k in range(Wd+1): u=k/Wd-.5;V.append((x+.03*math.cos(k)*0,y0+.04*math.sin(u*7+t*5),z+u*(.13+.14*t)))
        for i in range(N):
            for k in range(Wd): a=i*(Wd+1)+k;F.append((a,a+1,a+Wd+2,a+Wd+1))
        me=bpy.data.meshes.new('s');me.from_pydata(V,[],F);o=finish(me,sc);o.modifiers.new('a','SOLIDIFY').thickness=.03;o.modifiers.new('b','SUBSURF').render_levels=1
    belt(r,g,blue())
    for x in(-.22,.22): sdf(lambda p:box(p,(x,-.235,1.13),(.052,.05,.075),.025),(x-.06,-.3,1.04),(x+.06,-.17,1.22),n)
    for s in(-1,1): # explorer goggles
        sdf(lambda p:sx(np.abs((np.sqrt(((p[0]-s*EY[0])/.172)**2+((p[2]-EY[1])/.20)**2)-1)*.18)-.020,np.maximum(headf(p)-.068,-.02-headf(p)),k=.018),(s*EY[0]-.22,-.68,2.08),(s*EY[0]+.22,-.2,2.6),g,h=.009)
    c=(1.27,-.24,2.48);disc(c,.37,.04,g);half((c[0],-.285,c[2]),.325,.03)
    for s in(-1,1): x=c[0]+s*.155;K_text('1',(x,-.325,2.595),.19,white(),ext=.012);K_text('2',(x,-.325,2.365),.19,white(),ext=.012);tube([(x-.075,-.325,2.48),(x+.075,-.325,2.48)],.013,white())
def half(c,R,t):
    for s,m in((-1,mat('fb','#2F6FE0',.25,.9)),(1,mat('fr','#E5343F',.25,.9))): sdf(lambda p:sx(np.maximum(np.sqrt((p[0]-c[0])**2+(p[2]-c[2])**2)-R,.028*R/.3-s*(p[0]-c[0])),np.abs(p[1]-c[1])-t,k=.01),(c[0]-R,c[1]-t,c[2]-R),(c[0]+R,c[1]+t,c[2]+R),m,h=.008)
    disc((c[0],c[1]+t*.6,c[2]),R*1.005,t*.6,white())
def es():
    n=mat('navy','#203E90',.3,.6);mr=mat('mar','#A81E38',.28,.7);g=gold();hm=mat('h','#2A1A12',.4,.3);h2=mat('h2','#4A3020',.4,.3)
    face('es','#EDB583',hm,'#7A4A22','wing',mr,'open',hm);hair('es',hm,h2)
    torso(n);legs(n);arm(RA,n,mr,g);arm(ARM['down'],n,mr,g)
    boots(mr,mat('sole','#560C1C',.5,.2),g)
    for s in(-1,1):
        for k in range(2): ring((s*.285,-.08,.028+.0*k),.17-.02*k,.022,g,1.35)
        sdf(lambda p:sx(el(p,(s*.235,-.12,.62),(.10,.085,.125)),-(p[1]+.06)*-1,k=.02),(s*.235-.12,-.25,.48),(s*.235+.12,0,.77),g)
        sdf(lambda p:sx(sx(el(p,(s*.38,0,1.60),(.215,.225,.20)),-el(p,(s*.37,0,1.55),(.19,.20,.175)),k=.01),1.55-p[2]+.12*(np.abs(p[0])-.38),k=.03),(min(0,s*.7),-.3,1.4),(max(0,s*.7),.3,1.85),mr);tube([(s*(.38+.215*math.sin(a)*1.0),-.225*math.cos(a),1.565+.10*math.sin(a)*0-.035*math.sin(a)) for a in np.linspace(-.5,2.6,14)],.018,g)
        tube([(s*.265,-.10,1.0),(s*.30,-.10,.85),(s*.32,-.09,.70)],.012,g)
    collar(mr,.22,.066,1.715);ball((0,-.225,1.68),.04,g)
    y=torso_y(0,1.41);sf=lambda x,z:np.maximum(np.maximum(z-.12,np.abs(x)-.135),np.abs(x)*.75-(z+.17)*.62)
    plate(lambda x,z:sf(x,z)-.018,(0,y-.012,1.42),.2,.022,g,h=.007);plate(sf,(0,y-.032,1.42),.18,.018,mr,h=.007);tube([(-.095+i*.19/48,y-.06,1.375+.095*abs(math.sin(i/48*3*pi))) for i in range(49)],.0125,white())
    belt(g,g,blue());cape(lambda u:.86+.42*abs(math.sin(u*pi*1.0))**.8+.12*abs(u),.98,[mat('cape','#A81E38',.45,.35,sheen=.3),g],wind=-.05)
    x0,dx,zb,yy=.86,.165,2.24,-.26;wh=white();sdf(lambda p:box(p,(x0+2.5*dx,-.20,zb+.10),(.52,.03,.34),.03),(x0+2.5*dx-.52,-.23,zb-.24),(x0+2.5*dx+.52,-.17,zb+.44),mat('board','#203E90',.3,.7));sdf(lambda p:box(p,(x0+2.5*dx,-.17,zb+.10),(.55,.03,.37),.03),(x0+2.5*dx-.55,-.2,zb-.27),(x0+2.5*dx+.55,-.14,zb+.47),g);tube([(x0-.05,yy,zb),(x0+5*dx+.05,yy,zb)],.022,wh)
    for k in range(6): tube([(x0+k*dx,yy,zb-.05),(x0+k*dx,yy,zb+.05)],.017,wh);K_text(str(k),(x0+k*dx,yy-.02,zb-.135),.13,wh,ext=.012)
    for k in range(5): h=.17+.035*k;tube([(x0+(k+t)*dx,yy-.01,zb+.03+h*math.sin(pi*t)) for t in np.linspace(0,1,13)],.022,mat('o%d'%(k%2),['#FFBE2E','#FF7A45'][k%2],.22,.9,emit=.15))
    plate(lambda x,z:star2(5,.11,.05,x,z),(x0+5*dx,yy,zb+.55),.13,.03,mat('st','#FFC933',.2,.9,emit=.25),h=.006)
def ht():
    b=mat('blue','#3478DB',.42,.4);r=mat('red','#E02F3C',.36,.5);w=white();g=gold();hm=mat('h','#17100D',.42,.3);h2=mat('h2','#2C1E18',.42,.3);gr=mat('green','#2FA850',.4,.4);dg=mat('dgreen','#1B7A35',.4,.4)
    face('ht','#8A4F30',hm,'#5A3218','leaf',r,'closed',hm);hair('ht',hm,h2)
    def gi(d,im):
        for i in range(32):
            for j in range(32): d.rectangle((i*32,j*32,i*32+32,j*32+32),fill=['#F6F9FF','#7FB0F2','#2F72D8'][(i%2)+(j%2)])
    p=tex('ht','gi',(1024,1024),gi);gm=mat('ging','#ffffff',.5,.2,img=p);torso(gm,uv=(-.65,.65,.7,2.0));legs(r)
    R=__import__('random').Random(5)
    for s in(-1,1):
        for i in range(5):
            for z in(.80,.70,.60): a=-1.3+i*.65+(.3 if z==.70 else 0);X,rr=s*(.195+(.80-z)*.18),.143-(.80-z)*.06;ball((X+rr*math.sin(a),-.02-rr*math.cos(a),z),.018,w)
    boots(r,mat('sole','#7F121B',.5,.2),g);skirt(.72,1.14,.285,.42,gm,ripple=.028,uv=(-.65,.65,.7,2.0),trim=.05,tm=r)
    arm(RA,w,w,r);arm(ARM['up'],w,w,r)
    for s in(-1,1):
        for k in range(4): a=-1.1+k*.74;ball((s*(.40+.035*math.cos(a)),.145*math.sin(a)-.03,1.665-.02*abs(a)),(.115,.075,.052),r,rot=(0,s*.75,s*a))
    collar(r,.205,.05,1.72)
    for q in(-1,1): ball((q*.095,-.235,1.645),(.10,.045,.066),r,rot=(0,-q*.3,0));lock([(0,-.245,1.64),(q*.05,-.27,1.58),(q*.085,-.275,1.50)],.03,r,[.7,1,1.2])
    ball((0,-.265,1.645),.042,mat('red2','#FF6A70',.3,.6))
    y=badge(g,w,1.38,.112);tube([(0,y,1.315),(0,y-.005,1.385)],.011,dg)
    for q in(-1,1): ball((q*.037,y-.002,1.405),(.045,.014,.026),gr,rot=(0,-q*.6,0))
    belt(g,g,blue())
    for s,sz,za in((-1,1,8),(1,1,8),(-1,.85,-38),(1,.85,-38)): leaf((s*.12,.24,1.42),s,za,1.05*sz,gr,dg)
    st=[(1.02,-.27,1.98),(1.12,-.27,2.14),(1.27,-.27,2.40),(1.19,-.27,2.64),(1.23,-.27,2.92)];tube(st,.026,gr)
    for x,z,a in((1.17,2.18,1),(1.24,2.33,-1),(1.23,2.56,1),(1.20,2.68,-1)): e=(x+a*.17,z+.07);ball((x+a*.10,-.27,z+.045),(.105,.018,.05),gr,rot=(0,-a*.4,0))
    for k,(x,z) in enumerate(((1.02,2.36),(1.44,2.24),(1.00,2.70),(1.44,2.66),(1.23,2.99))):
        c=['#FF6F96','#FFA62B'][k%2]
        for a in range(6): t=a*pi/3;ball((x+.082*math.cos(t),-.29,z+.082*math.sin(t)),(.052,.024,.052),mat('pet%d'%(k%2),c,.35,.6))
        disc((x,-.315,z),.068,.018,mat('cen','#FFF3C4',.35,.5));K_text(str(k+1),(x,-.337,z),.105,mat('nn','#8A1C3A',.3,.5),ext=.008)
def leaf(o,s,deg,L,m,dm):
    a=math.radians(deg);nu,nv=50,20;V=[];F=[];d=(s*math.cos(a),math.sin(a));q=(-d[1],d[0])
    for i in range(nu+1):
        t=i/nu;w=.30*L*math.sin(pi*t**.8)**.8*(1-.25*t)
        for k in range(nv+1): u=-1+2*k/nv;V.append((o[0]+d[0]*t*L+q[0]*u*w,o[1]+.16*t+.10*abs(u)*w/.3+.015*math.sin(t*28+abs(u)*5)-.18*t*t,o[2]+d[1]*t*L+q[1]*u*w))
    for i in range(nu):
        for k in range(nv): b=i*(nv+1)+k;F.append((b,b+1,b+nv+2,b+nv+1))
    me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);ob=finish(me,m);ob.modifiers.new('a','SOLIDIFY').thickness=.025;ob.modifiers.new('b','SUBSURF').render_levels=1
    tube([V[i*(nv+1)+nv//2] and (V[i*(nv+1)+nv//2][0],V[i*(nv+1)+nv//2][1]-.018,V[i*(nv+1)+nv//2][2]) for i in range(0,nu-1,4)],.014,dm)
HERO=dict(zh=zh,ko=ko,ar=ar,fr=fr,es=es,ht=ht)
