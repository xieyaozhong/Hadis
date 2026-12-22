# 音效素材的組裝：CC0 錄音（裁切、變調、疊合）＋離線合成（火焰、風、電、喉音、弦），輸出一個 foes.bin（多段 mp3）
import sys, os, json, struct, subprocess, numpy as np
from scipy import signal
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.environ['CC0_SOUNDS'].rstrip('/')+'/'   # 指向 lavenderdotpet/CC0-Public-Domain-Sounds 的複本
SR=44100; rng=np.random.default_rng(7); USED=set()
P={'R':'80-CC0-RPG-SFX/','C':'80-CC0-creature-SFX/','D':'80-CC0-creature-sfx-2/','W':'40-cc0-water-splash-slime-sfx/','B':'75-cc0-breaking-falling-hit-sfx/bfh1_','S':'100-CC0-SFX/','T':'100-cc0-sfx-2/sfx100v2_','M':'100-CC0-wood-metal-SFX/','G':'25-CC0-bang-sfx/','U':'25-CC0-mud-sfx/','L':'30-cc0-sfx-loops/','K':'kenney_rpgaudio/Audio/','I':'kenney_impactsounds/Audio/','Q':'beast_or_animal/','Y':'Micro Pack - Organic Wooshes/','X':'Micro Pack - Kitchen Knives/','N':'bb - Novice Cello (Nov 2021)/','V':'bb - Pill Bottles (Jun 2021)/'}
_c={}
def raw(k):
    if k in _c: return _c[k]
    p=R+P[k[0]]+k[2:]; p=next(q for q in (p+'.ogg',p+'.wav') if os.path.exists(q)); USED.add(P[k[0]].split('/')[0])
    b=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; x=np.frombuffer(b,np.float32).astype(np.float64)
    x=x-x.mean(); m=np.abs(x).max(); x=x/m if m>0 else x; e=np.abs(x); on=np.where(e>0.02)[0]; x=x[max(0,on[0]-60):on[-1]+200]; _c[k]=x; return x
def flt(x,lo=0,hi=0,o=2):
    if lo: x=signal.sosfilt(signal.butter(o,lo,'hp',fs=SR,output='sos'),x)
    if hi and hi<SR/2: x=signal.sosfilt(signal.butter(o,hi,'lp',fs=SR,output='sos'),x)
    return x
def S(k,g=1,r=1,a=0,b=None,lo=0,hi=0,fi=0.002,fo=0.02,rev=False):   # 取一段錄音：r＝變速變調、a～b 秒、濾波、淡入淡出
    x=raw(k); x=x[int(a*SR):(int(b*SR) if b else None)]
    if r!=1: n=max(8,int(len(x)/r)); x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),flt(x,0,min(SR/2-1,SR/2*0.95/max(1,r))) if r>1 else x)
    if rev: x=x[::-1]
    x=flt(x,lo,hi); return fade(x,fi,fo)*g/ (np.abs(x).max()+1e-9)
def fade(x,fi,fo):
    x=x.copy(); n=min(len(x),int(fi*SR)); m=min(len(x),int(fo*SR))
    if n: x[:n]*=np.linspace(0,1,n)
    if m: x[-m:]*=np.linspace(1,0,m)**1.5
    return x
def mix(*L):                                            # (秒, 訊號)…
    n=max(int(t*SR)+len(x) for t,x in L); y=np.zeros(n)
    for t,x in L: i=int(t*SR); y[i:i+len(x)]+=x
    return y
T=lambda d: np.arange(int(d*SR))/SR
TL=lambda x: np.arange(len(x))/SR
def env(d,pts):                                         # 折線包絡 [(t, v)…]
    t=T(d); return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def noise(d,color=0):                                   # color：0 白、-3 粉、-6 棕（每倍頻 dB）
    n=int(d*SR); X=np.fft.rfft(rng.standard_normal(n)); f=np.maximum(np.fft.rfftfreq(n,1/SR),20); X*=(f/1000)**(color/6.02); x=np.fft.irfft(X,n); return x/np.abs(x).max()
def slow(d,hz,lo=0,hi=1):                               # 慢速亂數曲線：讓火與風忽大忽小
    m=max(4,int(d*hz)+3); v=rng.random(m); t=T(d)*hz; i=t.astype(int); u=t-i; u=u*u*(3-2*u); return lo+(hi-lo)*(v[i%m]*(1-u)+v[(i+1)%m]*u)
def sweep(x,f0,f1,q=1.2,typ='bp'):                      # 掃頻濾波（分段處理）
    n=len(x); B=512; y=np.zeros(n+B); w=np.hanning(B*2); fs=np.geomspace(f0,f1,max(2,n//B+1))
    xx=np.concatenate([np.zeros(B),x,np.zeros(B*2)])
    for i in range(n//B+1):
        seg=xx[i*B:i*B+2*B]*w; F=np.fft.rfft(seg,4096); f=np.fft.rfftfreq(4096,1/SR); c=fs[min(i,len(fs)-1)]; bw=c/q; H=1/np.sqrt(1+((f-c)*(f+c)/np.maximum(f*bw,1))**2) if typ=='bp' else 1/np.sqrt(1+(f/c)**4)
        s=np.fft.irfft(F*H)[:2*B]; o=(i-1)*B; a=max(0,o); y[a:o+2*B]+=s[a-o:][:len(y[a:o+2*B])]
    y=y[:n]; return y/(np.abs(y).max()+1e-9)
def crackle(d,rate,lo=900,hi=7000):                     # 柴火劈啪：疏密不一的短促爆裂
    y=np.zeros(int(d*SR)+800)
    for _ in range(rng.poisson(rate*d)):
        i=int(rng.random()*d*SR); m=int(rng.uniform(40,320)); f=np.exp(rng.uniform(np.log(lo),np.log(hi))); g=rng.pareto(2.2)*0.25+0.08; t=np.arange(m)/SR; y[i:i+m]+=min(g,1)*np.sin(TAU*f*t+rng.random()*6)*np.exp(-t*rng.uniform(300,1200))*(1+0.6*rng.standard_normal(m))
    y=y[:int(d*SR)]; return y/(np.abs(y).max()+1e-9)
TAU=2*np.pi
def fire(d,low=1,mid=1,hiss=0.5,cr=0.5,rate=34,flut=11):   # 火：低頻轟隆＋中頻撲騰（隨氣流抖動）＋高頻嘶聲＋劈啪
    a=flt(noise(d,-6),45,260)*slow(d,5,0.5,1); b=flt(noise(d,-3),220,1500)*slow(d,flut,0.15,1)**1.4; c=flt(noise(d,-3),2200,9000)*slow(d,flut*1.7,0.25,1); n=lambda x:x/(np.abs(x).max()+1e-9)
    return low*n(a)*0.9+mid*n(b)*0.8+hiss*n(c)*0.4+cr*crackle(d,rate)*0.7
VOW={'a':[(730,90),(1090,110),(2440,150)],'o':[(450,80),(800,90),(2300,150)],'u':[(320,70),(750,90),(2200,160)],'i':[(290,60),(2250,110),(2950,150)],'e':[(530,80),(1840,110),(2480,150)],'ae':[(860,110),(1700,130),(2600,170)],'k':[(1050,160),(1750,220),(2900,300)]}
def throat(d,f,vow='a',vow2=None,breath=0.15,rough=0,jit=0.012,scale=1,am=0,eq=0.6):   # 喉音：聲門脈衝串過共振峰；rough＝粗糙度（次諧波與抖動），am＝顆粒震動
    t=T(d); f=np.interp(t,np.linspace(0,d,len(f)),f)*(1+jit*(slow(d,28,-1,1)+slow(d,9,-1,1))); ph=np.cumsum(f)/SR; fr=ph%1; g=np.where(fr<eq,np.sin(np.pi*fr/eq)**2,0); g=np.diff(g,prepend=0)*8
    if rough: g*=1-rough*0.5*(1+np.sign(np.sin(np.pi*ph)))*slow(d,20,0.4,1)
    x=g+breath*noise(d,-3)*1.5*(0.4+0.6*(fr<eq)); y=np.zeros_like(x); V=[VOW[vow],VOW[vow2 or vow]]; k=t/d
    for w,vv in ((1-k,V[0]),(k,V[1])):
        for i,(fc,bw) in enumerate(vv): fc*=scale; y+=w*signal.lfilter(*signal.iirpeak(min(fc,SR*0.45),max(1,fc/(bw*1.4)),fs=SR),x)*[1,0.75,0.4][i]
    if am: y*=0.55+0.45*np.sin(TAU*am*t+2*slow(d,6))
    return y/(np.abs(y).max()+1e-9)
def ring(f,d,part=(1,2.76,5.4,8.93),dec=5,g=1): t=T(d); y=sum(np.sin(TAU*f*m*t+i)*np.exp(-t*dec*(1+i*0.8))/(1+i*0.8) for i,m in enumerate(part)); return y*g/np.abs(y).max()
def boom(f0=95,f1=38,d=0.5,g=1): t=T(d); f=f1+(f0-f1)*np.exp(-t*14); return g*np.sin(TAU*np.cumsum(f)/SR)*np.exp(-t*(5/d))
def rev(x,d=0.7,wet=0.25,hi=4500,pre=0.012): n=int(d*SR); ir=flt(rng.standard_normal(n)*np.exp(-np.arange(n)/SR*6.9/d),180,hi); ir/=np.sqrt((ir**2).sum()); w=signal.fftconvolve(x,ir); p=int(pre*SR); y=np.zeros(len(w)+p); y[:len(x)]+=x; y[p:]+=w*wet; return y
def sat(x,k=2): return np.tanh(x/(np.abs(x).max()+1e-9)*k)/np.tanh(k)
def ex(d,k): return np.exp(-T(d)*k)
def loop(x,L,xf=0.35):                                  # 做成無縫循環：尾巴疊回開頭
    n=int(L*SR); m=int(xf*SR); y=x[:n+m].copy(); u=np.linspace(0,1,m); y[:m]=y[:m]*np.sqrt(u)+y[n:n+m]*np.sqrt(1-u); return y[:n]
def reps(times,fn): return mix(*[(t,fn(i)) for i,t in enumerate(times)])
OUT={}; LOOP={}
def put(name,*xs,db=-15,lp=False): OUT[name]=(xs,db); LOOP[name]=lp
exec(open(os.path.join(HERE,'recipes.py'),encoding='utf-8').read())
def finish(x,db):
    x=flt(x,42); S0=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/SR); m=S0[(f>250)&(f<6000)].sum()/S0.sum(); k=np.clip((.4-m)/.4,0,1)*.62; x=x-k*signal.sosfiltfilt(signal.butter(1,150,'lp',fs=SR,output='sos'),x); e=signal.fftconvolve(flt(x,250,6000)**2,np.ones(2205)/2205,'same'); g=10**(db/20)/np.sqrt(e.max()+1e-12); x=x*g; return np.tanh(x*1.1)/1.1   # 以手機喇叭聽得到的頻段（250–6000Hz）對齊響度
def enc(x):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-ar','24000','-c:a','libmp3lame','-b:a','40k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True); return p.stdout
if __name__=='__main__':
    idx={}; blob=b''; prev={}
    for n,(xs,db) in OUT.items():
        for x in xs:
            if LOOP[n]: L=len(x); x=finish(np.concatenate([x[-int(.3*SR):],x,x[:int(.5*SR)]]),db)
            else:
                x=finish(x,db); e=np.sqrt(signal.fftconvolve(x**2,np.ones(900)/900,'same').clip(0)); on=np.where(e>e.max()*.02)[0]; x=x[max(0,on[0]-200):on[-1]+900]; x=fade(np.concatenate([np.zeros(int(.02*SR)),x]),0,0.05)
            b=enc(x); idx.setdefault(n,[]).append([len(blob),len(b)]+([round(L/SR,5)] if LOOP[n] else [])); blob+=b; prev.setdefault(n,[]).append(x)
    h=json.dumps(idx,separators=(',',':')).encode(); open(os.path.join(HERE,'..','foes.bin'),'wb').write(struct.pack('<I',len(h))+h+blob)
    print('clips',sum(len(v) for v in idx.values()),'names',len(idx),'sec',round(sum(len(x)/SR for v in prev.values() for x in v),1),'KB',(len(blob)+len(h))//1024); print('packs',sorted(USED))
