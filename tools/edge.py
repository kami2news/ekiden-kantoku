from playwright.sync_api import sync_playwright
U='file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','index.html'))+''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for diff in (0,1,2):
        c=b.new_context(viewport={'width':1100,'height':760});pg=c.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('console',lambda m:er.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
        pg.goto(U);pg.wait_for_timeout(300);pg.click(f'#df button:nth-child({diff+1})');pg.click(f'[data-sty="{1 if diff==1 else 0}"]');pg.click('#go')
        if diff==1: pg.evaluate("__ek.S.me.roster.forEach(r=>r.spd+=60)")
        res=False;tr=0;ks=0
        for i in range(2500):
            st=pg.evaluate("({m:__ek.mode,mo:__ek.S&&__ek.S.month,y:__ek.S&&__ek.S.year,a:__ek.asked,leg:__ek.rc?__ek.rc.T.find(t=>t.me).leg:-1})")
            if st['y'] and st['y']>1: break
            if st['leg']==3 and not res:
                res=True;before=pg.evaluate("__ek.rc.T.find(t=>t.me).legT.map(Math.round)");pg.reload();pg.wait_for_timeout(300);pg.click('#cont');pg.wait_for_timeout(200);print('再開',before==pg.evaluate("__ek.rc.T.find(t=>t.me).legT.map(Math.round)"),pg.evaluate("document.querySelector('#sh h2').textContent"));continue
            if pg.evaluate("!document.querySelector('#ov').hidden"):
                q=pg.query_selector('#sp1') or pg.query_selector('#okk') or pg.query_selector('#sh [data-pl="even"]') or pg.query_selector('#sh [data-i]:not([disabled])') or pg.query_selector('#sh [data-x]');q.click();pg.wait_for_timeout(20);continue
            if st['a'] is not None:
                if pg.query_selector('#sh1:not([disabled])') and st['a']==5: pg.click('#sh1')
                pg.click('#ask [data-pl="even"]')
            elif st['m']=='race':
                if diff==0 and st['leg']==1: pg.evaluate("document.querySelector('#au').getAttribute('aria-pressed')!=='true'&&document.querySelector('#au').click()")
                pg.evaluate("document.querySelector('#sk')&&document.querySelector('#sk').click()");pg.wait_for_timeout(50)
            elif pg.query_selector('#next:not([disabled])'): pg.click('#next')
            else: pg.wait_for_timeout(100)
        print(diff,pg.evaluate("__ek.S.hist"),'inj/log',pg.evaluate("__ek.S.log.filter(l=>l.t.includes('痛めた')).length"),er[:3]);c.close()
    b.close()
