// Subscribe only while the public outing view is open; late connections are disposed.
(function(root){
 function create(subscribe,changed){
  let generation=0,unsubscribe=null,status='idle';const records=new Map();
  const snapshot=()=>({status,factories:[...records.values()]});
  function accept(f){return f&&typeof f.id==='string'&&typeof f.name==='string'&&[1,2,3].includes(f.stage)}
  function stop(){generation++;unsubscribe?.();unsubscribe=null;status='idle'}
  async function start(){
   stop();const token=generation;status='loading';changed(snapshot());
   const live=()=>token===generation;
   try{
    const release=await subscribe({initial(list){if(!live())return;records.clear();for(const f of list)if(accept(f))records.set(f.id,{...f});status='online';changed(snapshot())},event(type,f){if(!live()||!accept(f))return;records.set(f.id,{...f});changed(snapshot())},remove(id){if(!live())return;records.delete(id);changed(snapshot())},status(_label,state){if(!live())return;status=state==='online'?'online':'loading';changed(snapshot())},error(){if(!live())return;status='error';changed(snapshot())}});
    if(live())unsubscribe=release;else release?.();
   }catch{if(live()){status='error';changed(snapshot())}}
  }
  return {start,stop,snapshot};
 }
 if(typeof module==='object')module.exports={create};else root.OutingPublic={create};
})(globalThis);
