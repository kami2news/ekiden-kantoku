# 自動で遊ばせる試験。使い方: play.py 幅 高さ 名前 年数 大学(0-2) 難しさ(0-2) 指揮(0:結果だけ,1:指揮)
import sys,os,json
from playwright.sync_api import sync_playwright
w,h,tag,years,style,diff,cmd=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),int(sys.argv[7]);mob=w<920
PLAN={4:['dist','tempo','jog'],5:['int','drill','jog'],6:['tempo','gym','jog'],7:['xc','int','rest'],8:['dist','hill','group'],9:['build','down','rest'],10:['int','tempo','jog'],11:['ment','int','jog'],12:['drill','jog','rest']}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob);pg=c.new_page();errs=[];pg.set_default_timeout(8000)
    pg.on('pageerror',lambda e:errs.append(str(e)[:400]));pg.on('console',lambda m:errs.append(m.text[:400]) if m.type=='error' and 'ERR_' not in m.text else None)
    U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'));pg.goto(U);pg.evaluate("localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))");pg.reload();pg.wait_for_timeout(300)
    seen={};ev=set()
    def shot(k):
        if k in seen or len(seen)>70:return
        seen[k]=1;pg.screenshot(path=f'/tmp/{tag}_{len(seen):02d}_{k}.png')
    pg.click(f'#df button:nth-child({diff+1})');pg.click(f'[data-sty="{style}"]');pg.click('#go')
    q=lambda s:pg.query_selector(s)
    n=0
    while n<9000*years:
        n+=1;st=pg.evaluate("({m:__ek.mode,mo:__ek.S&&__ek.S.month,y:__ek.S&&__ek.S.year,a:__ek.asked,o:!document.querySelector('#ov').hidden,cid:__ek.rc?__ek.rc.cid:''})")
        if st['y'] and st['y']>years: break
        if errs: break
        if st['o']:
            h2=pg.evaluate("(document.querySelector('#sh .eyebrow')||{}).textContent+'|'+(document.querySelector('#sh h2')||{}).textContent");ev.add(h2.split('|')[1][:14]);shot((str(st['mo'])+h2[:26]).replace('/','').replace(' ','').replace('\u00a0','').replace('|','_'))
            if q('#sp1'):
                for e in range(9):
                    x=q('#sh [data-c][aria-pressed="false"]:not([disabled])')
                    if not x: break
                    x.click()
                pg.click('#sp1')
            elif q('#okk'): pg.click('#okk')
            elif q('#mgo'): pg.click('#mgo')
            elif q('#sh [data-pl="even"]'): pg.click('#sh [data-pl="even"]')
            elif q('#sh [data-i]'):
                L=pg.query_selector_all('#sh [data-i]:not([disabled])');t=[x.inner_text() for x in L];i=next((i for i,x in enumerate(t) if (x.startswith('結果だけ') or x.startswith('コーチに任せて')) and not cmd),None);L[i if i is not None else (0 if cmd or n%3 else min(1,len(L)-1))].click()
            else: pg.click('#sh [data-x]')
            continue
        if st['m']=='season':
            if st['mo']<=12:
                pg.evaluate("p=>{const S=__ek.S,q=p.slice(),t=S.me.roster.slice().sort((a,b)=>a.spd-b.spd).slice(0,14),f=t.reduce((a,r)=>a+r.fat,0)/14,L=S.month>=11?24:32;if(f>L)q[2]='rest';if(f>L+7)q[1]='jog';if(f>L+14)q[0]='jog';S.plan=q}",PLAN[st['mo']])
                if st['mo'] in(4,9): 
                    f=pg.evaluate("(()=>{const S=__ek.S;const c=[280,520,900];for(const k of ['alt','lab','clinic','xc','meal','scout']){const l=S.fac[k]||0;if(l<3&&S.money>c[l]+150){S.money-=c[l];S.fac[k]=l+1}}})()")
                pg.evaluate("(()=>{const S=__ek.S;const a=S.me.roster.filter(r=>!r.inj&&r.gr<4).sort((x,y)=>x.spd-y.spd);S.me.roster.forEach(r=>r.foc='');a.slice(0,4).forEach(r=>r.foc='spd');a.slice().sort((x,y)=>x.mot-y.mot).slice(0,S.month===4&&S.year===1?0:S.talk).forEach(r=>{r.mot=Math.min(5,r.mot+1);S.talk--});const w=window.__st||(window.__st={f:[],i:0});w.f.push(Math.round(S.me.roster.reduce((p,r)=>p+r.fat,0)/S.me.roster.length));w.i+=S.me.roster.filter(r=>r.inj).length})()")
            if st['y']==1 and st['mo']==4 and 'w_train' not in seen:
                for t in ('train','men','fac','cup','log','gear'):
                    pg.evaluate("t=>{const b=[...document.querySelectorAll('#rail button')].find(x=>x.dataset.t===t);if(b.getAttribute('aria-pressed')!=='true')b.click()}",t);pg.wait_for_timeout(120);shot('w_'+t)
                    if t=='men': pg.click('[data-p]');shot('w_player');pg.click('#sh [data-tk="prom"]');pg.click('#sh [data-x]')
                pg.evaluate("document.querySelector('#wx').click()")
            if q('#next:not([disabled])'): pg.evaluate("document.querySelector('#next').click()")
            continue
        if st['a'] is not None:
            L=pg.query_selector_all('#ask .cs button')
            if isinstance(st['a'],dict): shot('ev_'+st['a']['h'][-9:]);ev.add('EV '+st['a']['h'][-9:]);L[n%len(L)].click()
            else:
                shot('ask_'+st['cid']+str(len(L)));r=pg.evaluate("(()=>{const m=__ek.rc.T.find(t=>t.me),l=Engine.legsOf(__ek.rc)[m.leg];return [l.d-m.km,m.run.E]})()");pl='all' if r[0]<1.6 else 'push' if r[1]>34+r[0]*1.2 and r[0]<8 else 'even'
                if n%7==0 and q('#ask [data-pl="shake"]'): pl='shake'
                elif n%4==0 and q('#ask [data-pl="follow"]') and r[0]>4: pl='follow'
                pg.click(f'#ask [data-pl="{pl}"]')
        elif st['m']=='race': pg.evaluate("document.querySelector('#sk')&&document.querySelector('#sk').click()")
    print(tag,'年',pg.evaluate("__ek.S.hist.map(h=>[h.y,h.iz||0,h.is||0,h.r||0,h.t?Engine.fmt(h.t):''].join('/')).join('  ')"),'評判',pg.evaluate("Math.round(__ek.S.rep)"),'部費',pg.evaluate("__ek.S.money"),'平均',pg.evaluate("Engine.fmt(__ek.S.me.roster.map(r=>r.spd).sort((a,b)=>a-b).slice(0,10).reduce((a,b)=>a+b)/10)"),'月初の疲れ',pg.evaluate("__st.f.slice(0,18).join(' ')"),'故障の延べ月数',pg.evaluate("__st.i"),'場面',len(ev));print(' エラー',errs[:3]);print(' ',sorted(ev)[:80] if tag.startswith('v') else '');b.close()
