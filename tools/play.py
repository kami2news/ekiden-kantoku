import sys
from playwright.sync_api import sync_playwright
w,h,tag,years,style=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),int(sys.argv[5]) if len(sys.argv)>5 else 0
mob=w<920;G3='3d' in sys.argv
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if G3 else ['--no-sandbox'])
    c=b.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob,color_scheme=sys.argv[6] if len(sys.argv)>6 else 'light');pg=c.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
    pg.goto('file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','index.html'))+'');pg.wait_for_timeout(600);pg.evaluate("g=>{localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:g?'3d':'2d',cam:'auto'}))}",G3);pg.reload();pg.wait_for_timeout(9000 if G3 else 500)
    n=[0]
    def shot(x):
        n[0]+=1;pg.screenshot(path=f'/tmp/{tag}_{n[0]:02d}_{x}.png')
    seen=set()
    def once(x):
        if x not in seen: seen.add(x);shot(x)
    once('start');pg.click(f'[data-sty="{style}"]');pg.click('#go');pg.wait_for_timeout(500);once('intro')
    ov=lambda:pg.evaluate("!document.querySelector('#ov').hidden")
    for i in range(1500*years):
        st=pg.evaluate("({m:__ek.mode,mo:__ek.S&&__ek.S.month,y:__ek.S&&__ek.S.year,ph:__ek.S&&__ek.S.phase,a:__ek.asked,leg:__ek.rc?__ek.rc.T.find(t=>t.me).leg:-1})")
        if st['y'] and st['y']>years: break
        if ov():
            h2=pg.evaluate("(document.querySelector('#sh h2')||{}).textContent||''")
            k='sheet_'+(str(st['ph']) if st['ph'] else 'm'+str(st['mo']))+(str(st['leg']))+h2[:4].replace('/','').replace(' ','')
            if st['y']==1 and len(seen)<99: once(k)
            if pg.query_selector('#sh #sp1'):
                for e in range(9):
                    q=pg.query_selector('#sh [data-c][aria-pressed="false"]:not([disabled])')
                    if not q: break
                    q.click()
                once('spring2');pg.click('#sp1')
            elif pg.query_selector('#okk'): pg.click('#okk')
            elif pg.query_selector('#sh [data-pl="even"]'): pg.click('#sh [data-pl="even"]')
            elif pg.query_selector('#sh [data-i]:not([disabled])'): pg.click('#sh [data-i]:not([disabled])')
            elif pg.query_selector('#sh [data-x]'): pg.click('#sh [data-x]')
            pg.wait_for_timeout(30);continue
        if st['m']=='season':
            if pg.query_selector('#next:not([disabled])'):
                if st['y']==1 and st['mo'] in(4,8,11):
                    pg.wait_for_timeout(300);once('season%d'%st['mo'])
                    if st['mo']==4:
                        for t in ('train','men','cup','log','gear'):
                            pg.evaluate("t=>{const b=[...document.querySelectorAll('#rail button')].find(x=>x.dataset.t===t);if(b.getAttribute('aria-pressed')!=='true')b.click()}",t);pg.wait_for_timeout(150);once('win_'+t)
                        pg.evaluate("document.querySelector('#wx').click()")
                menu={4:'int',5:'dist',6:'int',7:'jog',8:'dist',9:'hill',10:'int',11:'jog',12:'rest'}.get(st['mo'])
                if menu:
                    pg.evaluate("m=>{const r=[...document.querySelectorAll('#rail button')].find(x=>x.dataset.t==='train');if(r.getAttribute('aria-pressed')!=='true')r.click();document.querySelector(`[data-m=${m}]`).click();}",menu)
                pg.click('#next2') if pg.is_visible('#next2') else pg.click('#next')
            pg.wait_for_timeout(200);continue
        if st['a'] is not None:
            if st['y']==1: once('ask%d'%st['leg'])
            left=pg.evaluate("(()=>{const t=__ek.rc.T.find(t=>t.me);return [21.4,t.km,t.run.E]})()")
            a=st['a'];pl='all' if a>19.5 else 'push' if a==15 and left[2]>38 else 'even'
            pg.click(f'#ask [data-pl="{pl}"]')
            if st['y']==1 and st['leg'] in (0,2,4,5,7) and a==5: pg.wait_for_timeout(1500);once('run%d'%st['leg'])
        elif st['m']=='race':
            if st['y']==1 and st['leg']==0 and 'packrun' not in seen: pg.wait_for_timeout(1800);once('packrun')
            pg.evaluate("document.querySelector('#sk')&&document.querySelector('#sk').click()")
            if st['y']==1 and st['leg']==1 and 'hand' not in seen: pg.wait_for_timeout(500);once('hand')
            pg.wait_for_timeout(60)
    print('hist',pg.evaluate("__ek.S.hist.map(h=>[h.y,h.a,h.b,h.r,h.t&&Engine.fmt(h.t)])"),'rep',pg.evaluate("__ek.S.rep"),'avg',pg.evaluate("Engine.fmt(__ek.S.me.roster.map(r=>r.spd).sort((a,b)=>a-b).slice(0,10).reduce((a,b)=>a+b)/10)"))
    print('ls',pg.evaluate("Object.entries(localStorage).map(([k,v])=>[k,v.length])"));print('errs',errs[:6]);b.close()
