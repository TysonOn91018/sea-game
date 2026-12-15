(() => {
 'use strict';
 const root=new URL('.',document.currentScript.src);
 const overlay=document.createElement('div');overlay.className='sea-loading';
 overlay.setAttribute('role','status');overlay.setAttribute('aria-live','polite');
 overlay.innerHTML=`<img class="sea-loading-logo" src="${new URL('img/ui/loading-logo.svg',root)}" alt=""><span>Loading...</span><span class="sea-loading-bubbles" aria-hidden="true"><i></i><i></i><i></i></span>`;
 document.body.append(overlay);
 const jobs=new Set();let showTimer=0,hideTimer=0,visibleAt=performance.now();
 function show(){clearTimeout(hideTimer);overlay.hidden=false;overlay.classList.remove('is-leaving');visibleAt=performance.now();}
 function update(){
  if(jobs.size)return;
  clearTimeout(showTimer);clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>{overlay.classList.add('is-leaving');hideTimer=setTimeout(()=>{overlay.hidden=true;},260);},Math.max(0,400-(performance.now()-visibleAt)));
 }
 function hold(delay=120){
  const token={};jobs.add(token);clearTimeout(hideTimer);
  if(overlay.hidden){clearTimeout(showTimer);showTimer=setTimeout(()=>{if(jobs.size)show();},delay);}
  else if(overlay.classList.contains('is-leaving'))show();
  const timeout=setTimeout(release,15000);
  function release(){clearTimeout(timeout);if(jobs.delete(token))update();}
  return release;
 }
 function track(image){
  if(image.complete&&image.naturalWidth)return ()=>{};
  const release=hold();
  const finish=()=>{image.removeEventListener('load',finish);image.removeEventListener('error',finish);release();};
  image.addEventListener('load',finish,{once:true});image.addEventListener('error',finish,{once:true});
  return finish;
 }
 window.SeaLoading={track,hold};
 const loaded=hold(0);
 const finishPage=()=>{Promise.resolve(document.fonts?.ready).then(loaded,loaded);};
 if(document.readyState==='complete')finishPage();else window.addEventListener('load',finishPage,{once:true});
 window.addEventListener('pageshow',event=>{if(event.persisted){jobs.clear();overlay.hidden=true;}});
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest?.('a[href]');
  if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
  const destination=new URL(link.href,location.href);
  if(destination.origin!==location.origin||destination.pathname===location.pathname&&destination.search===location.search)return;
  hold(0);show();
 });
})();
