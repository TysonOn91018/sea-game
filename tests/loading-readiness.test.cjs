const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function setup(){
 let now=0,next=0;const timers=new Map(),events=new Map();
 const classes=()=>{const values=new Set();return {add:v=>values.add(v),remove:v=>values.delete(v),contains:v=>values.has(v)}};
 const label={textContent:''},retry={hidden:true},overlay={classList:classes(),hidden:false,setAttribute(){},querySelector:s=>s==='button'?retry:label,contains:()=>false};
 const body={tagName:'BODY',namespaceURI:'http://www.w3.org/1999/xhtml',isConnected:true,closest:()=>null,getBoundingClientRect:()=>({width:100,height:100,bottom:100,top:0,left:0,right:100}),querySelectorAll:()=>[],append(){}};
 const html={classList:classes()};
 const document={body,documentElement:html,currentScript:{src:'https://site.test/loading.js'},createElement:()=>overlay,readyState:'complete',fonts:{ready:Promise.resolve(),status:'loaded'},addEventListener(){}};
 const window={addEventListener:(name,fn)=>events.set(name,fn)};
 const context={window,document,location:{href:'https://site.test/',reload(){}},URL,Promise,Set,Map,Error,Image:class{},MutationObserver:class{observe(){}},performance:{now:()=>now},innerHeight:100,innerWidth:100,getComputedStyle:()=>({display:'block'}),requestAnimationFrame:fn=>{fn();return 1},setTimeout:(fn,delay)=>{const id=++next;timers.set(id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(fs.readFileSync(require.resolve('../loading.js'),'utf8'),context);
 async function flush(){for(let i=0;i<20;i++)await Promise.resolve();}
 async function advance(ms){now+=ms;for(let loop=0;loop<20;loop++){await flush();const due=[...timers].filter(([,t])=>t.at<=now);if(!due.length)break;for(const [id,t]of due){timers.delete(id);t.fn();}}await flush();}
 return {api:window.SeaLoading,overlay,retry,covered:()=>html.classList.contains('sea-is-loading'),flush,advance};
}
test('keeps the scene covered until explicit readiness completes',async()=>{
 const s=setup();await s.advance(1000);const done=s.api.hold();await s.advance(10000);assert.equal(s.covered(),true);done();await s.flush();await s.advance(500);assert.equal(s.covered(),false);
});
test('timeout shows retry and never silently exposes unfinished content',async()=>{
 const s=setup();await s.advance(1000);s.api.hold();await s.advance(31000);assert.equal(s.covered(),true);assert.equal(s.retry.hidden,false);await s.advance(100000);assert.equal(s.covered(),true);
});
test('late completion after timeout cannot expose the failed scene',async()=>{
 const s=setup();await s.advance(1000);const done=s.api.hold();await s.advance(31000);done();await s.advance(1000);assert.equal(s.covered(),true);assert.equal(s.retry.hidden,false);
});
test('retry can recover a failed task and reveal the completed scene',async()=>{
 const s=setup();await s.advance(1000);let attempts=0;s.api.task(()=>{if(++attempts===1)throw Error('offline');});await s.flush();assert.equal(s.retry.hidden,false);s.retry.onclick();await s.flush();await s.advance(500);assert.equal(attempts,2);assert.equal(s.covered(),false);
});
test('a superseded timed-out attempt cannot complete its replacement',async()=>{
 const s=setup();await s.advance(1000);let first,second,count=0;s.api.task(()=>new Promise(resolve=>{if(++count===1)first=resolve;else second=resolve;}));await s.flush();await s.advance(31000);s.retry.onclick();await s.flush();first();await s.advance(1000);assert.equal(s.covered(),true);second();await s.flush();await s.advance(500);assert.equal(s.covered(),false);
});
test('initial load and repeated rendering do not open a loading screen',async()=>{
 const s=setup();assert.equal(s.covered(),false);s.api.enter('apple:construction:1');await s.advance(1000);s.api.enter('apple:construction:1');await s.advance(1000);assert.equal(s.covered(),false);
});
test('only a different game scene opens the loading screen',async()=>{
 const s=setup();s.api.enter('apple:construction:1');s.api.enter('apple:operation:1');assert.equal(s.covered(),true);await s.flush();await s.flush();await s.advance(1000);assert.equal(s.covered(),false);
});
