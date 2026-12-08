const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../firebase-world.js'),'utf8');
function setup(){
 let listener,record=null,writes=0;
 const stamp={timestamp:true},uid='playerA';
 const store={getFirestore:()=>({}),doc:(_db,_collection,id)=>({id}),collection:()=>({}),orderBy:()=>({}),query:()=>({}),serverTimestamp:()=>stamp,
  runTransaction:async(_db,fn)=>fn({get:async()=>({exists:()=>!!record,data:()=>record}),set:(ref,value)=>{assert.equal(ref.id,uid);record={...record,...value};writes++}}),
  onSnapshot:(_query,_options,fn)=>{listener=fn;return ()=>{listener=null}}
 };
 const user={uid};const identity={authStateReady:async()=>{},currentUser:user};
 const context={window:{SEA_FIREBASE_CONFIG:{apiKey:'test',authDomain:'test',projectId:'test',appId:'test'}},load:async url=>url.includes('firebase-app')?{initializeApp:()=>({})}:url.includes('firebase-auth')?{getAuth:()=>identity}:store};
 vm.createContext(context);vm.runInContext(source.replaceAll('import(', 'load('),context);
 return {cloud:context.window.factoryCloud,send:snapshot=>listener(snapshot),record:()=>record,writes:()=>writes,stamp};
}
function doc(id,stage=1){return {id,data:()=>({name:'小鱼',stage})}}
function snapshot(docs,changes=[],fromCache=false){return {docs,metadata:{fromCache},docChanges:()=>changes}}
test('retries are idempotent, upgrades keep ownership and original creation timestamp',async()=>{
 const a=setup();await a.cloud.publish({name:'小鱼',stage:1});assert.equal(a.writes(),1);assert.equal(a.record().ownerId,'playerA');
 await a.cloud.publish({name:'小鱼',stage:1});assert.equal(a.writes(),1);
 await a.cloud.publish({name:'小鱼',stage:3});await a.cloud.publish({name:'小鱼',stage:1});assert.equal(a.record().stage,3);assert.equal(a.writes(),2);assert.equal(a.record().createdAt,a.stamp);
});
test('initial server snapshot restores quietly; live additions and upgrades emit separate events',async()=>{
 const a=setup(),initial=[],events=[];await a.cloud.subscribe({initial:x=>initial.push(x),event:(...x)=>events.push(x),status(){},error:error=>{throw error}});
 a.send(snapshot([],[],true));assert.equal(initial.length,0);
 a.send(snapshot([doc('old')]));assert.equal(initial.length,1);assert.equal(events.length,0);
 a.send(snapshot([doc('old'),doc('new')],[{type:'added',doc:doc('new')}]));
 a.send(snapshot([doc('old'),doc('new',2)],[{type:'modified',doc:doc('new',2)}]));
 assert.equal(events[0][0],'factory_created');assert.equal(events[1][0],'factory_updated');assert.equal(events[1][1].type,'juice');
});
test('blank configuration fails clearly without loading SDK',async()=>{
 const context={window:{},load:()=>{throw Error('unexpected network')}};vm.createContext(context);vm.runInContext(source.replaceAll('import(', 'load('),context);
 assert.equal(context.window.factoryCloud.configured,false);await assert.rejects(context.window.factoryCloud.publish({stage:1}),/Firebase 尚未配置/);
});
test('rename-only never creates a factory and preserves an existing factory level',async()=>{
 const a=setup();await a.cloud.publish({name:'小海',stage:1,renameOnly:true});assert.equal(a.writes(),0);
 await a.cloud.publish({name:'小鱼',stage:3});await a.cloud.publish({name:'小海',stage:1,renameOnly:true});
 assert.equal(a.record().name,'小海');assert.equal(a.record().stage,3);assert.equal(a.record().createdAt,a.stamp);assert.equal(a.writes(),2);
});
test('new completion writes a fresh event for an existing same-name same-level factory',async()=>{
 const a=setup();await a.cloud.publish({name:'小海',stage:1,completionId:'run-a:1'});assert.equal(a.writes(),1);
 await a.cloud.publish({name:'小海',stage:1,completionId:'run-a:1'});assert.equal(a.writes(),1);
 await a.cloud.publish({name:'小海',stage:1,completionId:'run-b:1'});assert.equal(a.writes(),2);assert.equal(a.record().createdAt,a.stamp);
});
test('normalized updates expose committed timestamps and ignore pending local writes',async()=>{
 const a=setup(),events=[];await a.cloud.subscribe({initial(){},event:(...args)=>events.push(args),status(){},error:e=>{throw e}});
 a.send(snapshot([doc('old')]));
 const updated={id:'old',data:()=>({name:'小鱼',stage:1,updatedAt:{toMillis:()=>12345}})};
 const local=snapshot([updated],[{type:'modified',doc:updated}]);local.metadata.hasPendingWrites=true;a.send(local);assert.equal(events.length,0);
 a.send(snapshot([updated],[{type:'modified',doc:updated}]));assert.equal(events[0][1].updatedAt,12345);
});
