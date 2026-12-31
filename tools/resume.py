# 新しい場面（マーク選び・朝の並び・復路の朝・卒業式）で閉じても、続きから再開できるか
from playwright.sync_api import sync_playwright
import os
U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
PLAY="""()=>{const q=s=>document.querySelector(s);if(!q('#ov').hidden){const x=q('#sp1')||q('#okk')||q('#mgo')||q('#sh [data-md="norm"]')||q('#sh [data-i]:not([disabled])')||q('#sh [data-x]');x&&x.click();return}if(__ek.asked!=null){(q('#ask [data-pl="even"]')||q('#ask .cs button')).click();return}if(__ek.mode==='race'){const k=q('#sk');k&&k.click()}else{const n=q('#next');n&&!n.disabled&&n.click()}}"""
T="()=>document.querySelector('#ov').hidden?'':(document.querySelector('#sh h2,#sh h3')||{textContent:'（見出しなし）'}).textContent.replace(/\\u00a0/g,' ')"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':800});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)[:200]));g.set_default_timeout(20000)
    g.goto(U);g.evaluate("localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))");g.reload();g.click('#go')
    for want in ['どの大学をマークするか','当日の変更を決める','復路はどの大学をマークするか','寮を出る','今年の目標を決める']:
        for i in range(6000):
            if want in g.evaluate(T) or er: break
            g.evaluate(PLAY)
        a=g.evaluate(T);g.reload();g.wait_for_timeout(200);g.evaluate("[...document.querySelectorAll('#start button')].find(x=>/続き/.test(x.textContent)).click()");g.wait_for_timeout(300);z=g.evaluate(T);print('一致' if a==z else '違う',a,'→',z,er)
    g.evaluate(PLAY);g.evaluate(PLAY)
    for i in range(3): g.evaluate(PLAY)
    for i in range(40):
        if not g.evaluate(T): break
        g.evaluate(PLAY)
    g.evaluate("[...document.querySelectorAll('#rail button')].find(x=>/記録/.test(x.textContent)).click()");g.evaluate("[...document.querySelectorAll('#lt button')].find(x=>/新聞/.test(x.textContent)).click()");g.wait_for_timeout(200);g.screenshot(path='/tmp/news.png');print(er);b.close()
