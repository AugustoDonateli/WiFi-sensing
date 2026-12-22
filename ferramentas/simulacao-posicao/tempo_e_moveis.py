# SIMULACAO: quanto tempo de aula precisa e o que acontece quando um movel muda de lugar.
import sys,numpy as np
from simular import *
modo,seed=sys.argv[1],int(sys.argv[2]); L,W,par=7,4,3.5
P5=np.array([(0,.3),(3.3,4),(3.7,0),(7,3.7),(0,3.7)],float)
rng=np.random.default_rng(seed+50); pl=P5+rng.normal(0,.12,P5.shape); est=int(rng.integers(1<<30)); G=grade(L,W)
def gera(P,muda=0,erro=0):
    # muda: quantos moveis mudaram de lugar depois da aula
    r=np.random.default_rng(est); uni=r.uniform; cont=[0]
    class R:                                      # troca a posicao dos ultimos `muda` moveis, mantendo o resto da casa
        def uniform(s,a,b,n=None):
            v=uni(a,b,n) if n is not None else uni(a,b); cont[0]+=1; k=cont[0]-2
            if n is None and 0<=k<15 and k//3>=5-muda and k%3<2: v=a+(v-a+.37*(b-a))%(b-a)
            return v
        def standard_normal(s,sh): return r.standard_normal(sh)
    return sinal(R(),pl,P,L,W,par)[0]
def y(S,base): m,f=medidas(S); return np.log(np.maximum(m/base,1)),f
P0=anda(rng,10,L,W); r=np.random.default_rng(est); S0,_=sinal(r,pl,P0,L,W,par,vazio=True); base=np.median(medidas(S0)[0],1,keepdims=True)
Pt=anda(rng,480,L,W); yt,ft=y(gera(Pt),base); Vt=Pt[ft]
def testa(seg,muda,erro):
    k=int(seg*4); a,V=yt[:,:k],Vt[:k]+rng.normal(0,erro,Vt[:k].shape); K=np.exp(-((G[:,None]-V[None])**2).sum(-1)/(2*.35**2))+1e-12; K/=K.sum(1,keepdims=True); mu=a@K.T; sd=np.sqrt(np.maximum((a**2)@K.T-mu**2,.02))
    P=anda(np.random.default_rng(seed+900),100,L,W); z,f=y(gera(P,muda),base); R=seguir(-(np.abs(z[:,None,:]-mu[:,:,None])/sd[:,:,None]+np.log(sd)[:,:,None]).sum(0)*.6,G); e=np.linalg.norm(R-P[f],axis=1)[20:]
    return np.median(e),((R[20:,0]>par)==(P[f][20:,0]>par)).mean()
# cada caso: segundos de aula, moveis que mudaram depois, erro da posicao anotada (m)
for a in {'tempo':[(60,0,0),(120,0,0),(240,0,0),(480,0,0)],'muda':[(240,1,0),(240,2,0),(240,5,0),(240,0,.15)]}[modo]: print(a,*np.round(testa(*a),3))
