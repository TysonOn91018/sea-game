(() => {
 'use strict';
 window.SeaSkyClock.mount();
 const $=id=>document.getElementById(id), factories=new Map(),queued=new Set(),timers=new Set();
 const cloudReady=window.SeaLoading?.hold();
 let stream=null,busy=false,queue=[],connectionGeneration=0,batchPlacement=false;
 const designWidth=1440,designHeight=1024;
 let scenePageWidth=designWidth;
 function fitScene(count=factories.size){
  const viewport=$('worldViewport'),pages=Math.max(1,Math.ceil(count/positions.length));
  const scale=Math.min(viewport.clientWidth/designWidth,viewport.clientHeight/designHeight);
  scenePageWidth=viewport.clientWidth/scale;
  $('worldScene').style.width=`${pages*viewport.clientWidth}px`;
  $('worldScene').style.height=`${viewport.clientHeight}px`;
  $('worldCanvas').style.height=`${viewport.clientHeight/scale}px`;
  $('worldCanvas').style.width=`${pages*scenePageWidth}px`;
  $('worldCanvas').style.transform=`scale(${scale})`;
  let index=0;for(const entry of factories.values()){
   const page=Math.floor(index/positions.length),[x]=positions[index%positions.length];
   entry.card.style.left=`${(x+page)*scenePageWidth}px`;index++;
  }
  $('mapHint').textContent='点击海水，泛起涟漪';
  $('scrollHint').dataset.scrollable=String(pages>1);
  $('scrollHint').setAttribute('aria-label',pages>1?'左右拖动，查看大家的工厂':'工厂增加后，可左右拖动探索');
 }
 const positions=[[.15,.24],[.44,.35],[.27,.55],[.59,.59],[.72,.28],[.84,.66],[.90,.48]];
 // Ambient sea motion uses a fixed number of CSS animations, without a render loop.
 const bubbleLayer=$('seaBubbles');
 for(let i=0;i<10;i++){
  const bubble=document.createElement('i');
  bubble.className='sea-bubble';
  bubble.style.cssText=`--x:${(i*37+7)%100}%;--size:${8+(i*11)%31}px;--duration:${22+(i*7)%23}s;--delay:-${(i*13)%43}s;--drift:${i%2?1:-1}`;
  bubbleLayer.append(bubble);
 }
 function pauseSea(){document.body.classList.toggle('sea-paused',document.hidden)}
 document.addEventListener('visibilitychange',pauseSea);pauseSea();
 const factoryVisibility=new IntersectionObserver(entries=>{for(const entry of entries)entry.target.classList.toggle('is-in-view',entry.isIntersecting);},{root:$('worldViewport'),rootMargin:'150px'});
 const products={apple:'苹果工厂',juice:'苹果汁工厂',computer:'电脑工厂'};
 const later=(fn,delay)=>{const timer=setTimeout(()=>{timers.delete(timer);fn()},delay);timers.add(timer);return timer};
 function status(message,state){$('connectionStatus').textContent=message;$('connectionStatus').dataset.state=state}
 function updateCount(){const count=factories.size;$('factoryCount').textContent=`${count} 座工厂`;$('worldEmpty').hidden=count>0}
 function place(card,index){
  const page=Math.floor(index/positions.length),[x,y]=positions[index%positions.length];
  if(!batchPlacement)fitScene(index+1);
  card.style.left=`${(x+page)*scenePageWidth}px`;card.style.top=`${y*100}%`;
 }
 function renderFactory(factory,animate=false){
  let entry=factories.get(factory.id);
  if(!entry){
   const card=document.createElement('article');card.className='world-factory';card.tabIndex=0;
   card.dataset.factoryId=factory.id;
   const body=document.createElement('div');body.className='factory-body';
   const image=document.createElement('img');image.alt='';image.draggable=false;image.loading=animate?'eager':'lazy';image.decoding='async';
   const name=document.createElement('span');name.className='factory-name';
   const floating=document.createElement('div');floating.className='factory-float';
   body.append(image);floating.append(body,name);card.append(floating);place(card,factories.size);$('worldFactories').append(card);
   card.style.setProperty('--farm-delay',`${-(factories.size%7)*.8}s`);
   factoryVisibility.observe(card);
   entry={card,image,name};factories.set(factory.id,entry);
  }
  entry.factory=factory;entry.name.textContent=`${factory.name}的工厂`;
  entry.card.setAttribute('aria-label',`${factory.name}的${products[factory.type]||'工厂'}，等级 ${factory.stage}`);
  const source=`img/homepage/${factory.type}.svg?v=1.0.364`;
  if(entry.image.getAttribute('src')!==source)entry.image.src=source;
  if(animate){
   const version=entry.celebration=(entry.celebration||0)+1;
   entry.card.classList.remove('is-new','is-rising');void entry.card.offsetWidth;
   entry.card.classList.add('is-new','is-rising');
   later(()=>{if(entry.celebration===version)entry.card.classList.remove('is-rising')},3000);
   later(()=>{if(entry.celebration===version)entry.card.classList.remove('is-new')},7500);
  }
  updateCount();return entry;
 }
 function notifyFactory(factory){
  const stack=$('factoryNotification'),notice=document.createElement('div');notice.className='world-notification';notice.setAttribute('aria-atomic','true');
  const star=document.createElement('img');star.src='img/homepage/notification-star.svg?v=1.0.364';star.alt='';
  const label=document.createElement('span');label.textContent=`${factory.name}的新工厂建成了！`;
  notice.append(star,label);stack.append(notice);
  while(stack.children.length>3)stack.firstElementChild.remove();
  later(()=>notice.remove(),10000);
 }
 async function celebrateNext(){
  if(busy||!queue.length||document.hidden)return;
  busy=true;const factory=queue.shift();
  const generation=connectionGeneration,warmImage=new Image();warmImage.src=`img/homepage/${factory.type}.svg?v=1.0.364`;
  await warmImage.decode().catch(()=>{});if(generation!==connectionGeneration)return;
  const entry=renderFactory(factory,true);
  notifyFactory(factory);
  const viewport=$('worldViewport'),page=Math.floor([...factories.keys()].indexOf(factory.id)/positions.length);
  viewport.scrollTo({left:page*viewport.clientWidth,top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?800:3800;
  later(()=>{queued.delete(factory.id);busy=false;celebrateNext()},duration);
 }
 function receive(kind,factory){
  const old=factories.get(factory.id)?.factory;
  const pending=queue.find(item=>item.id===factory.id);
  if(pending){Object.assign(pending,factory);return;}
  // Ignore repeat snapshots, but celebrate a committed rebuild/upgrade of an
  // existing player's document just like a newly created document.
  if(old&&old.name===factory.name&&old.stage===factory.stage&&old.updatedAt===factory.updatedAt)return;
  if(queued.has(factory.id)){if(old)renderFactory(factory);return;}
  queued.add(factory.id);queue.push(factory);celebrateNext();
 }

 async function connect(){
  status('连接中…','connecting');
  if(stream)stream();
  stream=await window.factoryCloud.subscribe({
   initial(items){
    connectionGeneration++;for(const timer of timers)clearTimeout(timer);timers.clear();
    queue=[];queued.clear();busy=false;factoryVisibility.disconnect();factories.clear();
    $('worldFactories').replaceChildren();fitScene(0);$('factoryNotification').replaceChildren();
    batchPlacement=true;for(const factory of items)renderFactory(factory);batchPlacement=false;fitScene();updateCount();
    for(const factory of items){
     const age=Date.now()-factory.updatedAt;
     if(Number.isFinite(factory.updatedAt)&&age>=0&&age<60000){queued.add(factory.id);queue.push(factory);}
    }
    window.SeaLoading?.refresh();cloudReady?.();
    celebrateNext();
   },
   event:receive,
   remove(id){const entry=factories.get(id);if(entry){factoryVisibility.unobserve(entry.card);entry.card.remove();}factories.delete(id);updateCount();fitScene()},
   status,
   error(error){cloudReady?.fail(error);status('连接失败','error');$('worldEmpty').querySelector('p').textContent=`云端连接失败：${error.message}`}
  });
 }
 function openGame(){window.open('index.html','_blank','noopener')}
 $('emptyShareRoom').onclick=openGame;
 const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete('room');history.replaceState(null,'',cleanUrl);
 document.addEventListener('visibilitychange',celebrateNext);
 let drag=null;const viewport=$('worldViewport');
 viewport.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'||event.button!==0)return;drag={x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};viewport.setPointerCapture(event.pointerId);viewport.classList.add('is-dragging')});
 viewport.addEventListener('pointermove',event=>{if(!drag)return;viewport.scrollLeft=drag.left+drag.x-event.clientX;viewport.scrollTop=drag.top+drag.y-event.clientY;if(Math.abs(viewport.scrollLeft-drag.left)>12)$('scrollHint').classList.add('is-understood')});
 // Distinguish taps from dragging the map. Keep transient effects bounded.
 let waterTouch=null;
 viewport.addEventListener('pointerdown',event=>{if(event.button!==0)return;waterTouch={x:event.clientX,y:event.clientY,id:event.pointerId,left:viewport.scrollLeft}});
 viewport.addEventListener('pointercancel',()=>{waterTouch=null});
 viewport.addEventListener('pointerup',event=>{
  const start=waterTouch;waterTouch=null;
  if(start&&Math.abs(viewport.scrollLeft-start.left)>12)$('scrollHint').classList.add('is-understood');
  if(!start||event.pointerId!==start.id||Math.hypot(event.clientX-start.x,event.clientY-start.y)>8||event.clientY<innerHeight*.16||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const layer=$('seaRipples'),ripple=document.createElement('i');ripple.className='sea-ripple';
  ripple.style.left=`${event.clientX}px`;ripple.style.top=`${event.clientY}px`;layer.append(ripple);
  while(layer.children.length>6)layer.firstElementChild.remove();
  setTimeout(()=>ripple.remove(),1700);
 });
 const endDrag=()=>{drag=null;viewport.classList.remove('is-dragging')};viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);
 window.addEventListener('pagehide',()=>{stream?.();stream=null});
 window.addEventListener('resize',()=>fitScene());
 fitScene();
 window.addEventListener('pageshow',event=>{if(event.persisted)start()});
 async function start(){
  try{await connect()}catch(error){
   cloudReady?.fail(error);
   status(window.factoryCloud?.configured?'连接失败':'等待 Firebase 配置','error');
   $('worldEmpty').querySelector('p').textContent=error.message;
  }
 }
 start();
})();
