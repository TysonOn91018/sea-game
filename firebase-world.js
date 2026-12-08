// Shared cloud transport for the game and the independent public display.
(() => {
 const config=window.SEA_FIREBASE_CONFIG||{};
 const configured=['apiKey','authDomain','projectId','appId'].every(key=>typeof config[key]==='string'&&config[key].trim());
 let connection;
 const completed=new Set();
 async function connect(){
  if(!configured)throw Error('Firebase 尚未配置，请先填写 firebase-config.js。');
  if(!connection)connection=(async()=>{
   const base='https://www.gstatic.com/firebasejs/13.4.0/';
   const [app,auth,store]=await Promise.all([import(`${base}firebase-app.js`),import(`${base}firebase-auth.js`),import(`${base}firebase-firestore.js`)]);
   const instance=app.initializeApp(config),identity=auth.getAuth(instance);
   await identity.authStateReady();
   if(!identity.currentUser)await auth.signInAnonymously(identity);
   return {db:store.getFirestore(instance),user:identity.currentUser,store};
  })().catch(error=>{connection=null;throw error});
  return connection;
 }
 const types=['apple','juice','computer'];
 function normalize(document){
  const data=document.data();
  if(!data||![1,2,3].includes(data.stage)||typeof data.name!=='string')return null;
  return {id:document.id,name:data.name.slice(0,24),stage:data.stage,type:types[data.stage-1],updatedAt:data.updatedAt?.toMillis?.()??null};
 }
 window.factoryCloud={
  configured,
  async publish(job){
   const receiptKey=job.completionId?JSON.stringify([job.completionId,job.name,job.stage]):null;
   if(receiptKey&&completed.has(receiptKey))return;
   const {db,user,store:s}=await connect();
   // One cloud document per anonymous player: retries and upgrades never add duplicates.
   const ref=s.doc(db,'factories',user.uid);
   await s.runTransaction(db,async transaction=>{
    const existing=await transaction.get(ref),old=existing.exists()?existing.data():null;
    if(job.renameOnly&&!old)return;
    const stage=Math.max(old?.stage||1,job.stage);
    if(!job.completionId&&old&&old.stage===stage&&old.name===job.name)return;
    const record={ownerId:user.uid,name:job.name,stage,updatedAt:s.serverTimestamp()};
    if(!old)record.createdAt=s.serverTimestamp();
    transaction.set(ref,record,{merge:true});
   });
   if(receiptKey)completed.add(receiptKey);
  },
  async subscribe(handlers){
   const {db,store:s}=await connect();let initialized=false;
   const known=new Set();
   return s.onSnapshot(s.query(s.collection(db,'factories'),s.orderBy('createdAt','asc')), {includeMetadataChanges:true},snapshot=>{
    // Wait for the server's first snapshot before treating additions as new builds.
    if(!initialized){
     if(snapshot.metadata.fromCache)return;
     const factories=snapshot.docs.map(normalize).filter(Boolean);
     for(const factory of factories)known.add(factory.id);
     handlers.initial(factories);initialized=true;
    }else{
     if(snapshot.metadata.hasPendingWrites)return;
     for(const change of snapshot.docChanges()){
      const factory=normalize(change.doc);if(!factory)continue;
      if(change.type==='removed'){known.delete(factory.id);handlers.remove?.(factory.id);continue}
      const existed=known.has(factory.id);known.add(factory.id);
      handlers.event(existed?'factory_updated':'factory_created',factory);
     }
    }
    handlers.status(snapshot.metadata.fromCache?'正在重连…':'已连接',snapshot.metadata.fromCache?'connecting':'online');
   },error=>handlers.error(error));
  }
 };
})();
