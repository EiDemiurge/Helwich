import { readFileSync } from 'node:fs'; import * as A from './demo-adapter.mjs'; const { Sim } = await import('./demo-rules-round12.mjs');
const T = JSON.parse(readFileSync(new URL('./traces.json', import.meta.url),'utf8')); let n=0,two=0,leak=0,one=0,of=0,fr=0,bonus=0,warmUp=0,clTurns=0;
let miss=0,missNoLoss=0,rst=0,emptyRot=0,rot=0;
for (const t of T.digest) { let s=A.newNight(t.seed); for (const [cmd] of t.steps) {
  if (cmd.type==='freeze'&&cmd.choice!=='empty') { n++; const c=Sim.zoneSeals(s,4).map(k=>k), R=Sim.freezeRange(s), b=Sim.bestSeal(s); if (R.n>1){ // can another seal be best?
      const lo=R.lo; const alive=Sim.zoneSeals(s,4).length; const rows=[...'']; }
    if (R.best.seal+R.best.slots!==b.seal+b.slots) leak++; }
  if (cmd.type==='rotate'&&s.zone<4){rot++; if([0,1,2,3,4,5].every(i=>s.e[s.zone*6+i]<0&&s.m[s.zone*6+i]<0))emptyRot++;}
  if (s.phase==='pick'){of++; if(s.offers.length===1)one++;}
  if (s.phase==='play'&&['cycle','burn','pass'].includes(cmd.type)&&!s.open){clTurns++; if(s.machine>=s.warmth)warmUp++;}
  const r=A.applyCommand(s,cmd); for(const e of r.events) if(e.t==='MISSED'){miss++;} s=r.state; } }
console.log({freezes:n,previewNamesAnotherSealThanFrozen:leak,offers:of,single:one,misses:miss,rot,emptyRot,closedTurns:clTurns,closedWithMachineAsHot:warmUp});
