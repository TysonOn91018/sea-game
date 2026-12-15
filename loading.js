(() => {
 'use strict';
 const root=new URL('.',document.currentScript.src),cache=new Map(),decoded=new Set(),jobs=new Set();
 const overlay=document.createElement('div');overlay.className='sea-loading';overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.innerHTML=`<img class="sea-loading-logo" src="${new URL('img/ui/loading-logo.svg',root)}" alt=""><span class="sea-loading-message">Loading...</span><span class="sea-loading-bubbles" aria-hidden="true"><i></i><i></i><i></i></span><button class="sea-loading-retry" type="button" hidden>再試行 / Retry</button>`;
 document.body.append(overlay);
 const message=overlay.querySelector('.sea-loading-message'),retry=overlay.querySelector('button');
 let timer=0,revision=0,visibleAt=performance.now();
 function show(){
  clearTimeout(timer);revision++;
  overlay.hidden=false;overlay.classList.remove('is-leaving');document.documentElement.classList.add('sea-is-loading');
  if(overlay.showPopover){if(!overlay.matches(':popover-open')){overlay.popover='manual';overlay.showPopover();}}
 }
 function error(){message.textContent='読み込みできませんでした。もう一度お試しください。';retry.hidden=false;overlay.classList.add('has-error');show();}
 function settle(){
  clearTimeout(timer);const version=revision;
  if(jobs.size)return;
  // Keep the next scene covered through DOM updates, decoding and two paints.
  timer=setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(jobs.size||version!==revision)return;
   document.documentElement.classList.remove('sea-is-loading');overlay.classList.add('is-leaving');
   timer=setTimeout(()=>{if(jobs.size||version!==revision)return;overlay.hidden=true;overlay.hidePopover?.();},260);
  })),Math.max(180,300-(performance.now()-visibleAt)));
 }
 function task(work){
  const job={work,timer:0,version:0};jobs.add(job);show();
  function attempt(){
   const attempt=++job.version;job.failed=false;job.timer=setTimeout(()=>{job.failed=true;error();},30000);
   Promise.resolve().then(work).then(()=>{
    if(!jobs.has(job)||job.version!==attempt)return;clearTimeout(job.timer);
    if(job.failed)return; // An expired attempt cannot silently expose its scene.
    jobs.delete(job);settle();
   },()=>{if(!jobs.has(job)||job.version!==attempt)return;clearTimeout(job.timer);job.failed=true;error();});
  }
  job.attempt=attempt;attempt();
  return ()=>{clearTimeout(job.timer);jobs.delete(job);settle();};
 }
 retry.onclick=()=>{cache.clear();decoded.clear();message.textContent='Loading...';retry.hidden=true;overlay.classList.remove('has-error');for(const job of jobs)if(job.failed)job.attempt();};
 function hold(retryWork=()=>location.reload()){
  let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  let first=true;
  const cancel=task(()=>{if(first){first=false;return promise;}return retryWork();});const release=()=>resolve();release.fail=reject;release.cancel=cancel;return release;
 }
 function asset(source){
  const url=new URL(source,location.href).href;
  if(!cache.has(url))cache.set(url,new Promise((resolve,reject)=>{
   const image=new Image();image.onload=()=>{Promise.resolve(image.decode?.()).then(()=>{decoded.add(url);resolve();},reject);};image.onerror=()=>reject(Error('Image failed: '+url));image.src=url;
  }).catch(error=>{cache.delete(url);throw error;}));
  return cache.get(url);
 }
 function onScreen(node){
  if(!node.isConnected||node.closest('[hidden]'))return false;
  const rect=node.getBoundingClientRect();
  if(!rect.width||!rect.height||rect.bottom<=0||rect.top>=innerHeight||rect.right<=0||rect.left>=innerWidth)return false;
  return true;
 }
 function sources(scope){
  const found=new Set();
  for(const node of [scope,...scope.querySelectorAll('*')]){
   const tag=node.tagName.toLowerCase();
   if(node.namespaceURI!=='http://www.w3.org/1999/xhtml'&&tag!=='image')continue;
   if(overlay.contains(node)||node===overlay||!onScreen(node))continue;
   if(tag==='img'){const url=node.currentSrc||node.src;if(url)found.add(url);}
   if(tag==='image'){const url=node.getAttribute('href')||node.getAttribute('xlink:href');if(url)found.add(url);}
   if(node.namespaceURI!=='http://www.w3.org/1999/xhtml')continue;
   for(const pseudo of [null,'::before','::after']){
    const style=getComputedStyle(node,pseudo);
    for(const property of ['backgroundImage','maskImage','borderImageSource','content']){
     for(const match of (style[property]||'').matchAll(/url\(["']?([^"')]+)["']?\)/g))found.add(match[1]);
    }
   }
  }
  return found;
 }
 async function ready(scope=document.body){
  await Promise.all([...sources(scope)].map(asset));
  await Promise.all([...scope.querySelectorAll('img')].filter(node=>!overlay.contains(node)&&onScreen(node)).map(async image=>{
   const source=image.src;
   if(image.complete&&!image.naturalWidth){image.removeAttribute('src');image.src=source;}
   try{await image.decode();}catch(error){if(image.src===source)throw error;}
  }));
  if(document.fonts)await document.fonts.ready;
 }
 // Only explicit game scene changes may open this overlay.
 let sceneKey=null;
 function enter(key){
  const previous=sceneKey;sceneKey=key;
  if(previous===null||previous===key)return;
  task(async()=>{
   await new Promise(requestAnimationFrame);
   await ready();
   await new Promise(requestAnimationFrame);
   await ready();
  });
 }
 overlay.hidden=true;
 window.SeaLoading={hold,task,ready,enter,isTransitioning:()=>jobs.size>0,preload:urls=>Promise.all(urls.map(asset))};
})();
