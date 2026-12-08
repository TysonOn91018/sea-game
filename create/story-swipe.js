// One deliberate vertical gesture advances one story screen; taps do nothing.
(() => {
 window.attachStorySwipe=(frame,onStep)=>{
  let pointer=null,wheelDistance=0,wheelLatched=false,wheelTimer;
  const interactive=target=>target?.closest?.('button,a,input,select,textarea,[contenteditable="true"]');
  frame.addEventListener('pointerdown',event=>{
   if(event.isPrimary===false){pointer=null;frame.classList.remove('is-swiping');return;}
   if(event.button!==0||interactive(event.target))return;
   pointer={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now()};
   frame.setPointerCapture?.(event.pointerId);frame.classList.add('is-swiping');
  });
  const cancel=()=>{pointer=null;frame.classList.remove('is-swiping');};
  frame.addEventListener('pointercancel',cancel);
  frame.addEventListener('lostpointercapture',cancel);
  frame.addEventListener('pointerup',event=>{
   if(!pointer||pointer.id!==event.pointerId)return;
   const start=pointer;cancel();
   const dx=event.clientX-start.x,dy=event.clientY-start.y;
   const threshold=Math.max(48,Math.min(96,frame.clientHeight*.08));
   if(Math.abs(dy)<threshold||Math.abs(dy)<Math.abs(dx)*1.3||performance.now()-start.time>1800)return;
   onStep(dy>0?1:-1);
  });
  frame.addEventListener('wheel',event=>{
   if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
   event.preventDefault();clearTimeout(wheelTimer);
   wheelTimer=setTimeout(()=>{wheelDistance=0;wheelLatched=false;},200);
   if(wheelLatched)return;
   const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?frame.clientHeight:1);
   if(Math.sign(wheelDistance)!==Math.sign(delta))wheelDistance=0;
   wheelDistance+=delta;
   if(Math.abs(wheelDistance)>=64){wheelLatched=true;onStep(wheelDistance>0?1:-1);}
  },{passive:false});
 };
})();
