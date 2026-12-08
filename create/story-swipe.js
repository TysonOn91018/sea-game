// Drag both screens with the finger, then settle into place without a fade.
(() => {
 window.attachStorySwipe=(frame,onStep,{getPage=()=>0,maxPage=7}={})=>{
  let gesture=null,preview=null,settling=false,wheelLatched=false,wheelTimer;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const interactive=target=>target?.closest?.('button,a,input,select,textarea,[contenteditable="true"]');
  const translate=(node,y)=>{if(node)node.style.transform=`translate3d(0,${y}px,0)`;};
  function clear(){
   preview?.remove();preview=null;gesture=null;settling=false;
   frame.style.transform='';frame.style.willChange='';frame.style.zIndex='';
   frame.classList.remove('is-swiping');
  }
  function makePreview(direction){
   preview?.remove();preview=null;
   const target=getPage()+direction;
   if(target<0||target>maxPage)return false;
   preview=frame.cloneNode(true);preview.removeAttribute('id');preview.setAttribute('aria-hidden','true');preview.setAttribute('inert','');
   preview.classList.add('story-swipe-preview');preview.classList.remove('is-swiping');
   for(const node of preview.querySelectorAll('[id]'))node.removeAttribute('id');
   preview.dataset.page=target;preview.style.setProperty('--page',target);
   Object.assign(preview.style,{position:'absolute',left:frame.offsetLeft+'px',top:frame.offsetTop+'px',width:frame.clientWidth+'px',height:frame.clientHeight+'px',margin:'0',zIndex:'2',pointerEvents:'none',willChange:'transform'});
   const hint=preview.querySelector('.story-swipe-hint');if(hint)hint.textContent=target>0&&target<7?`↓ 下にスワイプして次へ · ${target}/6`:'';
   frame.parentElement.append(preview);return true;
  }
  function begin(id,x,y){
   if(settling||gesture)return false;
   // A previous entrance animation must not compete with the drag transform.
   frame.getAnimations().forEach(animation=>animation.cancel());
   gesture={id,x,y,time:performance.now(),dy:0,direction:0,height:frame.clientHeight,valid:false,horizontal:false};
   frame.classList.add('is-swiping');frame.style.willChange='transform';frame.style.zIndex='3';return true;
  }
  function move(x,y){
   if(!gesture||settling)return;
   const dx=x-gesture.x,dy=y-gesture.y;
   if(!gesture.direction&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){gesture.horizontal=true;return;}
   if(gesture.horizontal||Math.abs(dy)<4)return;
   const direction=dy>0?1:-1;
   if(direction!==gesture.direction){gesture.direction=direction;gesture.valid=makePreview(direction);}
   // Gentle resistance at the first/last page, instead of exposing empty space.
   gesture.dy=gesture.valid?Math.max(-gesture.height,Math.min(gesture.height,dy)):dy*.16;
   translate(frame,gesture.dy);
   translate(preview,gesture.dy-direction*gesture.height);
  }
  function finish(force=false,cancelled=false){
   if(!gesture||settling)return;
   const g=gesture,elapsed=Math.max(1,performance.now()-g.time);
   const threshold=Math.max(64,Math.min(140,g.height*.18));
   const flick=Math.abs(g.dy)>28&&Math.abs(g.dy)/elapsed>.55;
   const commit=!cancelled&&!g.horizontal&&g.valid&&(force||Math.abs(g.dy)>=threshold||flick);
   settling=true;frame.classList.remove('is-swiping');
   const end=commit?g.direction*g.height:0;
   const distance=Math.abs(end-g.dy)/g.height;
   const duration=reduced.matches?0:Math.round(260+Math.min(1,distance)*150);
   const options={duration,easing:'cubic-bezier(.22,.72,.22,1)',fill:'forwards'};
   const animations=[frame.animate([{transform:`translate3d(0,${g.dy}px,0)`},{transform:`translate3d(0,${end}px,0)`}],options)];
   if(preview)animations.push(preview.animate([{transform:`translate3d(0,${g.dy-g.direction*g.height}px,0)`},{transform:`translate3d(0,${commit?0:-g.direction*g.height}px,0)`}],options));
   Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(()=>{
    // Swap the real page behind the settled preview, then remove the preview.
    if(commit)onStep(g.direction);
    animations.forEach(a=>a.cancel());clear();
   });
  }
  frame.addEventListener('pointerdown',event=>{
   if(event.isPrimary===false){finish(false,true);return;}
   if(event.button!==0||interactive(event.target))return;
   if(begin(event.pointerId,event.clientX,event.clientY))frame.setPointerCapture?.(event.pointerId);
  });
  frame.addEventListener('pointermove',event=>{if(gesture?.id===event.pointerId)move(event.clientX,event.clientY);});
  frame.addEventListener('pointerup',event=>{if(gesture?.id===event.pointerId){move(event.clientX,event.clientY);finish();}});
  frame.addEventListener('pointercancel',()=>finish(false,true));
  frame.addEventListener('lostpointercapture',()=>{if(!settling)finish(false,true);});
  frame.addEventListener('wheel',event=>{
   if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
   event.preventDefault();clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{wheelLatched=false;},240);
   if(wheelLatched||settling||gesture)return;
   const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?frame.clientHeight:1);
   if(Math.abs(delta)<2)return;
   wheelLatched=true;
   if(begin('wheel',0,0)){move(0,Math.sign(delta)*Math.min(frame.clientHeight*.2,Math.max(30,Math.abs(delta))));finish(true);}
  },{passive:false});
 };
})();
