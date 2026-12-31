# 前の版の記録の引き継ぎと、本大会の途中からの再開を確かめる。使い方: edge.py 前の版.html
import sys,os
from playwright.sync_api import sync_playwright
new='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']);c=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True);pg=c.new_page();errs=[];pg.set_default_timeout(8000)
    pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    OPT="localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))"
    def step(end):
        for _ in range(4000):
            s=pg.evaluate("({m:__ek.mode,mo:__ek.S.month,ph:__ek.S.phase,d:__ek.rc?__ek.rc.day:0,l:__ek.rc?__ek.rc.T.find(t=>t.me).leg:-1,cid:__ek.rc?__ek.rc.cid||'hakone':'',a:__ek.asked,o:!document.querySelector('#ov').hidden})")
            if end(s) or errs: return s
            pg.evaluate("""()=>{const q=s=>document.querySelector(s);if(!q('#ov').hidden){const x=q('#sp1')||q('#okk')||q('#mgo')||q('#sh [data-md="norm"]')||q('#sh [data-pl="even"]')||[...document.querySelectorAll('#sh [data-i]:not([disabled])')].find(b=>/結果だけ/.test(b.textContent))||q('#sh [data-i]:not([disabled])')||q('#sh [data-x]');x&&x.click();return}if(__ek.asked!=null){(q('#ask [data-pl="even"]')||q('#ask .cs button')).click();return}if(__ek.mode==='race'){const k=q('#sk');k&&k.click()}else{const n=q('#next');n&&!n.disabled&&n.click()}}""");pg.wait_for_timeout(4)
        return 'timeout',s
    def resume(tag):
        pg.goto(new);pg.wait_for_timeout(300);t=pg.inner_text('#start');pg.evaluate("[...document.querySelectorAll('#start button')].find(x=>/続き/.test(x.textContent)).click()");pg.wait_for_timeout(400);pg.screenshot(path=f'/tmp/edge_{tag}.png')
        r=pg.evaluate("({mo:__ek.S.month,ver:__ek.S.ver,leg:__ek.rc?__ek.rc.T.find(t=>t.me).leg:-1,nk:Object.keys(__ek.S.me.roster[0]).length,bad:JSON.stringify(__ek.S.me.roster).includes('null,')||Object.values(__ek.S.me.roster[0]).some(v=>typeof v==='number'&&isNaN(v))})");print(tag,r,errs[:3])
    if len(sys.argv)>1:
        for tag,cond in (('旧_9月',lambda s:s['mo']>=9 and not s['o']),('旧_3区',lambda s:s['m']=='race' and s['l']>=2 and not s['o'])):
            pg.goto('file://'+sys.argv[1]);pg.evaluate("localStorage.clear();"+OPT);pg.reload();pg.wait_for_timeout(300);pg.click('#go');print(step(cond));resume(tag);print(' 続けて年末まで',step(lambda s:s['mo']>=13 and s['m']=='season' and s['ph']=='spring'))
    pg.goto(new);pg.evaluate("localStorage.clear();"+OPT);pg.reload();pg.wait_for_timeout(300);pg.click('#go')
    print(step(lambda s:s['m']=='race' and s['cid']=='hakone' and s['d']==2 and s['l']>=6 and not s['o']));resume('新_7区');print(' 続けて',step(lambda s:s['ph']=='spring'));resume('新_春')
    print('エラー',errs[:4]);b.close()
