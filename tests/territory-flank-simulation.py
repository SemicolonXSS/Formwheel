"""Seeded Monte Carlo diagnostic; random legal play, NOT a proof of optimal balance."""
import random
from collections import Counter
D=[(-1,0),(1,0),(0,-1),(0,1)]
N=[[j for j in (i-5,i+5,i-1,i+1) if 0<=j<25 and abs(j//5-i//5)+abs(j%5-i%5)==1] for i in range(25)]
def simulate(flank,bonus,tiebreak):
    rng=random.Random(20261229)
    wins=Counter()
    for _ in range(10000):
        b=[0]*25;b[0]=1;b[24]=-1;t=1
        while True:
            legal=lambda w:[i for i in range(25) if not b[i] and any(b[j]==w for j in N[i])]
            moves=legal(t)
            if not moves:t=-t;moves=legal(t)
            if not moves:break
            i=rng.choice(moves);b[i]=t
            if flank:
                r,c=divmod(i,5);caps=[]
                for dr,dc in D:
                    rr,cc=r+dr,c+dc;line=[]
                    while 0<=rr<5 and 0<=cc<5 and b[rr*5+cc]==-t:
                        line.append(rr*5+cc);rr+=dr;cc+=dc
                    if line and 0<=rr<5 and 0<=cc<5 and b[rr*5+cc]==t:caps.extend(line)
                for j in caps:b[j]=t
            t=-t
        a,z=b.count(1),b.count(-1)+bonus
        winner=(b[12] if tiebreak else 0) if a==z else 1 if a>z else -1
        wins[winner]+=1
    return (wins[1],wins[-1],wins[0])
if __name__=="__main__":
    for name,params in [("old",(False,0,False)),("flank",(True,0,False)),("flank+bonus",(True,1,False)),("flank+bonus+center",(True,1,True))]:
        print(name,simulate(*params))
