// Completed factories automatically join the shared cloud map; no room or redirect.
(() => {
 const KEY='sea-game-cloud-outbox-v1',RECEIPT='sea-game-last-completion-v1';
 let sending=false,retryTimer=0,lastError='';
 function read(){try{const value=JSON.parse(localStorage.getItem(KEY));return value&&[1,2,3].includes(value.stage)&&typeof value.name==='string'?value:null}catch{return null}}
 function write(value){try{if(value)localStorage.setItem(KEY,JSON.stringify(value));else localStorage.removeItem(KEY);return true}catch{lastError='无法保存待同步工厂，请保持页面打开。';return false}}
 async function flush(){
  clearTimeout(retryTimer);if(sending||!navigator.onLine||!read())return;
  if(!window.factoryCloud?.configured){lastError='Firebase 尚未配置';return}
  sending=true;
  try{
   let job;
   while((job=read())){
    await window.factoryCloud.publish(job);
    if(job.completionId)try{localStorage.setItem(RECEIPT,JSON.stringify(job))}catch{}
    // A newer upgrade may have arrived while this request was in flight.
    if(JSON.stringify(read())===JSON.stringify(job)&&!write(null))break;
    lastError='';
   }
  }catch(error){lastError=error.message}
  finally{sending=false;if(read())retryTimer=setTimeout(flush,5000)}
 }
 function publish(){
  const progress=window.getFactoryDisplayProgress?.()||{complete:['ready','operation'].includes(state.phase),stage:farmStage()};
  if(!progress.complete)return;
  let name='小鱼';try{name=localStorage.getItem('sea-game-world-name')?.trim().slice(0,24)||name}catch{}
  if(!state.worldFactoryId){state.worldFactoryId=globalThis.crypto?.randomUUID?.()||`build-${Date.now()}-${Math.random().toString(36).slice(2)}`;if(typeof save==='function')save();}
  const completionId=state.worldFactoryId+':'+progress.stage;
  let receipt=null;try{receipt=JSON.parse(localStorage.getItem(RECEIPT))}catch{}
  if(receipt?.completionId===completionId&&receipt.name===name)return;
  const old=read();const job={name,stage:Math.max(old?.stage||1,progress.stage),completionId};
  if(write(job))flush();
 }
 window.reportFactoryToDisplay=publish;
 window.factoryWorldSync={getSummary:()=>({configured:!!window.factoryCloud?.configured,pending:read()?1:0,error:lastError})};
 window.addEventListener('factory-player-name-changed',()=>{
  if(window.getFactoryDisplayProgress?.().complete||['ready','operation'].includes(state.phase)){publish();return}
  let name;try{name=localStorage.getItem('sea-game-world-name')?.trim().slice(0,24)}catch{}
  if(!name)return;
  const old=read();
  if(write(old?{...old,name}:{name,stage:1,renameOnly:true}))flush();
 });
 window.addEventListener('online',flush);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});
 window.addEventListener('storage',event=>{if(event.key===KEY)flush()});
 if(window.getFactoryDisplayProgress?.().complete||['ready','operation'].includes(state.phase))publish();else flush();
})();
