const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../factory-sync.js'),'utf8');
const KEY='sea-game-cloud-outbox-v1';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function create({online=true,configured=true,publish=async()=>{}}={}){
 const storage=new Map(),events={},timers=new Map(),requests=[];let timerId=0;
 const context={console,JSON,Math,navigator:{onLine:online},document:{hidden:false,addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},state:{phase:'construction',stage:1},farmStage:()=>context.state.stage,setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),window:{factoryCloud:{configured,publish:async job=>{requests.push(job);await publish(job)}},addEventListener:(name,fn)=>events[name]=fn}};
 vm.createContext(context);vm.runInContext(source,context);
 return {context,storage,events,timers,requests,job:()=>JSON.parse(storage.get(KEY)||'null'),report:()=>context.window.reportFactoryToDisplay()};
}
test('direct game needs no room or registration; only completed factories publish',async()=>{
 const a=create();a.report();assert.equal(a.requests.length,0);
 a.context.state.phase='ready';a.report();await settle();assert.equal(a.requests.length,1);assert.equal(a.requests[0].stage,1);assert.equal(a.job(),null);
});
test('offline upgrades coalesce and recover online',async()=>{
 const a=create({online:false});a.context.state.phase='ready';a.report();a.context.state.stage=3;a.report();
 assert.equal(a.job().stage,3);assert.equal(a.requests.length,0);
 a.context.navigator.onLine=true;a.events.online();await settle();assert.equal(a.requests.length,1);assert.equal(a.job(),null);
});
test('in-flight completion never erases a newer upgrade',async()=>{
 let release;let calls=0;const a=create({publish:()=>++calls===1?new Promise(resolve=>release=resolve):Promise.resolve()});
 a.context.state.phase='ready';a.report();a.context.state.stage=2;a.report();release();await settle();
 assert.deepEqual(a.requests.map(x=>x.stage),[1,2]);assert.equal(a.job(),null);
});
test('cloud errors preserve pending work and retry',async()=>{
 const a=create({publish:async()=>{throw Error('offline')}});a.context.state.phase='ready';a.report();await settle();
 assert.equal(a.job().stage,1);assert([...a.timers.values()].some(x=>x.ms===5000));assert.equal(a.context.window.factoryWorldSync.getSummary().error,'offline');
});
test('missing configuration preserves builds without repeated network calls',async()=>{
 const a=create({configured:false});a.context.state.phase='ready';a.report();await settle();assert.equal(a.requests.length,0);assert.equal(a.job().stage,1);assert.equal(a.timers.size,0);
});
test('changing a name updates pending completed work without losing its stage',async()=>{
 const a=create({online:false});a.context.state.phase='ready';a.context.state.stage=3;a.report();
 a.context.state.phase='construction';a.storage.set('sea-game-world-name','小海');a.events['factory-player-name-changed']();
 assert.equal(a.job().name,'小海');assert.equal(a.job().stage,3);assert.equal(a.job().renameOnly,undefined);
});
test('naming an unbuilt factory sends rename-only work',async()=>{
 const a=create({online:false});a.storage.set('sea-game-world-name','小海');a.events['factory-player-name-changed']();assert.equal(a.job().renameOnly,true);
});
test('same-name same-stage rebuild publishes again, but the same completion is not replayed',async()=>{
 const a=create();a.storage.set('sea-game-world-name','小海');a.context.state.phase='ready';
 a.report();await settle();const first=a.requests[0].completionId;assert(first);
 a.report();await settle();assert.equal(a.requests.length,1);
 a.context.state.worldFactoryId=null;a.report();await settle();assert.equal(a.requests.length,2);assert.notEqual(a.requests[1].completionId,first);
});
test('stage upgrade has its own completion marker and a retry preserves it',async()=>{
 const a=create({online:false});a.context.state.phase='ready';a.report();const first=a.job().completionId;
 a.context.state.stage=2;a.report();const upgrade=a.job().completionId;assert.notEqual(first,upgrade);
 a.context.navigator.onLine=true;a.events.online();await settle();assert.equal(a.requests[0].completionId,upgrade);assert.equal(a.job(),null);
});

test('native milk controller controls completion and level independently of apple state',async()=>{
 const a=create();let progress={complete:false,stage:1};
 a.context.window.getFactoryDisplayProgress=()=>progress;
 a.context.state.phase='operation';a.report();assert.equal(a.requests.length,0);
 progress={complete:true,stage:2};a.context.state.phase='construction';a.report();await settle();
 assert.equal(a.requests.length,1);assert.equal(a.requests[0].stage,2);
});
