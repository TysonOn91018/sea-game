'use strict';

// Dairy events never credit Apple's wallet, stock or event timers.
window.MilkEvents=(()=>{
 const host=$('milkFarmPreview'),layer=document.createElement('div');
 layer.className='milk-special-layer';host.append(layer);
 const badge=document.createElement('div');badge.className='milk-frenzy-timer';badge.hidden=true;badge.setAttribute('role','timer');badge.setAttribute('aria-live','off');
 badge.innerHTML='<div class="milk-frenzy-heading"><b></b><span></span></div><small></small><progress max="20" value="20"></progress>';layer.append(badge);
 function progress(){return window.MilkTutorial.getProgress()}
 function events(){
  const data=progress();
  data.specialEvents??={goldClock:0,luckyClock:0,nextLucky:45+Math.random()*75,frenzy:0,active:[]};
  return data.specialEvents;
 }
 function stock(){
  const data=progress(),level=milkBuild.previewLevel||1;
  if(level===1)return {get value(){return data.stock},add:n=>{data.stock+=n}};
  const key=level===2?'butter':'cheese';data[key]??={stock:0,total:0,sold:0,startupTaps:0,startupAt:null,firstOutput:false};
  return {get value(){return data[key].stock},add:n=>{data[key].stock+=n;data[key].total+=n}};
 }
 function render(){
  if(previewFarm!=='milk')return;
  const e=events(),language=GameI18n.language;
  host.classList.toggle('milk-golden-frenzy',e.frenzy>0);
  badge.hidden=e.frenzy<=0;
  if(e.frenzy>0){
   const copy={ja:['ゴールデンフィーバー','残り','秒','生産量 ×7'],en:['GOLDEN FRENZY','Time left: ','s','Production ×7'],zh:['黃金狂熱','剩餘','秒','產量 ×7']}[language];
   badge.querySelector('b').textContent=copy[0];badge.querySelector('.milk-frenzy-heading span').textContent=copy[1]+Math.ceil(e.frenzy)+copy[2];
   badge.querySelector('small').textContent=copy[3];badge.querySelector('progress').value=e.frenzy;
  }
  for(const button of layer.querySelectorAll('button'))if(!e.active.some(apple=>apple.id===button.dataset.eventId))button.remove();
  for(const apple of e.active){
   let button=layer.querySelector(`[data-event-id="${apple.id}"]`);
   if(!button){
    button=document.createElement('button');button.className='special-apple';button.dataset.eventId=apple.id;button.dataset.kind=apple.kind;
    const img=document.createElement('img');img.src='img/svg/'+(apple.kind==='golden'?'apple-gold':'apple-lucky')+'.svg';img.alt='';img.draggable=false;button.append(img);
    button.addEventListener('click',()=>collect(apple.id));layer.append(button);
   }
   button.setAttribute('aria-label',({ja:{golden:'金のリンゴ',lucky:'ラッキーリンゴ'},en:{golden:'Golden apple',lucky:'Lucky apple'},zh:{golden:'金蘋果',lucky:'幸運蘋果'}})[language][apple.kind]);
   button.style.left=apple.x*100+'%';button.style.top=apple.y*100+'%';button.style.opacity=String(Math.min(1,apple.remaining/1.2));
  }
 }
 let serial=0;
 function spawn(kind){
  if(previewFarm!=='milk'||milkBuild.phase!=='complete')return;
  const e=events();
  // A guaranteed gold drop and a random lucky drop may coexist.
  e.active=e.active.filter(apple=>apple.kind!==kind);
  e.active.push({id:String(++serial),kind,x:kind==='golden'?.62:.2,y:.28+Math.random()*.16,remaining:13});render();
 }
 let previousVisualActive=null;
 function syncVisuals(active,dt=0){
  if(!active&&previousVisualActive===false)return;
  previousVisualActive=active;
  const phone=document.querySelector('.phone');phone.classList.toggle('golden-frenzy',active);
  const button=host.querySelector((milkBuild.previewLevel||1)>1?'.dairy-produce':'.milk-live-produce');
  if(active&&button){
   const box=phone.getBoundingClientRect(),control=button.getBoundingClientRect();
   phone.style.setProperty('--aura-x',(control.left+control.width/2-box.left)+'px');
   phone.style.setProperty('--aura-y',(control.top+control.height/2-box.top)+'px');
  }
  syncGoldenDance(active);driveGoldenDance(dt,active);
  updateGoldRain(dt,active);syncFeverAnimationSpeed(dt,active);
 }
 function collect(id){
  const e=events(),apple=e.active.find(item=>item.id===id);if(!apple)return;
  e.active=e.active.filter(item=>item.id!==id);
  let amount=0;
  if(apple.kind==='golden')e.frenzy=GOLDEN_FRENZY_DURATION;
  else{
   const product=stock();amount=Math.min(product.value*.15,progress().owned[0]*.2*900)+13;
   product.add(amount);
  }
  const language=GameI18n.language,level=milkBuild.previewLevel||1;
  const names={ja:['牛乳','バター','チーズ'],en:['milk','butter','cheese'],zh:['牛奶','牛油','芝士']}[language];
  const rewardLabel=apple.kind==='lucky'?({ja:'ラッキー！',en:'Lucky!',zh:'幸運獎勵！'})[language]+' +'+number(amount)+' '+names[level-1]:({ja:'ゴールデンフィーバー！ 生産量 ×7',en:'Golden frenzy! Production ×7',zh:'黃金狂熱！產量 ×7'})[language];
  specialBurst(apple.kind,amount,apple.x,apple.y,rewardLabel);
  playPopSound();render();syncVisuals(e.frenzy>0);window.MilkTutorial.render();window.MilkProducts.update(0);
 }
 function update(dt){
  if(previewFarm!=='milk'||milkBuild.phase!=='complete'||wardrobeOpen){syncVisuals(false,dt);return;}
  const e=events();e.frenzy=Math.max(0,e.frenzy-dt);
  e.active=e.active.map(apple=>({...apple,remaining:apple.remaining-dt})).filter(apple=>apple.remaining>0);
  const kind=FarmExperience.specialDrop(e,dt);
  if(kind)spawn(kind);
  render();syncVisuals(e.frenzy>0,dt);
 }
 return {spawn,update,multiplier:()=>events().frenzy>0?7:1,clickPower:base=>events().frenzy>0?7:base};
})();
