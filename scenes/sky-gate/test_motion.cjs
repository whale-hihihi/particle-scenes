// Run with Node. These checks refer to this render, not a measurement of the event.
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const assert=require("node:assert/strict");
const ctx={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"src","world.js"),"utf8")+
  "\nthis.show={beads,drops,findHead,sparks,clouds,STEP,water,g,fly};",ctx);
const {beads,drops,findHead,sparks,clouds,STEP,water,g,fly}=ctx.show;
assert(beads.length/8===312);
assert(drops.every((d,i)=>i===0||d.birth>=drops[i-1].birth));
let lowest=Infinity,peak=0;
for(const d of drops){
 const {trace,ttl,birth}=d;
 for(let i=1;i<trace.length;i++){
   assert(trace[i].every(Number.isFinite));
   assert(trace[i][1]<trace[i-1][1]);
   lowest=Math.min(lowest,trace[i][1]);
 }
 const row=[];
 for(let i=0;i<=6;i++)row.push(findHead(d,birth+i*.5)[1]);
 const stepFall=row.slice(1).map((y,i)=>row[i]-y);
 assert(stepFall.every((n,i)=>i===0||n>stepFall[i-1]));
 if(d.hero)console.log("Tracked drop: successive half-second falls",stepFall.map(d=>+d.toFixed(3)));
}
for(let i=0;i<32*120;i++)peak=Math.max(peak,drops.filter(d=>i*STEP>=d.birth-.10&&i*STEP<=d.birth+d.ttl).length);
assert(peak<=32);
assert(lowest>water);
assert(sparks.every(Number.isFinite)&&clouds.every(Number.isFinite));
let p=[0,10,0],v=[0,0,0];
for(let i=0;i<120;i++)[p,v]=fly(p,v,i*STEP,0,STEP);
assert(Math.abs(p[1]-(10-.5*g))<1e-8);
console.log("Motion checks passed",{drops:drops.length,sparks:sparks.length/12,peakLights:peak,lowest,water});
