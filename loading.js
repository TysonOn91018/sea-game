(() => {
 'use strict';
 const root=new URL('.',document.currentScript.src),cache=new Map(),decoded=new Set(),jobs=new Set();
 const overlay=document.createElement('div');overlay.className='sea-loading';overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.innerHTML=`<img class="sea-loading-logo" src="${new URL('img/ui/loading-logo.svg',root)}" alt=""><span class="sea-loading-message">Loading...</span><span class="sea-loading-bubbles" aria-hidden="true"><i></i><i></i><i></i></span><button class="sea-loading-retry" type="button" hidden>再試行 / Retry</button>`;
 document.body.append(overlay);
 const message=overlay.querySelector('.sea-loading-message'),retry=overlay.querySelector('button');
 let timer=0,revision=0,checking=false,again=false,visibleAt=performance.now();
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
 function refresh(){
  if(checking){again=true;return;}
  const needed=sources(document.body);
  if([...needed].every(url=>decoded.has(new URL(url,location.href).href))&&document.fonts?.status!=='loading'){settle();return;}
  checking=true;
  task(async()=>{
   do{again=false;await ready();await new Promise(requestAnimationFrame);}while(again);
   checking=false;
  });
 }
 function track(image){
  const source=image.src||image.currentSrc;if(!source||decoded.has(new URL(source,location.href).href))return ()=>{};
  return task(()=>asset(source));
 }
 function waitFor(predicate){if(predicate())return ()=>{};return task(()=>new Promise((resolve,reject)=>{
  const started=performance.now();
  const poll=()=>{try{if(predicate())return resolve();if(performance.now()-started>29000)return reject(Error('Scene not ready'));setTimeout(poll,50);}catch(error){reject(error);}};poll();
 }));}
 window.SeaLoading={hold,track,task,ready,refresh,waitFor,preload:urls=>Promise.all(urls.map(asset))};
 window.addEventListener('error',event=>{
  const target=event.target;
  if(target?.tagName==='SCRIPT'||target?.tagName==='LINK'&&target.rel==='stylesheet'){
   const failed=hold();failed.fail(Error('Required script or stylesheet failed'));
  }
 },true);
 show();
 const boot=hold();
 const finishPage=()=>{refresh();boot();};
 if(document.readyState==='complete')finishPage();else window.addEventListener('load',finishPage,{once:true});
 const watched=new WeakSet();
 const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting&&entry.target.src&&!decoded.has(new URL(entry.target.src,location.href).href)))refresh();
 }):null;
 function watchImages(scope){
  if(!visibilityObserver||!scope.querySelectorAll)return;
  for(const image of [scope,...scope.querySelectorAll('img')])if(image.tagName==='IMG'&&!overlay.contains(image)&&!watched.has(image)){watched.add(image);visibilityObserver.observe(image);}
 }
 watchImages(document.body);
 const observer=new MutationObserver(records=>{
  let changed=false;
  for(const record of records){
   const node=record.target;if(node===overlay||overlay.contains(node))continue;
   if(record.type==='attributes'){
    if(record.oldValue===node.getAttribute(record.attributeName))continue;
    if(record.attributeName==='class'&&!node.matches('.phone,#creation,dialog'))continue;
    if(record.attributeName==='src'&&node.tagName==='SCRIPT')continue;
    if(onScreen(node))changed=true;
   }else for(const added of record.addedNodes){
    if(added.nodeType===1)watchImages(added);
    if(added.nodeType===1&&onScreen(added)&&(added.matches('img,image,iframe')||added.querySelector('img,image,iframe')))changed=true;
   }
  }
  if(changed)refresh();
 });
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['src','srcset','href','hidden','open','class']});
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest?.('a[href]');if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
  const destination=new URL(link.href,location.href);
  if(destination.origin===location.origin&&(destination.pathname!==location.pathname||destination.search!==location.search)){show();}
 });
})();
