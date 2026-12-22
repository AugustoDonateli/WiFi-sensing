# SIMULACAO: quantas placas valem a pena? Dois comodos (7 x 4 m, parede no meio), ensinado ali por 2 minutos.
# As placas ficam em volta da casa, com espaco igual entre elas; cada quantidade e testada em 3 posicoes e varias casas.
import sys,itertools,numpy as np
from multiprocessing import Pool
import simular as S
L,W,PAR=7,4,3.5
def volta(n,desl):
    per=2*(L+W); r=[]
    for k in range(n):
        s=(k+desl)*per/n%per
        r.append((s,0) if s<L else (L,s-L) if s<L+W else (2*L+W-s,W) if s<2*L+W else (0,per-s))
    return np.array(r,float)
def aprende(yt,Vt,G):
    K=np.exp(-((G[:,None]-Vt[None])**2).sum(-1)/(2*.35**2))+1e-12; K/=K.sum(1,keepdims=True); mu=yt@K.T
    return mu,np.sqrt(np.maximum((yt**2)@K.T-mu**2,.02))
def acha(y,mu,sd,G): return S.seguir(-(np.abs(y[:,None,:]-mu[:,:,None])/sd[:,:,None]+np.log(sd)[:,:,None]).sum(0)*min(1,6/len(y)),G)
def caso(a):
    n,desl,seed,ghz=a
    S.K=2*np.pi*(ghz+np.arange(-26,27,2)*.0003125)/S.C
    rng=np.random.default_rng(seed); pl=volta(n,desl)+rng.normal(0,.1,(n,2)); est=int(rng.integers(1<<30)); G=S.grade(L,W); att=.55 if ghz<3 else .4
    def ouve(P,vazio=False): return S.sinal(np.random.default_rng(est),pl,P,L,W,PAR,att=att,vazio=vazio)
    Pt=S.anda(rng,120,L,W); P=S.anda(rng,80,L,W); S0,pares=ouve(P,True); base=np.median(S.medidas(S0)[0],1,keepdims=True)
    f=lambda P:(lambda m,q:(np.log(np.maximum(m/base,1)),P[q]))(*S.medidas(ouve(P)[0]))
    yt,Vt=f(Pt); y,V=f(P); mu,sd=aprende(yt,Vt,G); r=[]
    for tira in (None,0):                     # com todas, e com uma placa que morreu depois da aula
        ok=[i for i,p in enumerate(pares) if tira is None or tira not in p]
        e=acha(y[ok],mu[ok],sd[ok],G); d=np.linalg.norm(e-V,axis=1)[20:]; r+=[np.median(d),np.percentile(d,90),((e[20:,0]>PAR)==(V[20:,0]>PAR)).mean()]
    return a,r
if __name__=='__main__':
    casas=int(sys.argv[1]) if len(sys.argv)>1 else 12; ghz=[2.442]+([5.5] if '5ghz' in sys.argv else [])
    lista=[(n,d,s,g) for g in ghz for n in range(3,9) for d in (0,.33,.66) for s in range(casas)]
    with Pool() as p: R=p.map(caso,lista,chunksize=2)
    print('placas fios | erro tipico (pior posicao) | 9 em 10 vezes abaixo de | comodo certo || se uma placa morre: erro, comodo')
    for g in ghz:
        for n in range(3,9):
            q=[np.mean([r for a,r in R if a[0]==n and a[1]==d and a[3]==g],0) for d in (0,.33,.66)]; m=np.mean(q,0); t=[r[0] for a,r in R if a[0]==n and a[3]==g]
            print(f'{g} GHz {n} {n*(n-1)//2:3} | {m[0]:.2f} m +-{np.std(t)/len(t)**.5:.2f} ({max(x[0] for x in q):.2f}) | {m[1]:.2f} m | {m[2]:.0%} || {m[3]:.2f} m, {m[5]:.0%}')
