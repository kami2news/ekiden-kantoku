# いろいろな遊び方をまとめて試す。使い方: batch.py 条件.json 結果.json [同時に動かす数]
import sys,os,json,time
from multiprocessing import Pool
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));URL='file://'+os.path.join(HERE,'..','index.html')
def job(a):
    i,c=a;t=time.time()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=b.new_page(viewport={'width':1280,'height':800});er=[];pg.set_default_timeout(120000)
        pg.on('pageerror',lambda e:er.append(str(e)[:300]))
        pg.add_init_script("try{localStorage.setItem('ekiden-kantoku-opt',JSON.stringify({gfx:'2d',cam:'auto',reduce:true}))}catch(e){};window.requestAnimationFrame=()=>0;")
        pg.route('**/fonts.g*',lambda r:r.abort());pg.goto(URL);pg.add_script_tag(path=os.path.join(HERE,'bot.js'))
        pg.click(f"#df button:nth-child({c.get('diff',1)+1})");pg.click(f"[data-sty=\"{c.get('sty',0)}\"]");pg.click('#go')
        pg.evaluate("c=>{if(c.P.rng)Engine.R.s=c.P.rng;window.__b=Bot(c.P,c.years,c.sty,c.diff)}",{'P':c['P'],'years':c.get('years',5),'sty':c.get('sty',0),'diff':c.get('diff',1)})
        while time.time()-t<600 and not pg.evaluate("__b.run(4000)") and not er: pass
        r=pg.evaluate("__b.R");b.close()
    r.update(name=c['name'],sty=c.get('sty',0),diff=c.get('diff',1),errs=er[:3],sec=round(time.time()-t));return r
if __name__=='__main__':
    C=json.load(open(sys.argv[1]));out=[];n=int(sys.argv[3]) if len(sys.argv)>3 else 2
    with Pool(n) as po:
        for r in po.imap_unordered(job,list(enumerate(C))): out.append(r);json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False);print(len(out),'/',len(C),r['name'],r['sec'],'秒',[y.get('r') for y in r['years']],r['bad'][:2],r['errs'][:1],flush=True)
