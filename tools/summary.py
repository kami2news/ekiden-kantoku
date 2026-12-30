# 検証の集計。使い方: summary.py 結果.json
import json,sys
from collections import defaultdict,Counter
D=json.load(open(sys.argv[1]));G=defaultdict(list)
for r in D:G[r['name']].append(r)
av=lambda a:sum(a)/len(a) if a else float('nan')
print('回数',len(D),'延べ',sum(len(r['years']) for r in D),'年')
print(f"{'遊び方':<14}{'1年':>5}{'2-3年':>6}{'4-6年':>6} 優勝% 初優勝 不出場% 故障/年 1月疲れ 速さ伸び 評判 部費 走者不足")
def row(k,rs):
    Y=[y for r in rs for y in r['years'] if 'r' in y];p=lambda y:y['r'] or 21
    a=[p(y) for y in Y if y['y']==1];b=[p(y) for y in Y if y['y'] in(2,3)];c=[p(y) for y in Y if y['y']>=4];w=[next((y['y'] for y in r['years'] if y.get('r')==1),None) for r in rs]
    z=lambda k,YY=Y:av([y[k] for y in YY if k in y])
    return (av(b+c),f"{k:<14}{av(a):6.1f}{av(b):6.1f}{av(c):6.1f} {100*av([y['r']==1 for y in Y]):5.0f} {('%.1f年(%d/%d)'%(av([x for x in w if x]),sum(1 for x in w if x),len(w))) if any(w) else '  なし   ':>10} {100*av([y['r']==0 for y in Y]):4.0f} {z('inj'):6.1f} {z('jf'):6.0f} {av([y['a0']-y['a1'] for y in Y if 'a1' in y]):6.1f} {z('rep1'):5.0f} {z('money'):6.0f} {sum(r.get('injRun',0) for r in rs):4d}")
for _,l in sorted(row(k,v) for k,v in G.items()):print(l)
print('--- 始める大学と年ごと（順位の平均・不出場の割合）')
H=defaultdict(list)
for r in D:
    for y in r['years']:
        if 'r' in y:H[(r['diff'],r['sty'],y['y'])].append(y['r'])
for k in sorted({x[:2] for x in H}):print(f"難{k[0]} 大学{k[1]}",' '.join(f"{y}年 {av([v or 21 for v in H[k+(y,)]]):.1f}({100*av([v==0 for v in H[k+(y,)]]):.0f}%)" for y in range(1,13) if k+(y,) in H))
print('--- 異常');c=Counter()
for r in D:
    for b in r['bad']+r['errs']:c[b[:60].split('[')[0].split('・')[0]]+=1
for k,v in c.most_common(20):print(v,k)
