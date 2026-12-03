const {test}=require('node:test'),assert=require('node:assert/strict');
const {sample,apply,mount}=require('../sky-clock.js');
const at=(h,m=0,s=0)=>new Date(2026,11,3,h,m,s);
test('local morning, noon and evening move the sun left to right in an arc',()=>{
 const morning=sample(at(6)),noon=sample(at(12)),evening=sample(at(17,59));
 assert(morning.day&&noon.day&&evening.day);assert(morning.x<noon.x&&noon.x<evening.x);assert(noon.y<morning.y&&noon.y<evening.y);
 assert.equal(noon.top,'#8fd5f0');assert.equal(noon.daylight,1);
});
test('night and sunrise boundary select the correct celestial body',()=>{
 assert.equal(sample(at(5,59)).day,false);assert.equal(sample(at(6)).day,true);
 assert.equal(sample(at(18)).day,false);assert.equal(sample(at(22)).night,1);
 assert.equal(sample(at(0)).day,false);assert.equal(sample(at(0)).top,'#111d3d');
});
test('minutes change position and sky colors smoothly; midnight colors stay continuous',()=>{
 const a=sample(at(17,1)),b=sample(at(17,2));assert(b.x>a.x);assert.notEqual(a.top,b.top);
 const end=sample(at(23,59,59)),start=sample(at(0));assert.equal(end.top,start.top);assert.equal(end.horizon,start.horizon);
});
test('all daily positions and colors are finite and remain within the artwork',()=>{
 for(let minute=0;minute<1440;minute++){
  const x=sample(at(Math.floor(minute/60),minute%60));assert(x.x>=90&&x.x<=1350);assert(x.y>0&&x.y<167);assert(x.daylight>=0&&x.daylight<=1);assert.match(x.top,/^#[0-9a-f]{6}$/);
 }
});
function fake(){
 const nodes=new Map(),listeners={},events={},timers=new Map();let id=0;
 const doc={hidden:false,documentElement:{style:{setProperty(){}}},getElementById:key=>{if(!nodes.has(key))nodes.set(key,{attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v}});return nodes.get(key)},addEventListener:(k,v)=>listeners[k]=v,removeEventListener:k=>delete listeners[k]};
 const win={setInterval:(fn,delay)=>{timers.set(++id,{fn,delay});return id},clearInterval:id=>timers.delete(id),addEventListener:(k,v)=>events[k]=v,removeEventListener:k=>delete events[k]};
 return {doc,win,nodes,listeners,events,timers};
}
test('night rendering shows the moon and stars without a second visible sun',()=>{
 const a=fake();apply(sample(at(22)),a.doc);assert.equal(a.nodes.get('clockSun').style.opacity,'0');assert.equal(a.nodes.get('clockMoon').style.opacity,'1');assert(Number(a.nodes.get('clockStars').style.opacity)>0);
});
test('clock pauses while hidden, catches up on resume and cleans up its timer',()=>{
 const a=fake();let now=at(12);const dispose=mount(a.doc,a.win,()=>now);assert.equal(a.timers.size,1);assert.equal([...a.timers.values()][0].delay,30000);
 a.doc.hidden=true;a.listeners.visibilitychange();assert.equal(a.timers.size,0);
 now=at(22);a.doc.hidden=false;a.listeners.visibilitychange();assert.equal(a.timers.size,1);assert.equal(a.nodes.get('clockMoon').style.opacity,'1');
 a.events.pageshow();assert.equal(a.timers.size,1);a.events.pagehide();assert.equal(a.timers.size,0);dispose();assert.equal(Object.keys(a.listeners).length,0);
});
