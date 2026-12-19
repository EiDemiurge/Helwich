import asyncio,json,os,sys
# python panel-soak.py <path to the demo's index.html> [path to Chrome]
from playwright.async_api import async_playwright
PAGE=os.path.abspath(sys.argv[1]); CHROME=sys.argv[2] if len(sys.argv)>2 else None
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1600,'height':1000}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.route('**/fonts.g*',lambda r:r.abort())
    await pg.goto('file://'+PAGE+'#night',wait_until='domcontentloaded'); await pg.wait_for_timeout(2000)
    r=await pg.evaluate('''async()=>{FAST=true; const out={nights:0,cmds:0,nowWrong:0,nowSeen:0,sealLeak:0,freezes:0,ends:{},ii:0,ess:0,offers1:0,offers:0,err:null,twoPurge:0,stillOn:[]};
      const rnd=n=>Math.random()*n|0;
      for(let k=0;k<40;k++){ document.getElementById('nsel').value='night'; document.getElementById('nsel').onchange({target:{value:'night'}}); await new Promise(r=>setTimeout(r,5)); out.nights++;
        for(let i=0;i<220&&S.phase!=='over';i++){
          if(S.phase==='pick'){out.offers++; if(S.offers.length===1)out.offers1++; await act({type:'pick',i:rnd(S.offers.length)}); out.cmds++; continue;}
          const t=document.getElementById('hh').textContent.match(/\\(now ([−\\d]+)\\)/); if(t&&!pv){out.nowSeen++; if(+t[1].replace('−','-')!==S.machine)out.nowWrong++;}
          if(S.zone<4&&Sim.purgeOptions(S,S.zone).length>1)out.twoPurge++;
          const c=[]; for(let z=0;z<5;z++)c.push({type:'move',to:z}); for(const d of[-1,1])c.push({type:'rotate',dir:d}); if(S.zone<4)for(const o of Sim.purgeOptions(S,S.zone))c.push({type:'purge',cols:o.cols},{type:'purge',cols:o.cols});
          for(let q=0;q<6;q++)c.push({type:'cycle',rot:q}); for(let q=0;q<2;q++)c.push({type:'burn',rot:q}); c.push({type:'pass'});
          if(S.zone===4&&S.warmth<=0){const R=Sim.freezeRange(S); if(R){const b=Sim.bestSeal(S); out.freezes++; if(R.best.seal+R.best.slots!==b.seal+b.slots)out.sealLeak++; c.length=0; } c.push({type:'freeze',choice:R?'sacrifice':'empty'});}
          else if(S.warmth<=0&&S.machine>0)c.push(...Array(12).fill({type:'move',to:4}));
          const ok=c.filter(x=>!Sim.blocked(S,x)); const x=ok[rnd(ok.length)];
          if(x.type==='freeze'&&x.choice!=='empty'){const pr=act(x); for(let w=0;w<60;w++){await new Promise(r=>setTimeout(r,2)); if(document.getElementById('choice').className==='on'){document.getElementById('sac').click();break;}} await pr;}
          else await act(x);
          out.cmds++;
          if(JSON.stringify(V.e)!==JSON.stringify(S.e)||JSON.stringify(V.m)!==JSON.stringify(S.m)){out.err='view differs after '+x.type;return out;}
        }
        out.ends[S.end]=(out.ends[S.end]||0)+1; S.e.forEach((e,c)=>{if(e>=0){out.ess++; if(S.t[c])out.ii++}});
      } return out;}''')
    print(json.dumps(r,indent=1)); print(errs[:5]); await b.close()
asyncio.run(main())
