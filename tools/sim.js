const E=require('../src/engine.js');const N=+process.argv[2]||30;const res=[],legs=Array(10).fill(0).map(()=>[]);let kuri=0,issei=0;
for(let k=0;k<N;k++){E.R.s=1000+k*77;const used=new Set();const teams=E.UNIV.slice(0,20).map((u,i)=>E.mkTeam(u,i,used));
teams.forEach(t=>{t.roster.forEach(r=>{r.fat=25;E.rollForm(r)});t.order=E.autoOrder(t.roster,true)});
const rc=E.mkRace(teams,-1,{kind:'晴れ',temp:5,wind:0},{kind:'晴れ',temp:4,wind:0},1);
E.startDay(rc,1);E.runToEnd(rc);issei+=rc.T.filter(t=>t.out-Math.min(...rc.T.map(x=>x.out))>600).length;E.startDay(rc,2);E.runToEnd(rc);kuri+=rc.kuri.length;
const o=rc.T.map(t=>t.total).sort((a,b)=>a-b);res.push(o);for(let l=0;l<10;l++){const x=rc.T.map(t=>t.legT[l]).sort((a,b)=>a-b);legs[l].push([x[0],x[9],x[19]])}
rc.T.forEach(t=>{const s=t.legT.reduce((a,b)=>a+b,0);if(Math.abs(s-t.total)>3)console.log('sum mismatch',t.name,s,t.total,t.dnfSash)});if(k==0)rc.T.slice(0,3).forEach(t=>console.log(t.name,E.fmt(t.total),t.legT.map(x=>E.fmt(x)).join(' ')))}
const m=(a,i)=>a.reduce((s,x)=>s+x[i],0)/a.length;console.log('1st',E.fmt(m(res,0)),'2',E.fmt(m(res,1)),'5',E.fmt(m(res,4)),'10th',E.fmt(m(res,9)),'20th',E.fmt(m(res,19)),'best',E.fmt(Math.min(...res.map(r=>r[0]))),'kuri/race',kuri/N,'issei',issei/N);
if(process.argv[3]){const mul=[1.006,1.008,1.014,1.014,1.014,1.01,1.01,1.004,1.012,1.006];console.log('KF',JSON.stringify(E.KF.map((v,i)=>+(v*E.LEGS[i].rec*mul[i]/m(legs[i],0)).toFixed(4))))}
legs.forEach((l,i)=>console.log(i+1,'rec',E.fmt(E.LEGS[i].rec),'win',E.fmt(m(l,0)),'min',E.fmt(Math.min(...l.map(x=>x[0]))),'10',E.fmt(m(l,1)),'20',E.fmt(m(l,2))));
