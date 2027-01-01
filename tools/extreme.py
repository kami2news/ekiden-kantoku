#!/usr/bin/env python3
"""極端な条件で画面が崩れないかを見る：長い名前・1 文字・幅 320px・全 8 色 × 明暗の文字の濃さ・横はみ出し"""
import os
from playwright.sync_api import sync_playwright
U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
PLAY="""()=>{const q=s=>document.querySelector(s);if(!q('#ov').hidden){const x=q('#sp1')||q('#okk')||q('#mgo')||q('#sh [data-md="norm"]')||q('#sh [data-i]:not([disabled])')||q('#sh [data-x]');x&&x.click();return}if(__ek.asked!=null){(q('#ask [data-pl="even"]')||q('#ask .cs button')).click();return}if(__ek.mode==='race'){const k=q('#sk');k&&k.click()}else{const n=q('#next');n&&!n.disabled&&n.click()}}"""
OVER="""()=>{const W=innerWidth,o=[];const vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height};for(const box of ['#sh','#winb','#ask','#dock','#band','#rank','#start']){const b=document.querySelector(box);if(!b||!vis(b)||(box==='#sh'&&document.querySelector('#ov').hidden))continue;if(b.scrollWidth>b.clientWidth+1&&box!=='#band')o.push(box+' 横はみ出し '+(b.scrollWidth-b.clientWidth));for(const e of b.querySelectorAll('button,b,span,td,h2,p')){if(e.closest('.np,.tasuki,#kpi')||!vis(e))continue;const r=e.getBoundingClientRect();if(r.right>W+1||r.left<-1)o.push(box+' 画面の外 '+e.textContent.slice(0,24));if(e.tagName==='BUTTON'&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+2)o.push(box+' ボタンの文字あふれ '+e.textContent.slice(0,24))}}return [...new Set(o)]}"""
CTR="""()=>{const P=c=>{const m=c.match(/[\\d.]+/g).map(Number);return c.startsWith('color(srgb')?m.map((v,i)=>i<3?v*255:v):m},L=c=>c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bg=e=>{for(;e;e=e.parentElement){const b=getComputedStyle(e).backgroundColor,p=P(b);if(p.length<4||p[3]>.9)return p}return [255,255,255]},o=[];for(const e of document.querySelectorAll('#start *,#band *,#sh *,#dock *,#winb *,#winh *,#rail *')){if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.getClientRects().length||e.closest('[hidden],:disabled,.np')||getComputedStyle(e).visibility==='hidden')continue;const a=L(P(getComputedStyle(e).color)),b=L(bg(e)),c=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(c<4.5)o.push(c.toFixed(2)+' '+e.textContent.trim().slice(0,16))}return [...new Set(o)]}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);bad=0
    for W,H,name in ((320,568,'国際東海道体育大学校'),(390,800,'国際東海道体育大学校'),(1280,720,'国際東海道体育大学校'),(390,800,'大'),(844,390,'長野大')):
        c=b.new_context(viewport={'width':W,'height':H});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.set_default_timeout(30000);g.goto(U);g.evaluate("localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))");g.reload();g.fill('#tn',name);o=set(g.evaluate(OVER));g.click('#go');seen=set()
        for i in range(2600):
            k=g.evaluate("(document.querySelector('#ov').hidden?__ek.mode+(__ek.asked!=null?'問':''):(document.querySelector('#sh h2')||{textContent:'-'}).textContent).replace(/[0-9]+/g,'#').slice(0,18)")
            if k not in seen: seen.add(k);o|=set(g.evaluate(OVER))
            if k=='season' and len(seen)<14:
                for j in range(6): g.evaluate(f"(document.querySelectorAll('#rail button')[{j}]||{{click(){{}}}}).click()");o|=set(g.evaluate(OVER))
                g.evaluate("document.querySelector('#wx')&&document.querySelector('#wx').click()")
            if g.evaluate("__ek.S.year")>1 or er: break
            g.evaluate(PLAY)
        g.screenshot(path=f'/tmp/ex_{W}_{len(name)}.png');print(W,H,name,'場面',len(seen),'年',g.evaluate("__ek.S.year"),'問題',sorted(o)[:12],er);bad+=len(o)+len(er);c.close()
    for k in range(8):
        for m in ('light','dark'):
            c=b.new_context(viewport={'width':1280,'height':800},color_scheme=m);g=c.new_page();g.goto(U);g.evaluate("localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))");g.reload();g.evaluate(f"document.querySelector('[data-kit=\"{k}\"]').click()");o=set(g.evaluate(CTR));g.click('#go');n=0
            for i in range(500):
                if i%5==0: o|=set(g.evaluate(CTR))
                if i==12:
                    for j in range(6): g.evaluate(f"(document.querySelectorAll('#rail button')[{j}]||{{click(){{}}}}).click()");o|=set(g.evaluate(CTR))
                g.evaluate(PLAY)
            if o: print('色',k,m,sorted(o)[:8]);bad+=len(o)
            c.close()
    print('問題の数',bad);b.close()
