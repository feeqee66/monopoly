"""Bakes the painted art. Earth shape/relief from NASA imagery (public domain), repainted with brush strokes."""
import cv2, numpy as np, sys
from scipy.ndimage import gaussian_filter as gf
R=np.random.default_rng(7)
SRC='tools/src/' # earth-*.jpg/png from the three-globe npm package, example/img
OUT='public/art/'
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def noise(h,w,cell,seed,oct=4,wrap=True):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1;t=0
    for k in range(oct):
        c=max(2,cell>>k); gh,gw=h//c+3,w//c
        g=r.random((gh,gw)).astype(np.float32); g=np.concatenate([g,g[:,:2]],1)
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); o+=a*cv2.remap(g,xx/c,yy/c,cv2.INTER_CUBIC); t+=a;a*=.5
    return o/t
def brushes(n=10,L=96,W=40):
    b=[]
    for i in range(n):
        s=gf(R.random((W,L)),(0.6,14)); s=(s-s.min())/(s.max()-s.min())
        y=np.abs(np.linspace(-1,1,W))[:,None]; x=np.linspace(0,1,L)[None]
        edge=np.clip((1-y**2.4)*3,0,1)*np.clip(x*9,0,1)*np.clip((1-x)*(3+4*gf(R.random((W,1)),(1.2,0))),0,1)
        b.append((np.clip(edge*(.45+.9*s)-.12,0,1).astype(np.float32), (s-.5).astype(np.float32)))
    return b
BR=brushes()
def paint(img,layers,sphere=False,wrap=True,ang=None,detail=None):
    """layered oriented strokes. layers: (length,width,spacing,opacity,colour jitter)"""
    H,Wd,_=img.shape; pad=160
    can=cv2.copyMakeBorder(cv2.GaussianBlur(img,(0,0),8),pad,pad,pad,pad,cv2.BORDER_WRAP if False else cv2.BORDER_REPLICATE).astype(np.float32)
    if wrap: can[:, :pad]=can[:, Wd:Wd+pad]; can[:, Wd+pad:]=can[:, pad:2*pad]
    for (L,W,sp,op,jit,thr) in layers:
        ref=cv2.GaussianBlur(img,(0,0),max(.8,W*.28)); g=cv2.cvtColor(ref.astype(np.float32),cv2.COLOR_RGB2GRAY)
        gx=cv2.Sobel(g,cv2.CV_32F,1,0);gy=cv2.Sobel(g,cv2.CV_32F,0,1)
        jxx,jyy,jxy=[cv2.GaussianBlur(a,(0,0),W*.9) for a in (gx*gx,gy*gy,gx*gy)]
        th=.5*np.arctan2(2*jxy,jxx-jyy)+np.pi/2; mag=np.sqrt(np.maximum(jxx+jyy,0))
        base=ang if ang is not None else np.zeros((H,Wd),np.float32)
        ys=np.arange(0,H,sp);xs=np.arange(0,Wd,sp); P=np.array([(y,x) for y in ys for x in xs]); R.shuffle(P)
        P=P+R.integers(-sp//2,sp//2+1,P.shape)
        for y,x in P:
            y=int(np.clip(y,0,H-1)); x=int(x%Wd)
            if thr and mag[y,x]<thr and R.random()<.8: continue
            k=1/max(.16,np.cos((y/H-.5)*np.pi)) if sphere else 1
            if sphere and R.random()>1.15/k: continue
            m=mag[y,x]; a=th[y,x] if m>.006 else base[y,x]
            a+=R.normal(0,.18)
            l=L*R.uniform(.7,1.3); w=W*R.uniform(.7,1.2)
            t,s=BR[R.integers(len(BR))]; bh,bw=t.shape
            c,sn=np.cos(a),np.sin(a); hw=int(min(pad-4,(abs(c)*l+abs(sn)*w)*.5*k+2)); hh=int((abs(sn)*l+abs(c)*w)*.5+2)
            M=np.array([[l/bw*c*k,-w/bh*sn*k,0],[l/bw*sn,w/bh*c,0]],np.float32)
            M[:,2]=[hw-(M[0,0]*bw/2+M[0,1]*bh/2),hh-(M[1,0]*bw/2+M[1,1]*bh/2)]
            sz=(2*hw+1,2*hh+1); al=cv2.warpAffine(t,M,sz)*op; st=cv2.warpAffine(s,M,sz)
            col=ref[y,x]*(1+R.normal(0,jit))+R.normal(0,jit*.35,3)
            for ox in ((0,Wd,-Wd) if wrap and (x<hw or x>Wd-hw) else (0,)):
                x0=x+ox+pad-hw;y0=y+pad-hh
                if y0<0 or x0<0 or x0+sz[0]>can.shape[1] or y0+sz[1]>can.shape[0]: continue
                r=can[y0:y0+sz[1],x0:x0+sz[0]]; A=al[...,None]
                r*=1-A; r+=A*(col+st[...,None]*.10)
    return np.clip(can[pad:-pad,pad:-pad],0,1)
def save(n,im,q=84): cv2.imwrite(OUT+n,cv2.cvtColor((np.clip(im,0,1)*255).astype(np.uint8),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,q])

def earth(W=4096):
    H=W//2; rd=lambda n,f=1:cv2.resize(cv2.imread(SRC+n,f),(W,H),interpolation=cv2.INTER_CUBIC)
    day=cv2.cvtColor(rd('earth-blue-marble.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32)/255
    h=cv2.GaussianBlur(rd('earth-topology.png',0).astype(np.float32)/255,(0,0),1.6)
    wa=rd('earth-water.png',0).astype(np.float32)/255; land=cv2.GaussianBlur((wa<.5).astype(np.float32),(0,0),1.2)
    if land[H//2+100, int((20/360+.5)*W)]<.5: land=1-land   # central Africa must be land
    lat=np.abs(np.linspace(90,-90,H))[:,None]
    r,g,b=day[...,0],day[...,1],day[...,2]; lum=day.mean(-1)
    snow=np.clip((lum-.62)*4,0,1)*np.clip((b-r+.12)*6,0,1); snow=np.maximum(snow,np.clip((lat-79)/4,0,1)*0+snow)
    green=np.clip((g-r+.015)*14,0,1)*(1-snow); dry=np.clip((r-b-.06)*5,0,1)*(1-green)
    n1=noise(H,W,128,1);n2=noise(H,W,420,2);n3=noise(H,W,48,3)
    mix=lambda a,b_,t:a*(1-t[...,None])+b_*t[...,None]
    # palette: bruised plum shadows, verdigris forest, ochre drylands, bone ice, ink-teal sea
    L=np.ones((H,W,3))*hexc('#6f6a4a')
    L=mix(L,hexc('#2f6b57'),green*.95); L=mix(L,hexc('#7d9a4c'),green*np.clip((n1-.5)*4,0,1)*.7)
    L=mix(L,hexc('#c98a45'),dry); L=mix(L,hexc('#e7b872'),dry*np.clip((lum-.42)*4,0,1)); L=mix(L,hexc('#a4513a'),dry*np.clip((n1-.52)*5,0,1)*.6)
    L=mix(L,hexc('#dfe3dc'),snow); L=mix(L,hexc('#9fb7c4'),snow*np.clip((n3-.45)*4,0,1)*.7)
    ex=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=5)+cv2.Sobel(h,cv2.CV_32F,0,1,ksize=5)
    sh=np.tanh(-ex*2.2); L=mix(L,hexc('#3b2547'),np.clip(-sh,0,1)*.72); L=mix(L,hexc('#f3d5a0'),np.clip(sh,0,1)*.5)
    L*=(.86+.3*n3)[...,None]
    dist=cv2.distanceTransform((land<.5).astype(np.uint8),cv2.DIST_L2,5)/W*4096
    S=np.ones((H,W,3))*hexc('#173a4d'); S=mix(S,hexc('#1f2a4a'),np.clip((n2-.45)*4,0,1)*.8); S=mix(S,hexc('#1f6672'),np.clip((n1-.5)*4,0,1)*.55)
    S=mix(S,hexc('#48a79c'),np.exp(-dist/16)*.85); S=mix(S,hexc('#bfe0c8'),np.exp(-dist/3.2)*.6)
    ice=np.clip((lat-76)/6,0,1)*np.clip((n1-.42)*6,0,1)*np.ones((1,W)); S=mix(S,hexc('#cbd8d6'),ice*.9)
    im=(L*land[...,None]+S*(1-land[...,None])).astype(np.float32)
    # ocean strokes follow swirling currents
    f=noise(H,W,512,9,3); ang=(np.arctan2(cv2.Sobel(f,cv2.CV_32F,1,0,ksize=5),-cv2.Sobel(f,cv2.CV_32F,0,1,ksize=5))).astype(np.float32)
    s=W/4096
    p=paint(im,[(70*s,20*s,int(17*s),.8,.07,0),(34*s,9*s,int(9*s),.8,.07,.004),(17*s,4.4*s,max(3,int(6*s)),.85,.08,.02)],True,True,ang)
    save('earth.jpg',p,83)
    if W==4096: save('earth-sm.jpg',cv2.resize(p,(2048,1024),interpolation=cv2.INTER_AREA),82)
    nl=rd('earth-night.jpg',0).astype(np.float32)/255; nl=np.clip((cv2.GaussianBlur(nl,(0,0),1.5)-.16)*1.9,0,1)*land
    data=np.stack([cv2.resize(a,(2048,1024),interpolation=cv2.INTER_AREA) for a in (np.clip(h,0,1)*land,land,nl)],-1); save('earth-data.jpg',data,88)
def sky(name,cols,seed,stars):
    H,W=1024,2048; a=noise(H,W,512,seed,5); b=noise(H,W,300,seed+1,5); c=noise(H,W,180,seed+2,4); y=np.linspace(0,1,H)[:,None]
    band=np.exp(-((y-.5-.16*np.sin(np.linspace(0,2*np.pi,W))[None])/.17)**2)
    m=lambda A,B,t:A*(1-t[...,None])+B*t[...,None]; c0=[hexc(x) for x in cols]
    im=np.ones((H,W,3))*c0[0]; im=m(im,c0[1],np.clip((a-.42)*4,0,1)); im=m(im,c0[2],np.clip((b-.46)*5,0,1)*(.25+.75*band)); im=m(im,c0[3],np.clip((c-.52)*6,0,1)*band*.85); im=m(im,c0[4],np.clip((a*b-.32)*9,0,1)*band*.7)
    f=noise(H,W,400,seed+5,2); ang=np.arctan2(cv2.Sobel(f,cv2.CV_32F,1,0,ksize=5),-cv2.Sobel(f,cv2.CV_32F,0,1,ksize=5)).astype(np.float32)
    p=paint(im.astype(np.float32),[(80,24,20,.8,.08,0),(36,11,11,.7,.09,0)],True,True,ang)
    for _ in range(stars):
        x,yy=R.integers(4,W-4),int(H*np.arccos(R.uniform(-.97,.97))/np.pi); q=R.random()**4; cv2.circle(p,(x,yy),1+int(q*2),tuple(float(v) for v in (hexc('#ffe9c4') if R.random()<.6 else hexc('#a9e4e0'))*(.45+.55*q)),-1,cv2.LINE_AA)
    save(name,p,80)
def textures():
    # tiling brush texture (R: strokes, G: fine bristle, B: large daubs)
    N=512; im=np.ones((N*1,N*1,3),np.float32)*.5
    v=np.zeros((N,N,3),np.float32)
    for ch,(l,w,sp) in enumerate([(120,30,14),(60,9,6),(200,80,34)]):
        a=np.full((N,N),.5,np.float32)
        for _ in range(int((N/sp)**2*2.2)):
            t,s=BR[R.integers(len(BR))]; th=R.normal(.5,.35); L=l*R.uniform(.7,1.3);W=w*R.uniform(.7,1.3); r=int(max(L,W)/2+3)
            M=cv2.getRotationMatrix2D((48,20),np.degrees(-th),1); M=np.array([[L/96*np.cos(th),-W/40*np.sin(th),0],[L/96*np.sin(th),W/40*np.cos(th),0]],np.float32); M[:,2]=[r-(M[0,0]*48+M[0,1]*20),r-(M[1,0]*48+M[1,1]*20)]
            al=cv2.warpAffine(t,M,(2*r,2*r))*.85; st=cv2.warpAffine(s,M,(2*r,2*r)); c=R.random(); x,y=R.integers(0,N,2)
            yy=(np.arange(2*r)+y)%N; xx=(np.arange(2*r)+x)%N; ix=np.ix_(yy,xx); a[ix]=a[ix]*(1-al)+al*(c+st*.5)
        a=(a-a.mean())/a.std()*.2+.5; v[...,ch]=np.clip(a,0,1)
    save('brush.jpg',v,88)
    # UI daubs: white on alpha
    for i,(w,h) in enumerate([(640,170),(640,170),(900,560)]):
        a=np.zeros((h,w),np.float32); rows=5 if h<200 else 13
        for k in range(rows):
            for rep in range(2):
                t,s=BR[R.integers(len(BR))]; L=w*R.uniform(.9,1.0) if h<200 else w*R.uniform(.92,1.0); W=h/rows*1.9
                b=cv2.resize(np.clip(t*2.4,0,1),(int(L),int(W)),interpolation=cv2.INTER_CUBIC); 
                if rep: b=b[:,::-1]
                x=int((w-L)/2+R.uniform(-6,6)); y=int(h*(k+.5)/rows-W/2); x=max(0,min(x,w-b.shape[1])); y=max(0,min(y,h-b.shape[0]))
                r=a[y:y+b.shape[0],x:x+b.shape[1]]; np.maximum(r,b[:r.shape[0],:r.shape[1]],out=r)
        a=np.clip(a,0,1); cv2.imwrite(OUT+f'daub{i+1}.png',np.dstack([np.full((h,w,3),255,np.uint8),(a*255).astype(np.uint8)]))
    # cloud sprites sheet 4x1
    sheet=np.zeros((256,1024,4),np.float32)
    for k in range(4):
        n=noise(256,256,64,40+k,4,False); yy,xx=np.mgrid[-1:1:256j,-1:1:256j]; m=np.clip(1.1-np.hypot(xx,yy*1.9)*1.25+(n-.5)*1.5,0,1)
        col=np.ones((256,256,3))*hexc('#f4e6cf'); t=np.clip((yy*1.2+.3+(n-.5)),0,1)[...,None]; col=col*(1-t)+hexc('#8d86a8')*t
        im=np.dstack([col,m]).astype(np.float32); p=paint(im[...,:3],[(40,13,9,.8,.07,0)],wrap=False); al=paint(np.repeat(m[...,None],3,2).astype(np.float32),[(44,14,9,.85,.12,0)],wrap=False)[...,0]
        e=np.clip((1-np.maximum(abs(xx),abs(yy)))*6,0,1); sheet[:,k*256:(k+1)*256]=np.dstack([p,np.clip((al-.25)*1.7,0,1)*e])
    s=(np.clip(sheet,0,1)*255).astype(np.uint8); cv2.imwrite(OUT+'clouds.png',cv2.cvtColor(s,cv2.COLOR_RGBA2BGRA))
if __name__=='__main__':
    for a in sys.argv[1:]:
        if a=='earth': earth()
        if a=='tex': textures()
        if a=='sky': sky('sky.jpg',['#141a30','#2b2a4d','#6b3a5b','#c8694a','#e9b26a'],20,900); sky('space.jpg',['#0b0f20','#142a42','#2a5f6e','#7a3f7c','#e08a5c'],60,2600)
