const test=require('node:test'),assert=require('node:assert/strict'),{create}=require('../outing-public.js');
test('public feed uses cloud records and receives additions, edits and removals',async()=>{
 let handlers,released=0;const seen=[],feed=create(async h=>{handlers=h;return()=>released++},s=>seen.push(s));
 await feed.start();handlers.initial([{id:'one',name:'海',stage:1,type:'apple'},{id:'invalid',name:'bad',stage:8}]);assert.equal(feed.snapshot().factories.length,1);
 handlers.event('factory_created',{id:'two',name:'波',stage:2,type:'juice'});handlers.event('factory_updated',{id:'one',name:'海',stage:3,type:'computer'});assert.equal(feed.snapshot().factories[0].stage,3);handlers.remove('two');assert.equal(feed.snapshot().factories.length,1);
 feed.stop();assert.equal(released,1);handlers.event('factory_created',{id:'late',name:'遅',stage:1});assert.equal(feed.snapshot().factories.length,1);
});
test('switching to private view releases a late cloud subscription and ignores its callback',async()=>{
 let finish,handlers,released=0;const feed=create(h=>{handlers=h;return new Promise(resolve=>finish=resolve)},()=>{}),pending=feed.start();feed.stop();finish(()=>released++);await pending;handlers.initial([{id:'late',name:'遅',stage:1}]);assert.equal(released,1);assert.equal(feed.snapshot().factories.length,0);
});
test('connection errors can be retried without inventing public factories',async()=>{
 let attempt=0;const feed=create(async h=>{if(!attempt++)throw Error('offline');h.initial([{id:'real',name:'海',stage:1}]);return()=>{}},()=>{});
 await feed.start();assert.equal(feed.snapshot().status,'error');assert.equal(feed.snapshot().factories.length,0);await feed.start();assert.equal(feed.snapshot().status,'online');assert.equal(feed.snapshot().factories.length,1);
});
