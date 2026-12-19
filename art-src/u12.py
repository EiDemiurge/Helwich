import asyncio,json
from playwright.async_api import async_playwright
TUT="""async(p)=>0"""
async def tut(b,d):
    pg=await b.new_page(viewport=dict(width=1600,height=1010)); pg.on('pageerror',lambda e:print(d,'ERR',e)); await pg.goto(f'file:///home/claude/d/{d}/index.html',wait_until='commit'); await pg.wait_for_timeout(2600); out=[]
    for k in range(120):
        if await pg.evaluate("!document.getElementById('film').hidden"): await pg.evaluate("document.getElementById('film').click()"); await pg.wait_for_timeout(420)
        out.append(await pg.evaluate("JSON.stringify([S.e,S.m,S.machine,S.warmth,S.glow,S.light,S.zone])"))
        if d=='pub12' and k in (6,20,34,48,60,72): await pg.screenshot(path=f'T{k}.png')
        if await pg.evaluate("document.getElementById('tnext').textContent")=='Again': break
        await pg.evaluate("document.getElementById('tnext').click()"); await pg.wait_for_timeout(1150)
    if d=='pub12': print('tut has t',await pg.evaluate("[!!S.t,S.flat]"))
    await pg.close(); return out
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        A,B=await asyncio.gather(tut(b,'pub11'),tut(b,'pub12')); print('tutorial steps',len(A),len(B),'last equal',A[-1]==B[-1],'first diff',next((i for i,(x,y) in enumerate(zip(A,B)) if x!=y),None))
        pg=await b.new_page(viewport=dict(width=1600,height=1010)); pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('file:///home/claude/d/pub12/index.html',wait_until='commit'); await pg.wait_for_timeout(2500); await pg.click('#tskip'); await pg.wait_for_timeout(1300)
        print('rules',await pg.evaluate("""()=>{const s=Sim.make({});const o=[];const L=(c,x)=>o.push(Sim.layOn(s,c,x)+':'+s.e[c]+s.t[c]);L(0,0);L(0,1);L(0,1);L(0,0);L(0,1);s.zone=0;
          const r=Sim.apply({...s,front:1,draw:[2,3]},{type:'rotate',dir:1}).state;o.push('turn '+r.e.slice(0,6)+'/'+r.t.slice(0,6));
          s.e[0]=0;s.t[0]=1;s.e[3]=0;s.t[3]=0;s.zone=0;const k=Object.values(s.stones).find(x=>x.seal==='opposite'&&x.cols[0]===0);o.push('mixed tiers match '+Sim.matchAt(s,k,0,0).cols);return o}"""))
        print('nights',await pg.evaluate("""async()=>{FAST=true;let n=0,ends={},two=0,best=0;for(let g=0;g<40;g++){load('night');attract=0;for(let k=0;k<160&&S.phase!=='over';k++){const C=S.phase==='pick'?S.offers.map((_,i)=>({type:'pick',i})):[...[0,1,2,3,4].map(to=>({type:'move',to})),{type:'rotate',dir:1},{type:'rotate',dir:-1},{type:'open'},...[0,1,2,3,4,5].flatMap(r=>[{type:'cycle',rot:r},{type:'burn',rot:r}]),{type:'pass'},...(Sim.bestSeal(S)?['sacrifice']:['empty']).map(choice=>({type:'freeze',choice})),...Sim.purgeOptions(S,S.zone).map(o=>({type:'purge',cols:o.cols}))].filter(c=>!Sim.blocked(S,c));const c=C[Math.random()*C.length|0];const b=S;S=Sim.apply(S,c).state;n++;two=Math.max(two,S.t.filter((q,i)=>q&&S.e[i]>=0).length);
          if(c.type==='rotate'&&b.t.filter((q,i)=>q&&b.e[i]>=0).length!==S.t.filter((q,i)=>q&&S.e[i]>=0).length)return 'tiers lost in a turn';if(S.walkers.length!==3||new Set(S.walkers.map(w=>w.ring)).size!==3)return 'walkers broken'}ends[S.end]=(ends[S.end]||0)+1;best=Math.max(best,S.light)}load('night');return JSON.stringify([n,ends,'most II',two])}"""))
        # real panel: animated commands, view and state agree
        print('view',await pg.evaluate("""async()=>{FAST=true;let n=0;for(let g=0;g<3;g++){load('night');await new Promise(r=>setTimeout(r,80));attract=0;for(let k=0;k<30&&S.phase!=='over';k++){const C=S.phase==='pick'?[{type:'pick',i:0}]:[{type:'move',to:(S.zone+1)%4},{type:'rotate',dir:1},{type:'cycle',rot:k%6},{type:'cycle',rot:(k+2)%6},{type:'cycle',rot:(k+4)%6},{type:'pass'}].filter(c=>!Sim.blocked(S,c));const c=C[Math.random()*C.length|0];await act(c);while(busy)await new Promise(r=>setTimeout(r,10));n++;if(S.phase==='play'){const bad=S.e.findIndex((e,i)=>e!==V.e[i]||(e>=0&&!!S.t[i]!==!!V.t[i]));if(bad>=0)return 'view differs at '+bad+' after '+JSON.stringify(c);const bt=NODE.findIndex((q,i)=>(q.tx.style.display!=='none')!==(S.e[i]>=0&&!!S.t[i]));if(bt>=0)return 'texture differs '+bt+JSON.stringify(c)}}}FAST=false;return n+' commands agree'}"""))
        await pg.evaluate("load('night')"); await pg.wait_for_timeout(500); await pg.click('#i-hint'); print('hints off',await pg.evaluate("[getComputedStyle(document.getElementById('why')).display,localStorage.getItem('helwich-hints')]")); await pg.click('#i-hint')
        k=await pg.evaluate("JSON.stringify(S.walkers)"); await pg.click('#b-pass'); await pg.wait_for_timeout(2500); await pg.click('#i-menu'); await pg.click('[data-m=same]'); await pg.wait_for_timeout(900); print('same night',k==await pg.evaluate("JSON.stringify(S.walkers)")); await pg.click('#i-menu'); await pg.click('[data-m=tut]'); await pg.wait_for_timeout(1200); print('tutorial back',await pg.evaluate("stage.classList.contains('tut')"))
        await b.close()
asyncio.run(main())
