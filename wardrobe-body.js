// Body proportions share the creator's normalized values and deformation engine.
const wardrobeBodyHistory=[];
let wardrobeInitialBody=null,wardrobeBodyFrame=0;
function normalizeWardrobeBody(values){return Array.from({length:5},(_,i)=>Number.isFinite(values?.[i])?Math.max(.8,Math.min(1.2,values[i])):1);}
state.bodySizes=normalizeWardrobeBody(state.bodySizes||creatorProfile?.sizes);
function rememberWardrobeBody(){
 wardrobeBodyHistory.push([...state.bodySizes]);if(wardrobeBodyHistory.length>20)wardrobeBodyHistory.shift();
}
function applyWardrobeBody(values){
 state.bodySizes=normalizeWardrobeBody(values);
 if(!wardrobeBodyFrame)wardrobeBodyFrame=requestAnimationFrame(()=>{
  wardrobeBodyFrame=0;
  document.querySelector('.fish-character')?.contentWindow?.restoreCharacterBody?.(state.bodySizes);
  fitWardrobeBody();
 });
 const profile=SeaProfile.load();if(profile)SeaProfile.save({...profile,sizes:[...state.bodySizes]});
 save();
}
function wardrobeBodyAction(action){
 if(action==='undo'){
  if(wardrobeBodyHistory.length)applyWardrobeBody(wardrobeBodyHistory.pop());
 }else{
  rememberWardrobeBody();
  applyWardrobeBody(action==='shuffle'?Array.from({length:5},()=>Math.round((.8+Math.random()*.4)*100)/100):wardrobeInitialBody||[1,1,1,1,1]);
 }
 renderWardrobe();
}
function renderWardrobeBody(){
 const slots=$('wardrobeSlots');
 if(!slots.querySelector('.wardrobe-body-panel')){
  const panel=document.createElement('section');panel.className='wardrobe-body-panel';panel.setAttribute('aria-label','Body adjustment');
  const art=document.createElement('img');art.src='img/closet/body-adjustment-panel.svg?v=1.0.370';art.alt='';art.draggable=false;panel.append(art);
  const labels=({ja:['身長','体の太さ','腕の長さ','脚の長さ','頭の大きさ'],en:['Height','Body width','Arm length','Leg length','Head size'],zh:['身高','身體粗幼','手臂長度','腿部長度','頭部大小']})[GameI18n.language]||['身長','体の太さ','腕の長さ','脚の長さ','頭の大きさ'];
  labels.forEach((text,index)=>{
   const label=document.createElement('label');label.className='wardrobe-body-label';label.textContent=text;label.htmlFor='wardrobeBody'+index;label.style.top=(32.5+111*index)/575*100+'%';
   const input=document.createElement('input');input.type='range';input.id=label.htmlFor;input.className='wardrobe-body-range';input.min='.8';input.max='1.2';input.step='.01';input.style.top=(74+111*index)/575*100+'%';
   input.onpointerdown=rememberWardrobeBody;
   input.onkeydown=event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))rememberWardrobeBody();};
   input.oninput=()=>{const next=[...state.bodySizes];next[index]=Number(input.value);applyWardrobeBody(next);input.setAttribute('aria-valuetext',Math.round(Number(input.value)*100)+'%');$('wardrobeUndo').disabled=!wardrobeBodyHistory.length;};
   panel.append(label,input);
  });
  slots.replaceChildren(panel);
 }
 slots.querySelectorAll('input').forEach((input,index)=>{input.value=state.bodySizes[index];input.setAttribute('aria-valuetext',Math.round(state.bodySizes[index]*100)+'%');});
}

// Keep extreme proportions visible in the room, with the feet on the same rug.
function fitWardrobeBody(){
 const frame=document.querySelector('.fish-character'),fish=frame?.contentWindow;
 const host=fish?.document?.querySelector('#character'),svg=host?.querySelector('svg');
 if(!host||!svg)return;
 host.style.width='43%';
 if(!wardrobeOpen)return;
 const room=document.querySelector('.phone').getBoundingClientRect(),rig=frame.getBoundingClientRect(),box=svg.getBoundingClientRect();
 const ceiling=Math.max(room.top+room.height*.10,rig.top+4),available=rig.top+box.bottom-ceiling;
 if(available>0&&box.height>available)host.style.width=43*available/box.height+'%';
}
window.addEventListener('resize',()=>{if(wardrobeOpen)requestAnimationFrame(fitWardrobeBody);});
