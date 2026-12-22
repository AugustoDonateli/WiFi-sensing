# SIMULACAO: achar uma pessoa andando com N placas que conversam entre si. Nada aqui e medida.
import sys,numpy as np,itertools
C=.2998; F=2.442+np.arange(-26,27,2)*.0003125*1.0; K=2*np.pi*F/C; FS=20
OUTROS=8; RUIDO=.031                                   # oscilacao da sala vazia nas gravacoes reais
def cruza(a,b,x):                            # o segmento a-b cruza a parede interna em X=x?
    return (a[...,0]-x)*(b[...,0]-x)<0
def dseg(p,a,b):
    d=b-a; u=np.clip(((p-a)*d).sum(-1)/((d*d).sum(-1)+1e-9),0,1); return np.linalg.norm(p-a-u[...,None]*d,axis=-1)
def anda(rng,T,L,W):                         # vai de um ponto sorteado a outro, com passo de gente
    n=T*FS; P=np.zeros((n,2)); p=np.array([rng.uniform(.4,L-.4),rng.uniform(.4,W-.4)]); q=p; v=.8; para=0
    for i in range(n):
        if np.linalg.norm(q-p)<.1: q=np.array([rng.uniform(.4,L-.4),rng.uniform(.4,W-.4)]); v=rng.uniform(.6,1.1)
        d=q-p; p=p+d/np.linalg.norm(d)*v/FS; P[i]=p
    return P
def sinal(rng,placas,P,L,W,par,att=.55,vazio=False):
    n=len(P) if not vazio else 40*FS; t=np.arange(n)/FS; S=[]
    pares=list(itertools.combinations(range(len(placas)),2))
    ref=rng.uniform(.25,.6,6)                # quanto cada parede reflete nesta casa
    movel=[(np.array([rng.uniform(0,L),rng.uniform(0,W)]),rng.uniform(.15,.4)) for _ in range(5)]
    for i,j in pares:
        a,b=placas[i],placas[j]; H=np.zeros((n,len(K)),complex)
        cam=[(np.array([a,b]),1.,np.linalg.norm(a-b))]
        for k,(eixo,pos) in enumerate([(0,0),(0,L),(1,0),(1,W)]):   # reflexos nas quatro paredes de fora
            im=b.copy(); im[eixo]=2*pos-im[eixo]; d=np.linalg.norm(a-im)
            u=(pos-a[eixo])/(im[eixo]-a[eixo]+1e-9); r=a+(im-a)*np.clip(u,0,1); cam.append((np.array([a,r,b]),ref[k],d))
        for m,g in movel: cam.append((np.array([a,m,b]),g,np.linalg.norm(a-m)+np.linalg.norm(m-b)))
        for pts,g,d in cam:
            A=g/max(d,.3); som=np.ones(n)
            for x,y in zip(pts[:-1],pts[1:]):
                if par and cruza(x,y,par): A*=att
                if not vazio: dist=dseg(P,x,y); som*=1-.6*np.exp(-(dist/.28)**2)      # o corpo faz sombra
            H+=(A*som)[:,None]*np.exp(-1j*K*d)
        if not vazio:
            for s in range(5):                # tronco, bracos e pernas devolvem um pouco da onda
                f=.9; o=.0 if s==0 else .22; q=P+o*np.stack([np.sin(2*np.pi*f*t+s*1.7),np.cos(2*np.pi*f*t+s*2.3)],1)
                d1=np.sqrt(((q-a)**2).sum(1)+.1); d2=np.sqrt(((q-b)**2).sum(1)+.1); A=(.28 if s==0 else .1)/(d1*d2)
                if par: A=A*np.where(cruza(q,np.broadcast_to(a,q.shape),par),att,1)*np.where(cruza(q,np.broadcast_to(b,q.shape),par),att,1)
                H+=A[:,None]*np.exp(-1j*K*(d1+d2)[:,None])
        M=np.abs(H); M=M/np.sqrt((M**2).mean(1,keepdims=True)); M=M+RUIDO*rng.standard_normal(M.shape); S.append(M)
    return np.array(S),pares
def medidas(S,j=FS,passo=5):                  # oscilacao de 1 s, 4 vezes por segundo
    fim=np.arange(j,S.shape[1],passo); return np.stack([S[:,f-j:f].std(1).mean(-1) for f in fim],1),fim-j//2
def grade(L,W,c=.25): X,Y=np.meshgrid(np.arange(c/2,L,c),np.arange(c/2,W,c)); return np.stack([X.ravel(),Y.ravel()],1)
def esperado(G,placas,pares,a=1.35,l1=.35,b=.35,l2=1.6): # modelo geral: quanto o par treme com alguem em cada lugar
    r=[]
    for i,j in pares:
        e=np.linalg.norm(G-placas[i],axis=1)+np.linalg.norm(G-placas[j],axis=1)-np.linalg.norm(placas[i]-placas[j]); r.append(a*np.exp(-e/l1)+b*np.exp(-e/l2))
    return np.array(r)
def seguir(LL,G,dt=.25,v=1.3):                # junta com o passado: ninguem se teletransporta
    D=((G[:,None]-G[None])**2).sum(-1); T=np.exp(-D/(2*(v*dt*1.2)**2)); T/=T.sum(0); p=np.ones(len(G))/len(G); R=[]
    for l in LL.T: p=T@p; p*=np.exp(l-l.max()); p/=p.sum(); R.append(p@G)
    return np.array(R)
def caso(seed,placas,L,W,par,treino=0,conta=True):
    rng=np.random.default_rng(seed); placas=placas+rng.normal(0,.12,placas.shape); est=rng.integers(1<<30)
    P=anda(rng,100,L,W); S,pares=sinal(np.random.default_rng(est),placas,P,L,W,par); S0,_=sinal(np.random.default_rng(est),placas,P,L,W,par,vazio=True)
    m0,_=medidas(S0); m,f=medidas(S); base=np.median(m0,1,keepdims=True); y=np.log(np.maximum(m/base,1)); V=P[f]; G=grade(L,W)
    E=esperado(G,placas,pares); LL=-(np.abs(y[:,None,:]-E[:,:,None])/.45).sum(0); LL=LL*min(1,6/len(pares)); R=seguir(LL,G)
    res=[R]
    def mapa(blocos):                         # o que cada par costuma fazer com a pessoa em cada lugar
        yt=np.concatenate([x for x,_ in blocos],1); Vt=np.concatenate([v for _,v in blocos]); W2=np.exp(-((G[:,None]-Vt[None])**2).sum(-1)/(2*.35**2))+1e-12; W2/=W2.sum(1,keepdims=True)
        mu=yt@W2.T; return mu,np.sqrt(np.maximum((yt**2)@W2.T-mu**2,.02))
    def usar(mp): mu,sd=mp; return seguir(-(np.abs(y[:,None,:]-mu[:,:,None])/sd[:,:,None]+np.log(sd)[:,:,None]).sum(0)*min(1,6/len(pares)),G)
    def aula(e,seg,pl):
        Pt=anda(rng,seg,L,W); St,_=sinal(np.random.default_rng(e),pl,Pt,L,W,par); Sv,_=sinal(np.random.default_rng(e),pl,Pt,L,W,par,vazio=True)
        mt,ft=medidas(St); return np.log(np.maximum(mt/np.median(medidas(Sv)[0],1,keepdims=True),1)),Pt[ft]
    outros=[aula(int(rng.integers(1<<30)),80,placas+rng.normal(0,.12,placas.shape)) for _ in range(OUTROS)]
    res.append(usar(mapa(outros))); res.append(usar(mapa([aula(est,treino,placas)])))
    res.append(np.tile([L/2,W/2],(len(V),1))); out=[]
    for R in res:
        e=np.linalg.norm(R-V,axis=1)[20:]; out.append((np.median(e),(e<1).mean(),(e<2).mean(),((R[20:,0]>par)==(V[20:,0]>par)).mean() if par else np.nan))
    return out,y
if __name__=='__main__':
    qual=sys.argv[1]; seeds=range(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else range(int(sys.argv[2])); so=sys.argv[4] if len(sys.argv)>4 else ''
    em=lambda *p:np.array(p,float)
    casos={
     'cal':[('1,5 m',em((0,0),(1.5,0)),0)],
     'um':[('4 placas',em((0,0),(4,0),(4,4),(0,4)),0),('5 placas',em((0,0),(4,0),(4,4),(0,4),(2,0)),0),('6 placas',em((0,0),(4,0),(4,4),(0,4),(2,0),(2,4)),0)],
     'dois':[('4 placas',em((0,0),(7,0),(7,4),(0,4)),3.5),('5 placas',em((0,.3),(3.3,4),(3.7,0),(7,3.7),(0,3.7)),3.5),('6 placas',em((0,0),(3.5,0),(7,0),(0,4),(3.5,4),(7,4)),3.5),('8 placas',em((0,0),(2.3,0),(4.7,0),(7,0),(0,4),(2.3,4),(4.7,4),(7,4)),3.5),('5 so de um lado',em((0,0),(3.3,0),(3.3,4),(0,4),(0,2)),3.5)],
     'ghost':[('7 (Ghostline 10,35x6,44)',em((0,0),(5.2,0),(10.35,0),(0,6.44),(5.2,6.44),(10.35,6.44),(0,3.2)),0)]}[qual]
    LW={'um':(4,4),'dois':(7,4),'ghost':(10.35,6.44)}
    if qual=='cal':
        for s in seeds:
            rng=np.random.default_rng(s)
            for nome,pl,par in [('1,5 m sem parede',em((2,2),(3.5,2)),0),('3,75 m com parede',em((1.6,2),(5.35,2)),3.5)]:
                n=30*FS; u=np.abs((np.arange(n)/FS/3.4)%2-1); P=np.stack([np.full(n,2.75 if not par else 4.6),.7+2.6*u],1)
                S,_=sinal(np.random.default_rng(s),pl,P,7,4,par); S0,_=sinal(np.random.default_rng(s),pl,P,7,4,par,vazio=True); m,_=medidas(S); b=np.median(medidas(S0)[0]); r=m[0]/b
                print(nome,'mediana x%.2f p90 x%.2f max x%.2f'%(np.median(r),np.percentile(r,90),r.max()))
    else:
        L,W=LW[qual]
        for nome,pl,par in [c for c in casos if c[0].startswith(so)]:
            r=np.array([caso(s,pl,L,W,par,treino=240)[0] for s in seeds]).mean(0)
            for t,x in zip(['sem ensinar nada ','ensinado em outros','ensinado ali      ','chutar o meio     '],r): print(f'{qual:5} {nome:26} {t}: erro {x[0]:.2f} m | <1 m {x[1]:.0%} | <2 m {x[2]:.0%}'+(f' | comodo certo {x[3]:.0%}' if par else ''))
