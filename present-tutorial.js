'use strict';

// DEMO grants can be spent, but never qualify for the first gift.
function presentTutorialCoins(farm){return Math.max(0,farm.coins-(farm.demoCoinCredits||0))}

// Tutorial progress belongs to this farm run; awarded clothes stay shared.
function getPresentTutorialProgress(farm){
 return farm.presentTutorial??={step:0,started:false,used:false,done:false,reward:null};
}
window.PresentTutorial=(()=>{
 let record=null,active=false,demoRecord=null;
 const intro=document.createElement('dialog');intro.id='presentIntro';intro.setAttribute('aria-label','初めてのプレゼント');
 document.body.append(intro);
 const speech=document.createElement('div');speech.className='present-speech';
 speech.innerHTML='<img src="img/svg/build-guide-fish.svg?v=1.0.351" alt=""><span role="status"></span>';
 const touch=document.createElement('button');touch.className='present-continue';touch.setAttribute('aria-label','会話を進める');
 const finger=document.createElement('img');finger.className='present-finger';finger.src='img/svg/build-guide-tap.svg?v=1.0.351';finger.alt='';
 const price=document.createElement('img');price.className='present-free-price';price.src='img/gacha/free-price.svg?v=1.0.351';price.alt='FREE';$('gachaMachineRig').append(price);
 const lines=[
  ['よく頑張ったのう！','做得好！','Well done!'],
  ['ここまで進めてくれたお礼じゃ！','這是感謝你努力到現在的禮物！','Here is a gift for getting this far!'],
  ['特別な衣装をプレゼントしてやろう！','送你一件特別的衣服！','Let me give you a special outfit!'],
  ['さあ、ガチャを回してみるのじゃ！','來轉動扭蛋吧！','Go on, try the gacha!'],
  ['今だけ無料じゃぞ！','這一次免費！','This first draw is free!'],
  ['おおっ！','哦！','Oh!'],
  ['何が出たか見てみるのじゃ！','看看抽到了甚麼吧！','Let us see what you got!'],
  ['新しい衣装をゲットじゃ！','獲得新衣服了！','You got a new outfit!']
 ];
 function persist(){if(!demoRecord)save()}
 function resize(){
  const box=document.querySelector('.phone').getBoundingClientRect();
  for(const dialog of [intro,$('gachaDialog')]){dialog.style.setProperty('--gacha-width',box.width+'px');dialog.style.setProperty('--gacha-height',box.height+'px')}
 }
 function render(){
  if(!active)return;
  resize();const s=record.step,target=s<2?intro:$('gachaDialog');
  target.dataset.presentStep=String(s);target.append(touch,speech,finger);
  $('gachaDialog').classList.toggle('present-tutorial',s>=2);
  const copy=lines[s][GameI18n.language==='ja'?0:GameI18n.language==='en'?2:1];
  speech.querySelector('span').textContent=copy;
  touch.hidden=[4,5,6].includes(s)||s===7&&gachaStage!=='result';finger.hidden=![3,4].includes(s);
  price.hidden=s>5;
  if(s>=2){
   $('gachaPrice').textContent=gachaCopy('首次免費贈送','初回プレゼント・無料','Your first draw is a free gift');
   $('gachaDraw').disabled=s!==4;
   if(s<=4)setGachaButtonArt($('gachaDraw'),'img/gacha/draw-free.svg',gachaCopy('免費轉動扭蛋！','無料でガチャを回す！','Draw for free!'));
  }
 }
 function setStep(s){record.step=s;persist();render()}
 function start(){
  active=true;record.started=true;wardrobeUnlockedOnly=false;wardrobeRarity='all';persist();
  document.querySelector('.phone').classList.add('present-tutorial-active');
  resize();
  if(record.used&&record.reward){
   const item=gachaPool.find(item=>item.key===record.reward);
   if(item&&isWardrobeItemUnlocked(item.category,item.id)){
    openGacha();gachaReward={...item,isNew:true};gachaStage='result';renderGacha();setStep(7);
   }else{state.gachaPending=record.reward;state.gachaColor=0;openGacha();setStep(6)}
  }else if(record.step>=2){openGacha();render()}
  else{intro.showModal();render()}
 }
 function finish(){
  const reward=record.reward,preview=!!demoRecord;
  record.done=true;persist();active=false;
  if(demoRecord){record=demoRecord;demoRecord=null}
  intro.close();$('gachaDialog').classList.remove('present-tutorial');delete $('gachaDialog').dataset.presentStep;
  speech.remove();touch.remove();finger.remove();price.hidden=true;
  document.querySelector('.phone').classList.remove('present-tutorial-active');
  closeGacha();window.ClosetTutorial?.start(reward,{demo:preview});
 }
 function advance(){
  if(!active)return;
  const s=record.step;
  if(s===7){if(gachaStage==='result')finish();return}
  if(s>=4)return;
  if(s===1){intro.close();openGacha()}
  setStep(s+1);
 }
 touch.onclick=advance;
 intro.addEventListener('cancel',event=>event.preventDefault());
 window.addEventListener('resize',()=>{if(active)resize()});
 const demo=document.createElement('button');demo.id='testPresentTutorial';demo.textContent='教學：首次免費扭蛋';
 $('testTutorialComplete').after(demo);
 demo.onclick=()=>{
  if(active)return;
  $('mobileDemoDialog').close();
  if(previewFarm==='milk'){
   if(milkBuild.phase!=='complete'||window.MilkTutorial?.getProgress()?.step!=='done')window.MilkTutorial?.fastForward('testTutorialComplete');
  }else if(state.phase!=='operation'||state.tutorial!=='done'){fastForwardFive();finishTutorial();save();render()}
  demoRecord=getPresentTutorialProgress(wardrobeWallet());record={step:0,started:true,used:false,done:false,reward:null};start();
 };
 return {
  update(){
   if(active)return true;
   if(window.ClosetTutorial?.isActive())return false;
   const milk=previewFarm==='milk',data=milk?window.MilkTutorial?.getProgress():state;
   if(!data||data.demoSuppressPresentTutorial)return false;
   record=getPresentTutorialProgress(data);
   if(record.done||wardrobeOpen||document.querySelector('dialog[open]')||!$('missionPanel').hidden||milk&&data.panel)return false;
   const guide=FarmTutorial.view({step:milk?data.step:state.tutorial,complete:milk?milkBuild.phase==='complete':state.phase==='operation',skipTutorial:milk?milkBuild.skipTutorial:state.skipTutorial,coins:presentTutorialCoins(data)});
   if(guide.presentReady&&(record.started||guide.presentEligible)){start();return true}
   return false;
  },
  isActive:()=>active,
  isDemo:()=>!!demoRecord,
  freeDrawAvailable:()=>active&&record.step===4&&!record.used,
  canDraw:()=>!active||record.step===4&&!record.used,
  onDraw(item){if(!active)return;record.used=true;record.reward=item.key;setStep(5)},
  onCapsule(){if(active)setStep(6)},
  onReveal(){if(active)setStep(7)},
  render,
  canClose:()=>!active
 };
})();
