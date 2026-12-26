"""Models and renders the six language heroes in Blender (pip install bpy==4.5.18 scikit-image pillow, Python 3.11).
Needs nunito.ttf beside it (src/fonts/nunito-latin-800-normal.woff2 converted with fontTools).
Final quality: H3=.010 Q=1 SPP=56 python h3.py zh ko ar fr es ht"""
import bpy,sys,math,random,os
import numpy as np
from skimage.measure import marching_cubes
from PIL import Image,ImageDraw
from mathutils import Vector
S=os.path.dirname(os.path.abspath(__file__)); H=float(os.environ.get('H3','0.014'))
sin,cos,pi=np.sin,np.cos,math.pi
# ---------- signed distance shapes ----------
def el(p,c,r):
    x,y,z=[(p[i]-c[i]) for i in range(3)];k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)+1e-9;k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9;return k0*(k0-1)/k1
def rc(p,a,b,ra,rb):
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=(d@d);t=np.clip(sum((p[i]-a[i])*d[i] for i in range(3))/L,0,1);return np.sqrt(sum((p[i]-a[i]-d[i]*t)**2 for i in range(3)))-(ra+(rb-ra)*t)
def box(p,c,h,r=.02):
    q=[np.abs(p[i]-c[i])-h[i]+r for i in range(3)];return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
def sm(*D,k=.05):
    a=D[0]
    for b in D[1:]: h=np.clip(.5+.5*(b-a)/k,0,1);a=b+(a-b)*h-k*h*(1-h)
    return a
def sx(a,b,k=.015): return -sm(-a,-b,k=k)
def rot(p,c,ax,deg):
    a=math.radians(deg);q=[p[i]-c[i] for i in range(3)];i,j={'x':(1,2),'y':(0,2),'z':(0,1)}[ax];u,v=q[i]*math.cos(a)+q[j]*math.sin(a),-q[i]*math.sin(a)+q[j]*math.cos(a);q[i],q[j]=u,v;return [q[k]+c[k] for k in range(3)]
# ---------- materials ----------
M={}
def hexc(h): h=h.lstrip('#');return tuple((lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(name,col='#ffffff',rough=.35,coat=.5,sss=0,metal=0,img=None,emit=0,vcol=False,sheen=0,bump=0):
    if name in M: return M[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=hexc(col);b.inputs['Roughness'].default_value=rough;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.18;b.inputs['Metallic'].default_value=metal
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.09,.035,.02);b.inputs['Subsurface Scale'].default_value=.5
    if sheen:b.inputs['Sheen Weight'].default_value=sheen
    if emit:b.inputs['Emission Color'].default_value=hexc(col);b.inputs['Emission Strength'].default_value=emit
    if img:
        t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);t.extension='EXTEND';n.links.new(t.outputs[0],b.inputs['Base Color'])
    if vcol:
        a=n.nodes.new('ShaderNodeVertexColor');a.layer_name='c';n.links.new(a.outputs[0],b.inputs['Base Color'])
    if bump:
        t=n.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=60;u=n.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.01;n.links.new(t.outputs[0],u.inputs['Height']);n.links.new(u.outputs[0],b.inputs['Normal'])
    M[name]=m;return m
def finish(me,m,name='o'):
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    for x in (m if isinstance(m,list) else [m]): me.materials.append(x)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
def sdf(fn,lo,hi,m,h=None,uv=None,vc=None):
    h=h or H;ax=[np.arange(lo[i]-2*h,hi[i]+3*h,h,dtype=np.float32) for i in range(3)];P=np.meshgrid(*ax,indexing='ij');D=fn(P)
    if D.min()>=0: raise SystemExit('empty shape')
    v,f,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+np.array([a[0] for a in ax]);me=bpy.data.meshes.new('m');me.from_pydata(v.tolist(),[],f.tolist())
    if uv:
        L=me.uv_layers.new();idx=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',idx);U=np.stack([(v[:,0]-uv[0])/(uv[1]-uv[0]),(v[:,2]-uv[2])/(uv[3]-uv[2])],1);L.data.foreach_set('uv',U[idx].ravel())
    if vc: C=me.color_attributes.new('c','FLOAT_COLOR','POINT');C.data.foreach_set('color',vc(v).astype(np.float32).ravel())
    o=finish(me,m);k=o.modifiers.new('s','SMOOTH');k.iterations=0 if uv else 4;k.factor=.5;return o
def tube(pts,r,m,taper=None,flat=1,res=6,tilt=None):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;cu.use_fill_caps=True;s=cu.splines.new('NURBS');s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1);s.points[i].radius=taper[i] if taper else 1
    s.use_endpoint_u=True;s.order_u=min(4,len(pts));s.resolution_u=10;cu.materials.append(m);o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);return o
def ball(c,r,m,rot=None):
    k='ball-'+m.name
    if k not in bpy.data.meshes:
        n,q=20,36;V=[(math.sin(pi*i/n)*math.cos(2*pi*j/q),math.sin(pi*i/n)*math.sin(2*pi*j/q),math.cos(pi*i/n)) for i in range(n+1) for j in range(q)]
        me=bpy.data.meshes.new(k);me.from_pydata(V,[],[(i*q+j,(i+1)*q+j,(i+1)*q+(j+1)%q,i*q+(j+1)%q) for i in range(n) for j in range(q)]);me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('b',bpy.data.meshes[k]);bpy.context.collection.objects.link(o);o.location=c;o.scale=r if isinstance(r,(tuple,list)) else (r,)*3
    if rot:o.rotation_euler=rot
    return o
def text(s,c,size,m,ext=.012,rotx=90,rotz=0,bev=None):
    bev=size*.018 if bev is None else bev
    cu=bpy.data.curves.new('x','FONT');cu.body=s;cu.font=FONT;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=ext;cu.bevel_depth=bev;cu.bevel_resolution=2;o=bpy.data.objects.new('x',cu);bpy.context.collection.objects.link(o);o.location=c;o.rotation_euler=(math.radians(rotx),0,math.radians(rotz));cu.materials.append(m);return o
def star2(n,R,r,x,z,rnd=0):
    """2D star distance (approximate)"""
    a=np.arctan2(x,z)+rnd;q=np.sqrt(x*x+z*z);s=pi/n;t=np.abs((a%(2*s))-s);t=s-t # 0 at a point
    px,py=q*np.cos(t),q*np.sin(t);ax,ay=R,0;bx,by=r*math.cos(s),r*math.sin(s);dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy);return ((px-ax)*dy-(py-ay)*dx)/L
# ---------- body ----------
def headf(p):
    d=el(p,(0,0,2.38),(.585,.53,.56));d=sm(d,el(p,(0,-.05,2.12),(.43,.41,.32)),k=.16)
    for s in(-1,1): d=sm(d,el(p,(s*.27,-.27,2.13),(.19,.18,.17)),k=.14)
    return d
def skinf(mouth):
    def f(p):
        d=headf(p);d=sm(d,el(p,(0,-.545,2.175),(.062,.055,.05)),k=.04)
        for s in(-1,1):
            e=el(p,(s*.61,.03,2.27),(.105,.07,.16));e=sx(e,-el(p,(s*.635,-.045,2.27),(.06,.05,.1)),k=.02);d=sm(d,e,k=.03)
        if mouth: d=sx(d,-np.maximum(mshape(p),-(headf(p)+.075)),k=.012)
        return sm(d,rc(p,(0,.03,1.98),(0,.03,1.6),.15,.17),k=.05)
    return f
def mshape(p): # open smile
    x,z=p[0],p[2];return np.maximum(np.maximum((z-(2.035+1.6*x*x))*.9,((1.90+5.2*x*x)-z)*.6),np.where(p[1]>0,1,-1))
def shell(base,lo,hi,shape,k=.012): return lambda p:sx(sx(base(p)-hi,lo-base(p),k),shape(p),k)
def torsof(p):
    q=[p[0],p[1]/.8,p[2]];d=sm(rc(q,(0,0,1.10),(0,0,1.47),.262,.30),rc(q,(-.24,0,1.57),(.24,0,1.57),.145,.145),k=.12);return d*.88
MASK={'domino':(lambda t:2.545+.035*sin(pi*t),lambda t:2.12+.09*t**3),'wing':(lambda t:2.53+.2*t**2.6,lambda t:2.12+.2*t**2.2),'band':(lambda t:2.55+0*t,lambda t:2.14+0*t),'leaf':(lambda t:2.50+.12*sin(pi*np.minimum(t*1.12,1))+.04*t,lambda t:2.20-.09*sin(pi*np.minimum(t*1.12,1))+.12*t**2)}
EY=(.218,2.335)
def maskshape(kind):
    top,bot=MASK[kind]
    def f(p):
        x,z=np.abs(p[0]),p[2];t=np.clip(x/.6,0,1.1);c=np.exp(-(x/.085)**2);d=np.maximum(z-(top(t)-.075*c),(bot(t)+.115*c)-z)*.85
        e=(np.sqrt(((x-EY[0])/.172)**2+((z-EY[1])/.20)**2)-1)*.17
        return np.maximum(sx(d,-e,k=.02),p[1]-.12)
    return f
def fist(p,c,ax,s=1):
    """closed hand at c; ax = outward (forearm) direction"""
    a=Vector(ax).normalized();f=Vector((0,-1,0));f=(f-a*f.dot(a)).normalized();u=a.cross(f)
    def w(i,j,k):v=Vector(c)+(a*i+f*j+u*k)*s;return tuple(v)
    d=rc(p,w(-.05,.0,-.03),w(-.05,.0,.03),.105*s,.105*s)
    for k in(-.078,-.027,.024,.072): d=sm(d,rc(p,w(.055,.045,k),w(-.015,.10,k),.043*s,.04*s),k=.014)
    return sm(d,rc(p,w(-.07,.05,-.085),w(.015,.135,-.03),.043*s,.036*s),k=.014)
RA=[(.33,0,1.60),(.70,-.06,1.37),(.90,-.20,1.70)]
ARM={'hip':[(-.33,0,1.60),(-.74,.03,1.36),(-.46,-.24,1.12)],'down':[(-.33,0,1.60),(-.60,.0,1.34),(-.72,-.13,1.05)],'up':[(-.33,0,1.60),(-.70,-.06,1.37),(-.90,-.20,1.70)],'fwd':[(-.33,0,1.60),(-.66,-.17,1.44),(-.70,-.58,1.56)]}
def arm(P,m,glove,cuff,bands=None):
    a,b,c=P;lo=[min(q[i] for q in P)-.2 for i in range(3)];hi=[max(q[i] for q in P)+.2 for i in range(3)];f=lambda p:sm(rc(p,a,b,.135,.108),rc(p,b,c,.108,.092),k=.05)
    sdf(f,lo,hi,m)
    d=(Vector(c)-Vector(b)).normalized();g=Vector(c)+d*.17;G=lambda p:fist(p,tuple(g),tuple(d),1.18);sdf(G,[g[i]-.26 for i in range(3)],[g[i]+.26 for i in range(3)],glove,h=H*.8)
    e=Vector(c)-d*.04;h=Vector(c)+d*.07;pl=lambda p,o,s:s*sum((p[i]-o[i])*d[i] for i in range(3))
    sdf(lambda p:sx(rc(p,tuple(e-d*.1),tuple(h+d*.1),.118,.138),np.maximum(pl(p,h,1),pl(p,e,-1)),k=.03),[g[i]-.36 for i in range(3)],[g[i]+.36 for i in range(3)],cuff)
    if bands:
        for (A,B,r0,r1),t0,t1,mm in bands:
            A,B=[Vector(P[k]) for k in(A,B)];q=A+(B-A)*t0;w=A+(B-A)*t1;u=(B-A).normalized();ra=r0+(r1-r0)*(t0+t1)/2+.008
            sdf(lambda p:sx(rc(p,tuple(A),tuple(B),r0+.008,r1+.008),np.maximum(sum((p[i]-w[i])*u[i] for i in range(3)),-sum((p[i]-q[i])*u[i] for i in range(3))),k=.006),[min(q[i],w[i])-.2 for i in range(3)],[max(q[i],w[i])+.2 for i in range(3)],mm,h=H*.8)
    return g
def legs(m,**k):
    f=lambda p:sm(sm(rc(p,(-.155,0,1.02),(-.225,-.03,.64),.158,.125),rc(p,(-.225,-.03,.64),(-.27,.02,.22),.125,.1),k=.04),sm(rc(p,(.155,0,1.02),(.225,-.03,.64),.158,.125),rc(p,(.225,-.03,.64),(.27,.02,.22),.125,.1),k=.04),k=.02)
    sdf(f,(-.5,-.3,.1),(.5,.3,1.2),m,**k)
def boots(m,sole,trim,high=True,laces=None):
    for s in(-1,1):
        X=.275*s;f=lambda p:np.maximum(sm(rc(p,(X,.02,.50 if high else .30),(X,.02,.14),.158 if high else .14,.135),el(p,(X+.03*s,-.13,.10),(.165,.27,.135)),k=.09),-(p[2]-.035));g=lambda p:sx(f(p)-.018,p[2]-.095,k=.02)
        sdf(lambda p:sx(f(p),p[2]-(.50 if high else .34),k=.02),(X-.25,-.45,0),(X+.25,.25,.7),m);sdf(g,(X-.25,-.47,0),(X+.25,.27,.15),sole)
        if trim: sdf(lambda p:sx(rc(p,(X,.02,.7),(X,.02,.2),.19,.165),np.abs(p[2]-(.49 if high else .33))-.045,k=.03),(X-.25,-.25,.2),(X+.25,.3,.65),trim)
        if laces:
            for k in range(3): z=.29-k*.045;y=-.10-k*.05;tube([(X-.07,y-.0,z-.005),(X,y-.045,z+.01),(X+.07,y,z-.005)],.013,laces)
def cape(L,W,cols,wind=0,trim=.05,y0=.17,top=.30):
    nu,nv=140,90;V=[];F=[];mi=[]
    for j in range(nv+1):
        v=j/nv
        for i in range(nu+1):
            u=-1+2*i/nu;l=L(u);w=top+(W-top)*v**.85;fold=.085*v**.7*math.sin(u*10.5+.6)+.03*v*math.sin(u*23+1)
            V.append((u*w+wind*v*v,y0+.10*abs(u)**2*(-1.1)*(1-v)+.42*v**1.3+fold,1.70-l*v+.03*v*math.sin(u*10.5)))
    for j in range(nv):
        for i in range(nu):
            a=j*(nu+1)+i;F.append((a,a+1,a+nu+2,a+nu+1));u=-1+2*(i+.5)/nu;v=(j+.5)/nv;mi.append(1 if (1-v)*L(u)<trim or (1-abs(u))*W<trim*.8 else 0)
    me=bpy.data.meshes.new('cape');me.from_pydata(V,[],F);o=finish(me,cols,'cape');me.polygons.foreach_set('material_index',mi);q=o.modifiers.new('so','SOLIDIFY');q.thickness=.022;q=o.modifiers.new('su','SUBSURF');q.render_levels=1;return o
def skirt(z0,z1,r1,slope,m,slit=0,sidecut=0,ripple=0,uv=None,h=None,front=0,trim=None,tm=None):
    def f(p,o=0):
        a=np.arctan2(p[0],-p[1]);R=r1+(z1-p[2])*slope+ripple*sin(a*9)*np.clip((z1-p[2])/(z1-z0),0,1);q=np.sqrt(p[0]**2+(p[1]/.84)**2);d=(q-R-o)*.85;d=sx(d,np.maximum(p[2]-z1,z0-p[2]),k=.03);d=np.maximum(d,-((q-R+.035)*.85))
        if slit:d=sx(d,-np.maximum(np.abs(p[0])-slit*(z1-p[2]),p[1]),k=.02)
        if sidecut:d=sx(d,-(np.abs(p[1]+.02)-sidecut*(z1-p[2])),k=.02)
        return d
    R=r1+(z1-z0)*slope+.06;sdf(f,(-R,-R,z0),(R,R,z1),m,uv=uv,h=h)
    if tm: sdf(lambda p:sx(f(p,.012),p[2]-(z0+trim),k=.015),(-R,-R,z0),(R,R,z0+trim+.05),tm)
# ---------- hair ----------
def onhead(az,el_,r=1.0):
    """point on the scalp: az 0 = front, positive to viewer's right; el_ in degrees above the ears' level"""
    a,e=math.radians(az),math.radians(el_);return Vector((.60*r*math.sin(a)*math.cos(e),-.55*r*math.cos(a)*math.cos(e)+.01,2.40+.585*r*math.sin(e)))
def cap(m,front=33,side=2,back=-28,off=.03,k=0):
    def f(p):
        x,y,z=p[0],p[1],p[2]-2.40;az=np.degrees(np.arctan2(x,-y));e=np.degrees(np.arctan2(z/.585,np.sqrt((x/.6)**2+(y/.55)**2)));a=np.abs(az);L=np.interp(a,[0,40,68,88,110,180],[front,front-2,front-10,side,back+12,back]);d=el(p,(0,.015,2.405),(.605+off,.56+off,.58+off));return sx(d,np.radians(L-e)*.55,k=.05)
    return sdf(f,(-.75,-.7,1.95),(.75,.7,3.1),m)
def lock(pts,r,m,tp=None): n=len(pts);return tube(pts,r,m,taper=tp or [.55]+[1]*(n-2)+[.02],res=5)
def hair(n,m,m2):
    R=random.Random(7)
    if n in('zh','ko','fr','es'):
        cap(m,front={'zh':44,'ko':46,'fr':46,'es':46}[n])
        # rows of chunky locks from the crown down over the forehead, sides and back
        crown=(12 if n!='fr' else 40,82)
        for ring,(cnt,e0,e1) in enumerate(((30,20,58),(24,40,74),(15,58,86))):
            for i in range(cnt):
                az=-180+360*(i+.5*(ring%2))/cnt+R.uniform(-4,4);a=abs(az)
                low=np.interp(a,[0,45,62,80,100,180],[31,28,12,0,-18,-32]) if ring==0 else e0
                if ring==0 and n=='zh' and a<62: low=33
                if ring==0 and n=='ko' and a<62: low=24+R.uniform(0,9)
                sw={'zh':3,'ko':14 if az<20 else -8,'fr':26,'es':-20}[n];lift={'zh':.05,'ko':.075,'fr':.09,'es':.085}[n]+ring*.022
                if n in('fr','es') and ring==0 and a<62: low=36+R.uniform(-3,3)
                P=[onhead(az-sw*.9,min(86,e1+6),1.02),onhead(az-sw*.3,(e1*.75+low*.25),1.05+lift*.7),onhead(az+sw*.3,(e1*.4+low*.6),1.06+lift),onhead(az+sw*.8,low+5,1.05+lift*.8),onhead(az+sw*1.15,low-3,1.03+lift*(.4 if n!='es' else 1.1))]
                lock(P,{'zh':.105,'ko':.10,'fr':.115,'es':.11}[n]*(1 if ring<2 else 1.05)*R.uniform(.9,1.08),m if (i+ring)%4 else m2)
        if n in('fr','es','ko'): # a lively tuft on top
            for k in range(7): az=-60+k*22;s=(1 if n!='es' else -1);b=onhead(az,74,1.03);lock([b,b+Vector((.03*s,-.03,.11)),b+Vector((.12*s,-.06,.17+.02*(k%3))),b+Vector((.24*s,-.06,.14+.03*(k%2)))],.075,m if k%2 else m2)
    if n=='ar': # short curls, like the child on the cover
        cap(m,front=38,off=.02);g=pi*(3-5**.5)
        for i in range(330):
            z=1-2*(i+.5)/330;e=math.degrees(math.asin(z));az=(math.degrees(i*g)+180)%360-180;a=abs(az);lim=np.interp(a,[0,40,66,86,110,180],[37,35,24,6,-14,-26])
            if e<lim: continue
            c=onhead(az,e,1.07+R.uniform(-.01,.05));r=R.uniform(.058,.08);q=c-Vector((0,0,2.4));t=q.cross(Vector((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,1)))).normalized();u=q.cross(t).normalized();o=q.normalized();mm=m if R.random()<.75 else m2
            tube([c+(t*math.cos(w*.9)+u*math.sin(w*.9))*r*(1-.075*w)+o*(.012*w) for w in range(9)],.027,mm,taper=[.6]+[1]*7+[.5],res=4)
    if n=='ht': # neat cornrows into beaded braids with red bows
        cap(m,front=43,side=8,back=-26,off=.0)
        rows=[-150,-120,-94,-70,-47,-26,-8.5,8.5,26,47,70,94,120,150]
        for az in rows:
            s=1 if az>0 else -1;fr=np.interp(abs(az),[0,40,68,88,110,180],[42,40,30,12,0,-20])
            for k in range(20):
                t=k/19;e=fr+(88-fr)*t;c=onhead(az+(4 if k%2 else -4)*math.cos(math.radians(e))**0*.0,e,1.045);d=onhead(az,e+3,1.045)-c;w=.052*(1-.45*t);side=d.cross(c-Vector((0,0,2.4))).normalized()
                for q in(-1,1): ball(c+side*q*w*.42,(w*.62,w*.62,w*.75),m if k%2 else m2)
        cs=['#F6B82B','#FFFFFF','#3E7DE0','#E23B45'];N=0
        for s in(-1,1):
            for j,(az,e,dx,dy,ln) in enumerate(((74,14,.03,-.10,.62),(88,12,.10,-.02,.66),(103,8,.15,.07,.62),(120,2,.17,.14,.52))):
                a=onhead(s*az,e,1.10);b=a+Vector((s*dx,dy*.6,-ln));K=17
                for k in range(K):
                    t=k/(K-1);c=a+(b-a)*t+Vector((s*.09*math.sin(pi*t),-.04*math.sin(pi*t),0));w=.048*(1-.18*t)
                    for q in(-1,1): ball(c+Vector((q*w*.5,0,(.008 if q>0 else -.008))),(w*.75,w*.85,w*.72),m if (k+(q>0))%2 else m2,rot=(0,q*.6,0))
                for k in range(2): ball(b+Vector((0,0,-.045-.075*k)),.047,mat('bead'+str((N+k)%4),cs[(N+k)%4],.2,1));
                N+=1
            c=onhead(s*30,50,1.19);r=mat('bow','#E23B45',.4,.5)
            for q in(-1,1): ball(c+Vector((q*.085,-.01,.012)),(.085,.04,.062),r,rot=(0,-q*.35,0));lock([c,c+Vector((q*.04,-.03,-.05)),c+Vector((q*.07,-.03,-.13))],.026,r,[.7,1,1.2])
            ball(c+Vector((0,-.03,0)),.036,r)
# ---------- shared face ----------
def face(n,skin,hairm,iris,mask,mcol,mouth,brow):
    base=np.array(hexc(skin));blush=np.array(hexc({'ht':'#A8442F','ar':'#D9684A'}.get(n,'#F0807A')))
    def vc(v):
        c=np.tile(base,(len(v),1));w=np.zeros(len(v))
        for s in(-1,1): w=np.maximum(w,np.exp(-(((v[:,0]-s*.335)/.115)**2+((v[:,2]-2.085)/.085)**2))*(v[:,1]<-.1))
        w=np.maximum(w,.35*np.exp(-((v[:,0]/.06)**2+((v[:,2]-2.17)/.05)**2))*(v[:,1]<-.4));w=(w*.62)[:,None];return c*(1-w)+blush*w
    sk=mat('skin',skin,.42,.15,.16,vcol=True);sdf(skinf(mouth=='open'),(-.76,-.66,1.5),(.76,.6,3.0),sk,h=H*.8,vc=vc)
    if mouth=='open':
        sdf(shell(headf,-.12,-.06,lambda p:mshape(p)-.03),(-.25,-.65,1.8),(.25,-.2,2.15),mat('mouth','#6B1420',.5,.2),h=.009)
        sdf(shell(headf,-.05,-.018,lambda p:np.maximum(mshape(p)-.012,(1.985+1.5*p[0]**2)-p[2]),k=.006),(-.25,-.65,1.9),(.25,-.2,2.15),mat('teeth','#FFFFFF',.2,.8),h=.007)
        sdf(shell(headf,-.07,-.035,lambda p:el(p,(0,-.45,1.915),(.075,.2,.045)),k=.01),(-.2,-.65,1.8),(.2,-.2,2.0),mat('tongue','#E8636B',.3,.6),h=.007)
    else:
        f=lambda x:2.0+2.3*x*x
        def on(x,z,o=.004):
            y=np.linspace(-.7,-.2,400);d=headf([np.full(400,x),y,np.full(400,z)]);return float(y[np.argmax(d<o)])
        X=np.linspace(-.17,.17,11);tube([(x,on(x,f(x)),f(x)) for x in X],.0135,mat('lip','#5E1C1C' if n!='ht' else '#3A1010',.4,.4),taper=[.5]+[1]*9+[.5])
        for s in(-1,1): x=s*.178;z=f(.178);tube([(x-.02*s,on(x-.02*s,z+.02),z+.022),(x+.008*s,on(x,z),z+.003),(x+.012*s,on(x,z-.02),z-.02)],.009,M['lip'],taper=[.4,1,.4])
    # eyes: big, round and bright, looking toward the power
    im=Image.new('RGB',(1024,1024),'#FFFFFF');d=ImageDraw.Draw(im);cx,cy=590,520;ir=hexrgb=tuple(int(iris[i:i+2],16) for i in(1,3,5))
    def ov(r,c,sx_=1,ox=0,oy=0):d.ellipse((cx+ox-r*sx_,cy+oy-r,cx+ox+r*sx_,cy+oy+r),fill=c)
    ov(262,tuple(int(v*.35) for v in ir),.93);
    for k in range(60): t=k/59;ov(244-60*t,tuple(int(v*(.62+.55*t)) if v*(.62+.55*t)<255 else 255 for v in ir),.93,0,26*t)
    ov(150,(12,10,14),.93);ov(66,(255,255,255),1,-86,-104);ov(28,(255,255,255),1,84,96);p=f'{S}/eye-{n}.png';im.save(p);em=mat('eye','#ffffff',.08,1,img=p)
    for s in(-1,1):
        c=(s*EY[0],-.395,EY[1]);r=(.158,.135,.184);sdf(lambda p:el(p,c,r),[c[i]-r[i] for i in range(3)],[c[i]+r[i] for i in range(3)],em,h=.009,uv=(c[0]-r[0],c[0]+r[0],c[2]-r[2],c[2]+r[2]))
        T=np.linspace(math.radians(18),math.radians(162),12);lm=mat('lash','#17120F',.5,.1)
        tube([(c[0]+math.cos(t)*.164,-.505+.10*abs(math.cos(t))**3-.012*math.sin(t),c[2]+math.sin(t)*.19) for t in T],.0125,lm,taper=[.5]+[1]*10+[.5])
        if n=='ht':
            for k,t in enumerate((20,36,52)): a=math.radians(t);b=Vector((c[0]+s*math.cos(a)*.165,-.50+.08*math.cos(a)**3,c[2]+math.sin(a)*.19));lock([b,b+Vector((s*.03,-.02,.015)),b+Vector((s*.055,-.025,.045))],.011,lm,[1,.8,.05])
    f=maskshape(mask);sdf(shell(headf,-.03,.04,f,k=.022),(-.75,-.7,1.95),(.75,.2,2.85),mcol,h=H*.75)
    yb={'zh':2.60,'ko':2.60,'ar':2.61,'fr':2.60,'es':2.61,'ht':2.62}[n]
    def on2(x,z):
        y=np.linspace(-.75,-.1,500);q=headf([np.full(500,x),y,np.full(500,z)]);return float(y[np.argmax(q<.018)])
    for s in(-1,1): X=[.10,.16,.23,.30,.36];Z=[yb,yb+.035,yb+.05,yb+.035,yb-.005];lock([(s*x,on2(x,z),z) for x,z in zip(X,Z)],.030,brow,[.7,1.05,1,.75,.15])
    if n=='fr':
        R=random.Random(3)
        for s in(-1,1):
            for k in range(9): x=s*(.335+R.uniform(-.085,.085));z=2.11+R.uniform(-.03,.05);y=on2(x,z)+.021;ball((x,y,z),(.0095,.006,.0095),mat('freckle','#B5673F',.6,0))
def tex(n,name,size,draw):
    im=Image.new('RGB',size);draw(ImageDraw.Draw(im),im);p=f'{S}/tex-{n}-{name}.png';im.save(p);return p
def torso(m,uv=None): sdf(torsof,(-.5,-.4,.8),(.5,.4,1.8),m,uv=uv)
def belt(m,gold,blue,c='#FFE9A0'):
    f=lambda p:np.abs(p[2]-1.13)-.058;sdf(shell(torsof,-.02,.032,f,k=.02),(-.5,-.4,1.0),(.5,.4,1.25),m)
    disc((0,-.262,1.13),.108,.03,gold);disc((0,-.285,1.13),.080,.022,blue);text('T',(0,-.312,1.13),.155,mat('Tm',c,.25,.8,metal=.3))
def disc(c,r,t,m,ry=0,rx=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=t*2,location=c,rotation=(math.radians(90+rx),0,math.radians(ry)));o=bpy.context.object;b=o.modifiers.new('b','BEVEL');b.width=min(t*.7,.014);b.segments=4;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
def plate(shape,c,ext,t,m,h=.009): # extruded 2D shape facing the viewer
    sdf(lambda p:sx(shape(p[0]-c[0],p[2]-c[2]),np.abs(p[1]-c[1])-t,k=.018),(c[0]-ext,c[1]-t,c[2]-ext),(c[0]+ext,c[1]+t,c[2]+ext),m,h=h)
def ring(c,R,r,m,sy=1,rx=0): 
    bpy.ops.mesh.primitive_torus_add(major_segments=72,minor_segments=20,major_radius=R,minor_radius=r,location=c,rotation=(math.radians(rx),0,0));o=bpy.context.object;o.scale=(1,sy,1);o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
from h3_heroes import HERO
def scene():
    global FONT
    bpy.ops.wm.read_factory_settings(use_empty=True);M.clear();sc=bpy.context.scene;FONT=bpy.data.fonts.load(S+'/nunito.ttf')
    sc.render.engine='CYCLES';sc.cycles.samples=int(os.environ.get('SPP','48'));sc.cycles.use_denoising=True;sc.cycles.max_bounces=6;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('TH','3'))
    q=float(os.environ.get('Q','.5'));sc.render.resolution_x=int(1300*q);sc.render.resolution_y=int(1400*q);sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.88,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.36
    def li(loc,size,e,col=(1,1,1),tgt=(0,0,1.7)):
        l=bpy.data.lights.new('l','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('l',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    li((-2.6,-4.2,4.6),2.2,205,(1,.95,.88));li((3.6,-3.4,2.2),3,70,(.85,.92,1));li((2.6,3.0,3.8),1.6,230,(.8,.9,1));li((-3.0,2.6,2.6),1.6,150,(1,.88,.7))
    cam=bpy.data.cameras.new('c');cam.lens=85;o=bpy.data.objects.new('c',cam);sc.collection.objects.link(o);o.location=(.62,-9.6,2.15);o.rotation_euler=(Vector((.24,0,1.60))-o.location).to_track_quat('-Z','Y').to_euler();cam.sensor_fit='VERTICAL';cam.sensor_height=31.5;sc.camera=o
if __name__=='__main__':
    import time
    for n in sys.argv[1:]:
        t=time.time();scene();HERO[n]();t1=time.time();bpy.context.scene.render.filepath=f'{S}/r3-{n}.png';bpy.ops.render.render(write_still=True);print(n,'model %.0fs render %.0fs'%(t1-t,time.time()-t1),flush=True)
