// 使い方: node tools/sim.js 回数 コース  → 優勝・5 位・10 位・最下位の平均と、区間ごとの水準、合わせ込み用の kf
const E=require('../src/engine.js');const N=+process.argv[2]||30,cid=process.argv[3]||'hakone',C=E.COURSES[cid],L=C.legs;const res=[],legs=L.map(()=>[]);let kuri=0;
for(let k=0;k<N;k++){E.R.s=1000+k*77;const used=new Set();let teams=E.UNIV.slice(0,20).map((u,i)=>E.mkTeam(u,i,used));
if(C.ind)teams=teams.map(t=>({...t,roster:[t.roster.slice().sort((a,b)=>a.spd-b.spd)[0]]}));
teams.forEach(t=>{t.roster.forEach(r=>{r.fat=22;E.rollForm(r,cid)});t.order=C.ind?[t.roster[0].id]:E.autoOrder(t.roster,true,cid)});
const wx={kind:'晴れ',temp:C.temp[0],wind:0},rc=E.mkRace(teams,-1,wx,wx,1,cid);E.startDay(rc,1);E.runToEnd(rc);if(C.days.length>1){E.startDay(rc,2);E.runToEnd(rc)}kuri+=rc.kuri.length;
res.push(rc.T.map(t=>t.total).sort((a,b)=>a-b));L.forEach((l,i)=>{const x=rc.T.map(t=>t.legT[i]).sort((a,b)=>a-b);legs[i].push([x[0],x[9],x[19]])});
rc.T.forEach(t=>{const s=t.legT.reduce((a,b)=>a+b,0);if(Math.abs(s-t.total)>3)console.log('合計が合わない',t.name,s,t.total)})}
const m=(a,i)=>a.reduce((s,x)=>s+x[i],0)/a.length;console.log(cid,'1位',E.fmt(m(res,0)),'5位',E.fmt(m(res,4)),'10位',E.fmt(m(res,9)),'20位',E.fmt(m(res,19)),'最速',E.fmt(Math.min(...res.map(r=>r[0]))),'記録合計',E.fmt(L.reduce((a,l)=>a+l.rec,0)),'繰り上げ',kuri/N);
console.log('kf',JSON.stringify(L.map((l,i)=>+(l.kf*l.rec*1.012/m(legs[i],0)).toFixed(4))));L.forEach((l,i)=>console.log(' ',i+1,'記録',E.fmt(l.rec),'区間賞',E.fmt(m(legs[i],0)),'10位',E.fmt(m(legs[i],1)),'20位',E.fmt(m(legs[i],2))));
