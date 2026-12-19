const { Sim } = await import('./demo-rules-round12.mjs');
const st=(m)=>({id:9,seal:'corona',cols:Array(6).fill(0),metals:m,cycled:0});
const mk=(m,ringM)=>{const s=Sim.make({zone:0,machine:5,warmth:9,front:9,draw:[1,2,3,4,5],discard:[],rng:12345}); s.stones[9]=st(m); if(ringM)ringM.forEach((x,i)=>s.m[i]=x); return s;};
for(const [n,m] of [['6 metals on it',[0,0,0,0,0,0]],['4 metals on it',[0,0,0,0,-1,-1]],['no metal on it',Array(6).fill(-1)]]){const s=mk(m); const r=Sim.apply(s,{type:'burn',rot:0}); const v=r.events.find(e=>e.t==='VEINED'); const p=Sim.preview(s,{type:'burn',rot:0}); console.log('Burn a Corona,',n,'→ Vein promised',p.fx.amount,', dropped',v?v.drops.length:0);}
// gold power
for(const g of [0,1,2,3,6]) for(const a of [1,2]){const s=Sim.make({warmth:0}); Sim.HEART.forEach((c,i)=>{s.e[c]=0;s.m[c]=i<g?3:0}); s.table=[[1,1,1],[1,1,1],[1,1,1],[a,a,a]]; console.log('Corona in the Heart,',g,'Gold',['','Mid','High'][a],'rest Lead:',Sim.bestSeal(s).radiance);}
// drift truth
for(const [M,H] of [[8,5],[6,5],[5,5],[3,9]]){const s=Sim.make({machine:M,warmth:H,front:1,draw:[2,3,4,5],turn:1}); const r=Sim.apply(s,{type:'pass'}).state; console.log(`Machine ${M}, Heart ${H}, closed, Pass → Machine ${r.machine}, Heart ${r.warmth}`);}
