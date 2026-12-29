# 画面を使わず S を直接読んで、4 月と 1 月の力の差、当日の条件を比べる
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':1200,'height':800})
    for sty in (0,1,2):
        pg.goto('file://'+__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','index.html'))+'');pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(300);pg.click(f'[data-sty="{sty}"]');pg.click('#go');pg.wait_for_timeout(100)
        A="(()=>{const f=t=>t.roster.map(r=>r.spd).sort((a,b)=>a-b).slice(0,10).reduce((a,b)=>a+b)/10;const g=(t,k)=>t.roster.slice().sort((a,b)=>a.spd-b.spd).slice(0,10).reduce((a,r)=>a+r[k],0)/10;const o=__ek.S.teams.map(f).sort((a,b)=>a-b);const m=__ek.S.me;return {me:f(m).toFixed(0),rank:o.filter(x=>x<f(m)).length+1,ai:[0,4,9,14,19].map(i=>o[i].toFixed(0)).join(' '),sta:g(m,'sta').toFixed(0),guts:g(m,'guts').toFixed(0),up:Math.max(...m.roster.map(r=>r.up)).toFixed(0),dn:Math.max(...m.roster.map(r=>r.dn)).toFixed(0),aista:(__ek.S.teams.reduce((a,t)=>a+g(t,'sta'),0)/24).toFixed(0),aiup:(__ek.S.teams.reduce((a,t)=>a+Math.max(...t.roster.map(r=>r.up)),0)/24).toFixed(0)}})()"
        print(sty,pg.evaluate(A))
        for i in range(400):
            if pg.evaluate("__ek.S.month")==13: break
            if pg.evaluate("!document.querySelector('#ov').hidden"):
                q=pg.query_selector('#sh [data-i]:not([disabled])') or pg.query_selector('#sh [data-x]');q.click();pg.wait_for_timeout(20);continue
            if pg.query_selector('#next:not([disabled])'):
                mo=pg.evaluate("__ek.S.month");m={4:'int',5:'dist',6:'int',7:'jog',8:'dist',9:'hill',10:'int',11:'jog',12:'rest'}[mo]
                pg.evaluate("m=>{if(!document.querySelector('[data-m]'))[...document.querySelectorAll('#rail button')][0].click();document.querySelector(`[data-m=${m}]`).click()}",m);pg.click('#next')
            pg.wait_for_timeout(150)
        print('  →',pg.evaluate(A))
    b.close()
