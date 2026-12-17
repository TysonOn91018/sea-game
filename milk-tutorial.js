'use strict';

// Milk has its own progress, while dialogue and ordering come from the Apple tutorial.
window.MilkTutorial=(()=>{
 const host=$('milkFarmPreview');
 const ui=document.createElement('div');ui.className='milk-tutorial-ui';
 ui.innerHTML=`
  <div class="milk-live-hud">
   <img class="milk-header-art" src="img/svg/milk-hud-art.svg?v=1.0.351" alt="">
   <button class="milk-level" data-milk-action="upgrade" aria-label="Lv.1 ＋"></button>
   <span class="milk-coins"><b>0</b></span>
   <span class="milk-stock"><b>0</b></span>
  </div>
  <div class="milk-guide-coins"><img src="img/svg/level-one-coin.svg?v=1.0.351" alt=""><b>0</b></div>
  <div class="milk-guide-stock"><img src="img/svg/milk-counter-cow.svg?v=1.0.351" alt=""><b>0</b></div>
  <div class="milk-live-rate"><img src="img/svg/milk-bottle.svg?v=1.0.351" alt=""><b>+0/s</b></div>
  <button class="milk-outdoor-entry" data-tutorial-art="img/svg/dairy-submarine.svg" data-milk-action="outdoor" aria-label="お出掛け" hidden><img src="img/svg/dairy-submarine.svg" alt=""></button>
  <button class="milk-wardrobe-entry" data-tutorial-art="img/svg/dairy-mirror.svg" data-milk-action="wardrobe" aria-label="着替え" hidden><img src="img/svg/dairy-mirror.svg" alt=""></button>
  <button class="milk-mission-entry" data-milk-action="mission"><img src="img/svg/mission-icon.svg" alt=""><i hidden></i></button>
  <button class="milk-live-produce" data-milk-action="produce"><span class="milk-produce-title"></span><small class="milk-produce-caption"></small></button>
  <button class="milk-live-sell" data-milk-action="sell"><span class="milk-sale-title"></span><span class="milk-sale-progress"></span><span class="milk-reward-title"></span><b class="milk-sale-reward"></b><strong></strong></button>
  <div class="milk-tutorial-shade" hidden></div>
  <button class="milk-dialogue-touch" aria-label="继续对话" hidden></button>
  <div class="milk-mission-board" role="dialog" aria-label="Mission Board" hidden>
   <img class="mission-close-tap milk-mission-close-finger" src="img/svg/sell-guide-tap.svg?v=1.0.351" alt="" hidden>
   <div class="milk-mission-art" aria-hidden="true"></div>
   <button class="milk-panel-close" data-milk-action="closeMission" aria-label="关闭任务板">×</button>
   <div class="milk-mission-tasks"></div>
  </div>
  <div class="milk-upgrade-panel" role="dialog" hidden>
   <button class="milk-panel-close" data-milk-action="closeUpgrade" aria-label="关闭升级">×</button>
   <p></p><strong><img src="img/svg/level-one-coin.svg" alt=""><span class="milk-next-price">400</span></strong>
   <button class="milk-level-ready" data-milk-action="levelUp">LEVEL UP!</button>
  </div>`;
 host.append(ui);
 const board=document.querySelector('.building-shop').cloneNode(true);
 board.className='building-shop milk-live-hiring';board.removeAttribute('style');board.inert=false;
 for(const element of board.querySelectorAll('[id]'))element.id='milk-'+element.id;
 ui.prepend(board);
 const labels={ja:{produce:'牛を育てる',sell:'牛乳を売る',sale:'売る',continue:'全文を表示／次のセリフへ'},en:{produce:'Feed the cows',sell:'Sell milk',sale:'Sell',continue:'Show full dialogue / Continue'},zh:{produce:'喂养乳牛',sell:'出售牛奶',sale:'出售',continue:'显示完整对话／继续'}};
 const label=key=>labels[GameI18n.language][key];
 const guideRoot=FarmExperience.createGuide(ui);
 const dialogue=guideRoot.querySelector('.grow-guide-dialogue');dialogue.classList.add('milk-tutorial-dialogue');
 const q=selector=>ui.querySelector(selector),text=dialogue.querySelector('span');
 const feedFlights=new Map(),hiredWorkers=new Map();
 let modal=milkBuild.tutorial?.panel||null,boardEntered=false,rewardReceiptTime=0,stepElapsed=0;
 function progress(){
  if(!milkBuild.tutorial)milkBuild.tutorial={step:'opening0',stock:0,coins:0,earned:0,sold:0,owned:BUILDINGS.map(()=>0),reward:false,buildReward:false};
  const data=milkBuild.tutorial;
  data.deliveries??={milk:data.sold||0,butter:0,cheese:0};
  data.claimedMissions??=[];data.unlockedOutfits??=[];
  if(data.reward&&!data.claimedMissions.includes('hire'))data.claimedMissions.push('hire');
  if(data.buildReward&&!data.claimedMissions.includes('build'))data.claimedMissions.push('build');
  window.FactoryOutingWallet?.attach(data);
  return data;
 }
 function step(){return progress().step}
 function count(){return progress().owned.reduce((sum,n)=>sum+n,0)}
 function crateSize(){return progress().sold===0?30:50}
 function packedBottleCount(){return Math.min(4,Math.floor((progress().stock+1e-9)/(crateSize()/4)))}
 function renderCrate(root){
  if(!root)return;
  const packed=packedBottleCount();root.dataset.crateBottles=String(packed);
  for(const bottle of root.querySelectorAll('[data-milk-crate-slot]')){
   const shown=Number(bottle.dataset.milkCrateSlot)<packed&&milkBuild.phase==='complete';
   const entering=shown&&bottle.style.visibility!=='visible';
   bottle.style.visibility=shown?'visible':'hidden';
   if(!shown)bottle.getAnimations().forEach(animation=>animation.cancel());
   else if(entering&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    bottle.animate([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
   }
  }
 }
 function milkCopy(source){
  const translated=/[ぁ-んァ-ン]/.test(source)?GameI18n.translateDialogue(source):t(source);
  return translated.replace(/りんご|リンゴ/g,'牛乳').replace(/苹果/g,'牛奶').replace(/个牛奶/g,'瓶牛奶').replace(/個の牛乳/g,'本の牛乳').replace(/apples/gi,'milk bottles').replace(/apple/gi,'milk');
 }
 function next(){return FarmTutorial.next(step())}
 function eventStep(event,values={}){const value=FarmTutorial.transition(step(),event,values);if(value)setStep(value)}
 function setStep(value){
  progress().step=value;rewardReceiptTime=0;stepElapsed=0;guideTyping.delete(text);
  render();
 }
 function line(){
  if(milkBuild.skipTutorial)return '';
  const s=step();
  if(s.startsWith('opening'))return openingLines[Number(s.slice(-1))];
  if(s==='building')return milkBuild.clicks===10?'完成啦！做得好！':buildGuideLines.find(([threshold])=>milkBuild.clicks>=threshold)[1];
  if(s==='mission16')return missionLines[16];
  if(/^mission\d+$/.test(s))return missionLines[Number(s.slice(7))];
  return growGuideLines[s]||sellGuideLines[s]||hireGuide[s]?.[0]||'';
 }
 function focus(){return milkBuild.skipTutorial?'':FarmTutorial.focus(step())}
 function canProduce(){return FarmExperience.canAct(step(),'produce')&&(!growGuideLines[step()]||progress().stock+feedFlights.size<30)}
 function canSell(){return FarmExperience.canAct(step(),'sell')&&progress().stock>=crateSize()}
 function canHire(){return FarmExperience.canAct(step(),'hire')}
 const missionCopy={
  ja:{build:'ミルク農場を完成させよう！',hire:'魚人を5人雇おう！',milk:'カフェに牛乳を累計150本届けよう！',butter:'パン屋にバターを累計120パック届けよう！',cheese:'ピザ屋にチーズを累計10ホール届けよう！',unlock:'すべての種類の魚人を解放しよう！',cafe:'コーヒーカップの衣装',baker:'パンの衣装',pizza:'ピザの衣装'},
  en:{build:'Finish building the Dairy Farm!',hire:'Hire 5 Sakajin!',milk:'Deliver 150 bottles of milk to a café!',butter:'Deliver 120 packs of butter to a bakery!',cheese:'Deliver 10 wheels of cheese to a pizza shop!',unlock:'Unlock every type of Sakajin!',cafe:'Coffee Cup Suit',baker:'Bread Suit',pizza:'Pizza Suit'},
  zh:{build:'完成奶牛农场建设！',hire:'雇用5名鱼人！',milk:'向咖啡店累计配送150瓶牛奶！',butter:'向面包店累计配送120包牛油！',cheese:'向披萨店累计配送10轮芝士！',unlock:'解锁所有种类的鱼人！',cafe:'咖啡杯套裝',baker:'麵包套裝',pizza:'Pizza 套裝'}
 };
 const missionTitleCopy={
  ja:{build:'ミルク農場を完成させる',hire:'魚人を5人雇う',milk:'カフェに牛乳を150本届ける',butter:'パン屋にバターを120パック届ける',cheese:'ピザ屋にチーズを10個届ける',unlock:'すべての魚人を解放する'},
  en:{build:'Build the Dairy Farm',hire:'Hire 5 Sakajin',milk:'Milk ×150 → Café',butter:'Butter ×120 → Bakery',cheese:'Cheese ×10 → Pizzeria',unlock:'Unlock all Sakajin'},
  zh:{build:'完成奶牛农场建设',hire:'雇用5名鱼人',milk:'向咖啡店配送150瓶牛奶',butter:'向面包店配送120包牛油',cheese:'向披萨店配送10轮芝士',unlock:'解锁全部种类鱼人'}
 };
 function recruitUnlocked(i){
  const data=progress();
  return data.owned[i]>0||i===0||i===1&&data.deliveries.milk>=150||i===2&&(data.level||1)>=2||i===4&&data.earned>=10000||i===3&&(data.level||1)>=3;
 }
 function dairyMissions(){
  const data=progress();
  return [
   {id:'build',value:milkBuild.phase==='complete'?1:0,target:1,coins:50},
   {id:'hire',value:count(),target:5,coins:100},
   {id:'milk',value:data.deliveries.milk,target:150,outfit:'cafe',outfitId:'coffee-cup-suit'},
   {id:'butter',value:data.deliveries.butter,target:120,outfit:'baker',outfitId:'bread-suit'},
   {id:'cheese',value:data.deliveries.cheese,target:10,outfit:'pizza',outfitId:'pizza-suit'},
   {id:'unlock',value:RECRUITABLE_BUILDING_IDS.filter(recruitUnlocked).length,target:5,coins:10000}
  ];
 }
 function fullMissionBoard(){if((milkBuild.previewLevel||1)>1)return true;return milkBuild.skipTutorial?progress().sold>0:step()==='done'&&count()>=5&&progress().reward}
 function receiveDairyCostume(mission){
  const data=progress();
  data.missionRewardPending='suit:'+mission.outfitId;
  data.missionRewardWasNew=!isWardrobeItemUnlocked('suit',mission.outfitId);
  unlockWardrobeItem('suit',mission.outfitId);
  if(data.missionRewardWasNew)markGachaCategoryNew('suit');
  modal=null;render();save();openMissionCostumeReward(data.missionRewardPending);
 }
 function claimDairyMission(id){
  const data=progress(),mission=dairyMissions().find(item=>item.id===id);
  if(!mission||data.claimedMissions.includes(id)||mission.value<mission.target||!(fullMissionBoard()||id==='hire'&&step()==='mission8'))return;
  if(!FarmExperience.claim(data,mission,{earnedKey:'earned',unlock:id=>{if(!data.unlockedOutfits.includes(id))data.unlockedOutfits.push(id)}}))return;
  if(mission.outfitId){receiveDairyCostume(mission);return}
  if(mission.coins)playCashRegisterSound();
  if(id==='build')data.buildReward=true;
  if(id==='hire'){
   data.reward=true;
   eventStep('missionClaimed')
  }
 }
 function updateCards(){
  const data=progress();
  for(const card of board.querySelectorAll('.recruit-card')){
   const i=Number(card.dataset.building),unlocked=recruitUnlocked(i);
   const price=Math.ceil(BUILDINGS[i].price*Math.pow(1.15,data.owned[i]));
   const ready=unlocked&&data.coins>=price&&data.owned[i]<RECRUIT_LIMITS[i];
   card.classList.toggle('locked',!unlocked);card.classList.toggle('unaffordable',unlocked&&!ready);
   card.querySelector('.recruit-art').src=`img/svg/hiring/${RECRUIT_CARDS[i].art}${unlocked?'':'-locked'}.svg?v=1.0.351`;
   card.querySelector('.recruit-count').textContent=data.owned[i]||'';
   card.querySelector('.recruit-name').textContent=unlocked?t(BUILDINGS[i].name):'？？？';
   card.querySelector('.recruit-price span').textContent=data.owned[i]>=RECRUIT_LIMITS[i]?'MAX':number(price);
   const condition=card.querySelector('.recruit-condition');if(condition)condition.textContent=milkCopy(RECRUIT_UNLOCKS[i].label);
   const ability=card.querySelector('.recruit-ability');if(ability)ability.textContent=milkCopy(i===0?'+0.2/s':roleAbility(i));
   const button=card.querySelector('button');button.disabled=(!ready||!canHire())&&!(i===4&&!unlocked&&canHire());
   button.setAttribute('aria-label',`${t(BUILDINGS[i].name)} · ${price}`);
   card.setAttribute('aria-label',unlocked?button.getAttribute('aria-label'):condition?.textContent||t(BUILDINGS[i].name));
  }
 }
 function renderMission(){
  const data=progress(),tasks=q('.milk-mission-tasks'),full=fullMissionBoard(),copy=missionCopy[GameI18n.language];
  q('.milk-mission-board').classList.toggle('milk-full-mission-board',full);
  setActionArt(q('.milk-mission-art'),'img/svg/'+(full?'mission-board-full':'mission-board')+'.svg?v=1.0.351',false);
  const definitions=full?dairyMissions():dairyMissions().filter(item=>item.id==='hire');
  tasks.replaceChildren(...definitions.map(mission=>{
   const {id,target}=mission,value=Math.min(target,Math.max(0,mission.value)),claimed=data.claimedMissions.includes(id);
   const row=document.createElement('article');row.className='mission-list-row milk-mission-task';row.dataset.mission=id;
   const ready=!claimed&&value>=target&&(step()==='mission8'||full);
   row.classList.toggle('task-ready',ready);row.classList.toggle('task-claimed',claimed);
   const fish=document.createElement('img');fish.className='mission-row-fish';fish.src=`img/svg/mission-task-${mission.coins?'fish':'cow'}.svg?v=1.0.351`;fish.alt='';
   const words=document.createElement('div');words.className='mission-row-copy';
   const name=document.createElement('b');const sharedMission=MISSIONS.find(item=>item.id===id);
   const title=!full?milkCopy('雇用5名员工！'):['build','hire','unlock'].includes(id)?t(sharedMission.label):missionTitleCopy[GameI18n.language][id];
   name.textContent=title;name.title=title;name.setAttribute('aria-label',title);name.setAttribute('data-translated','');
   const track=document.createElement('div');track.className='mission-row-track';track.setAttribute('role','progressbar');
   track.setAttribute('aria-label',copy[id]);track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(target));track.setAttribute('aria-valuenow',String(value));
   const fill=document.createElement('i');fill.style.width=value/target*100+'%';
   const amount=document.createElement('span');amount.textContent=value+'/'+target;track.append(fill,amount);words.append(name,track);
   const prize=document.createElement('button');prize.className='mission-row-reward';prize.dataset.milkAction='claim-'+id;prize.disabled=!ready;
   if(mission.coins){prize.classList.add('milk-money-prize');const coin=document.createElement('div');coin.className='milk-money-prize-art';coin.setAttribute('aria-hidden','true');setActionArt(coin,'img/svg/milk-money-prize.svg?v=1.0.351',false);prize.append(coin)}
   else{
    prize.classList.add('milk-outfit-reward');
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 32 32');icon.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M11 5 3 9 6 16 10 14V28H22V14L26 16 29 9 21 5Q16 13 11 5Z');path.setAttribute('fill','#fff0a0');path.setAttribute('stroke','#555');path.setAttribute('stroke-width','1.5');icon.append(path);prize.append(icon);
   }
   const rewardLabel=document.createElement('span');rewardLabel.setAttribute('data-translated','');rewardLabel.textContent=mission.coins?'+'+mission.coins.toLocaleString('en-US'):copy[mission.outfit];
   prize.setAttribute('aria-label',name.textContent+' '+(claimed?t('已领取'):rewardLabel.textContent));prize.append(rewardLabel);
   if(mission.outfit){
    row.classList.add('milk-outfit-task');
    const art=document.createElement('div');art.className='milk-outfit-task-art';art.setAttribute('aria-hidden','true');
    setActionArt(art,`img/svg/milk-outfit-mission-${claimed?'done':ready?'complete':'progress'}.svg?v=1.0.351`,false);
    row.append(art);
   }
   row.append(fish,words,prize);return row;
  }));
  for(const title of tasks.querySelectorAll('.mission-row-copy b')){
   if(title.clientWidth&&title.scrollWidth>title.clientWidth){
    const size=parseFloat(getComputedStyle(title).fontSize);
    title.style.fontSize=(size*title.clientWidth/title.scrollWidth*.98)+'px';
   }
  }
 }
 function render(){
  if(previewFarm!=='milk'){ui.hidden=true;return}
  ui.hidden=false;
  host.classList.toggle('milk-no-tutorial',milkBuild.skipTutorial===true);
  const data=progress();
  for(const id of ['testLucky','testGolden'])$(id).disabled=milkBuild.phase!=='complete';
  if(milkBuild.skipTutorial){data.step=milkBuild.phase==='complete'?'done':'building';data.fullMissionListUnlocked=data.sold>0}
  const s=step(),complete=milkBuild.phase==='complete',root=$('milkBuildScene').querySelector('svg');
  const guide=FarmTutorial.view({step:s,complete,skipTutorial:milkBuild.skipTutorial,sold:data.sold,coins:data.coins,closetTutorial:data.closetTutorial});
  const navigationUnlocked=guide.navigationVisible;
  host.classList.toggle('milk-navigation-unlocked',navigationUnlocked);
  document.querySelector('.phone').classList.toggle('milk-resident-active',milkBuild.clicks===10);
  if(complete)document.querySelector('.fish-character').inert=false;
  root?.classList.add('milk-live-ui');
  renderCrate(root);
  root?.classList.toggle('milk-build-guiding',!complete&&!FarmTutorial.construction(milkBuild).highlightAll);
  host.classList.toggle('milk-construction-active',!complete);
  root?.querySelectorAll('[data-milk-step]').forEach(group=>group.classList.toggle('milk-lit-part',FarmTutorial.construction(milkBuild).highlightAll||Number(group.dataset.milkStep)===milkBuild.clicks));
  if(complete&&['building','opening0','opening1'].includes(s)){setStep('start');return}
  data.panel=modal;host.dataset.milkPanel=modal||'';
  $('resetFromSettings').disabled=false;
  host.dataset.milkOutfitRewards=data.unlockedOutfits.join(',');
  host.dataset.milkTutorial=s;host.dataset.milkFeeds=String(data.feeds||0);host.dataset.milkFocus=focus();
  const opening=s.startsWith('opening');
  $('milkBuildControls').hidden=complete||opening;
  const buildGuide=$('milkBuildControls').querySelector('.milk-build-guide');buildGuide.hidden=true;
  const at=TUTORIAL_ORDER.indexOf(s),fullHeader=complete&&(s==='done'||s==='waitRecruit'||/^mission\d+$/.test(s));
  q('.milk-live-hud').hidden=opening||!fullHeader;
  q('.milk-guide-stock').hidden=!complete||fullHeader||!guide.stockVisible;
  q('.milk-guide-coins').hidden=!complete||fullHeader||!guide.coinsVisible||s==='sellIntro';
  q('.milk-live-rate').hidden=!guide.rateVisible||data.owned[0]===0;
  board.hidden=!guide.recruitmentVisible;
  if(!board.hidden&&!boardEntered){boardEntered=true;animateRecruitBoard(board)}
  const missionVisible=guide.missionVisible;
  q('.milk-mission-entry').hidden=!missionVisible;
  q('.milk-mission-entry').setAttribute('aria-label',t('查看任务'));
  const hasReward=dairyMissions().some(mission=>(fullMissionBoard()||mission.id==='hire')&&mission.value>=mission.target&&!data.claimedMissions.includes(mission.id));
  q('.milk-mission-entry i').hidden=!hasReward;
  q('.milk-mission-entry').classList.toggle('milk-mission-ready',hasReward);
  q('.milk-level').disabled=!complete||!['mission10','mission11','done'].includes(s);
  renderLevelBadge(q('.milk-level'),1,!q('.milk-level').disabled&&data.coins>=FARM_LEVEL_UP_PRICES[1]);
  for(const selector of ['.milk-coins b','.milk-guide-coins b'])setText(q(selector),number(data.coins));
  for(const selector of ['.milk-stock b','.milk-guide-stock b'])setText(q(selector),number(Math.floor(data.stock)));
  q('.milk-live-rate b').textContent='+'+precise(data.owned[0]*.2*(window.MilkEvents?.multiplier()||1))+'/s';
  const produce=q('.milk-live-produce'),sell=q('.milk-live-sell');
  const artworkLanguage=GameI18n.language==='ja'?'ja':'frame';
  renderButtonArt(produce,`img/svg/milk-produce-${artworkLanguage}.svg?v=1.0.351`);
  renderButtonArt(sell,`img/svg/milk-sell-${artworkLanguage}.svg?v=1.0.351`);produce.hidden=sell.hidden=!complete;
  produce.disabled=!canProduce();sell.disabled=!canSell();
  sell.style.zIndex=canSell()&&['growComplete','sellIntro'].includes(s)?'8':'';
  produce.querySelector('.milk-produce-title').textContent=label('produce');
  produce.querySelector('small').textContent=({ja:'タップしてミルクを増やそう！',en:'Tap to feed the cows and make milk!',zh:'点击喂食，生产牛奶！'})[GameI18n.language];produce.setAttribute('aria-label',label('produce'));
  sell.querySelector('.milk-sale-title').textContent=label('sell');
  setSellLabel(sell.querySelector('.milk-sale-progress'),Math.floor(data.stock/crateSize())+({ja:'箱',en:' boxes',zh:'箱'})[GameI18n.language]+'='+Math.floor(data.stock)+'/'+crateSize());
  sell.querySelector('.milk-reward-title').textContent=({ja:'獲得コイン',en:'Coins earned',zh:'获得金币'})[GameI18n.language];
  setSellLabel(sell.querySelector('.milk-sale-reward'),'+'+FarmExperience.sale(data.stock,crateSize(),COINS_PER_CRATE,data.owned[2]*CHEF_COIN_BONUS).coins);
  sell.querySelector('strong').textContent=label('sale');
  sell.setAttribute('aria-label',label('sell')+' '+Math.floor(data.stock)+'/'+crateSize());
  const active=!milkBuild.skipTutorial&&!!line();
  q('.milk-wardrobe-entry').hidden=!navigationUnlocked;
  q('.milk-outdoor-entry').hidden=!navigationUnlocked;
  const kind=complete?(growGuideLines[s]?'grow':sellGuideLines[s]?'sell':hireGuide[s]?'hire':/^mission\d+$/.test(s)?'mission':''):'';
  host.dataset.milkGuideKind=kind;
  const productionFocus=complete&&active&&(kind==='grow'||kind==='sell');
  root?.classList.toggle('milk-production-focus',productionFocus);
  host.classList.toggle('milk-production-focus-active',productionFocus);
  root?.classList.toggle('milk-operation-guiding',complete&&active);
  const message=s.startsWith('opening')||s==='building'?milkCopy(line()):FarmExperience.textFor(s,{translate:source=>/[ぁ-んァ-ン]/.test(source)?GameI18n.translateDialogue(source):t(source),product:{'リンゴ':'牛乳','りんご':'牛乳','苹果':'牛奶','apples':'milk','apple':'milk'}});
  FarmExperience.renderGuide({root:guideRoot,step:s,active,message,write:(el,copy)=>setTypedGuide(el,copy,true)});
  dialogue.hidden=!active;
  if(s==='building'&&!milkBuild.skipTutorial)FarmExperience.renderBuild({bubble:dialogue,button:$('milkBuildButton'),step:line(),complete:milkBuild.clicks===10,write:(el,copy)=>setTypedGuide(el,milkCopy(copy),true)});
  // Construction SVG already dims its background and older parts. Never shade it twice.
  q('.milk-tutorial-shade').hidden=!(modal!==null||s.startsWith('opening')||complete&&active&&guide.shadeVisible&&!productionFocus);
  if(root){
   for(const node of root.querySelectorAll(':scope > g > :nth-child(-n+2),rect[y="464"],:scope > g > g:nth-child(3) > rect'))node.dataset.commonSceneBackground='';
   const building=!complete&&!s.startsWith('opening')&&!FarmTutorial.construction(milkBuild).highlightAll;
   FarmExperience.renderSvgEmphasis(root,{active:building||productionFocus,lit:building?[milkBuild.clicks]:productionFocus?[7,8,9]:[]});
  }
  q('.milk-dialogue-touch').hidden=!active;
  q('.milk-dialogue-touch').style.pointerEvents=next()?'auto':'none';
  q('.milk-dialogue-touch').style.zIndex=next()?'7':'4';
  q('.milk-dialogue-touch').setAttribute('aria-label',label('continue'));
  // The construction controls have their own layer above dialogue touch areas.
  $('milkBuildControls').style.zIndex='';
  q('.milk-mission-board').hidden=modal!=='mission';
  q('.milk-mission-close-finger').hidden=modal!=='mission'||s!=='mission7';q('.milk-upgrade-panel').hidden=modal!=='upgrade';
  const level=milkBuild.previewLevel||1,price=FARM_LEVEL_UP_PRICES[level],maxLevel=level>=3;
  const panel=q('.milk-upgrade-panel');panel.classList.toggle('milk-level-max',maxLevel);
  panel.querySelector('p').textContent=maxLevel?({ja:'Lv.3 最高レベル',en:'Lv.3 · MAX LEVEL',zh:'Lv.3 · 最高等級'})[GameI18n.language]:t('距离下一级');
  q('.milk-next-price').textContent=maxLevel?'':number(price);
  q('.milk-level-ready').disabled=maxLevel||data.coins<price;q('.milk-level-ready').setAttribute('aria-label',maxLevel?'MAX LEVEL':'LEVEL UP!');
  panel.classList.toggle('milk-upgrade-ready',!maxLevel&&data.coins>=price);
  renderUpgradeArt(panel,q('.milk-level-ready'));
  FarmExperience.renderUpgradeHint({panel,step:s,message,write:setTypedGuide});
  updateCards();if(modal==='mission')renderMission();
  FarmExperience.renderPresentation({host,step:s,active:active&&complete,modal:!!modal,roles:{
   worker:[...hiredWorkers.keys()],produce,sell,stock:[q('.milk-guide-stock'),q('.milk-stock')],coins:[q('.milk-guide-coins'),q('.milk-coins')],
   rate:q('.milk-live-rate'),mission:q('.milk-mission-entry'),hire:board,firstHire:board.querySelector('[data-building="0"]'),
   level:q('.milk-level'),plus:q('.milk-level .level-badge-plus')
  }});
 }
 function update(dt){
  if(previewFarm!=='milk')return;
  stepElapsed+=dt;
  if(step()==='employee'&&!hiredWorkers.size)spawnHiredWorker(0);
  updateHiredWorkers(dt);
  if(step()==='rateFlying'&&stepElapsed>3)eventStep('rateArrived');
  if((milkBuild.previewLevel||1)>1){window.MilkProducts?.update(dt);return}
  const data=progress(),previousStock=Math.floor(data.stock),previousPacked=packedBottleCount();

  if(milkBuild.phase==='complete'){
   data.stock+=data.owned[0]*.2*dt*(window.MilkEvents?.multiplier()||1);
   eventStep('staffReady',{employees:count()});
  }
  if(step()==='mission18'){rewardReceiptTime+=dt;if(rewardReceiptTime>=FarmTutorial.REWARD_RECEIPT_SECONDS){modal=null;eventStep('rewardSettled')}}
  if(!milkBuild.skipTutorial&&!dialogue.hidden){const target=step()==='mission11'?q('[data-common-upgrade-hint]'):text;const copy=guideTyping.get(target);if(copy)setTypedGuide(target,copy.text,true)}
  if(Math.floor(data.stock)!==previousStock||packedBottleCount()!==previousPacked)render();
  // Updating values does not replace an active dialogue or reset its typing clock.
  for(const selector of ['.milk-coins b','.milk-guide-coins b'])setText(q(selector),number(data.coins));
  for(const selector of ['.milk-stock b','.milk-guide-stock b'])setText(q(selector),number(Math.floor(data.stock)));
 }
 function feedCow(){
  const data=progress(),session=milkBuild;
  data.feeds=(data.feeds||0)+1;
  const hay=document.createElement('img');hay.className='milk-feed-hay';hay.src='img/svg/cow-food.svg?v=1.0.351';hay.alt='';host.append(hay);
  const width=host.clientWidth,height=host.clientHeight;
  const button=q('.milk-live-produce').getBoundingClientRect();
  const counter=q('.milk-guide-stock').hidden?q('.milk-stock'):q('.milk-guide-stock');
  const target=counter.getBoundingClientRect(),bounds=host.getBoundingClientRect();
  const startX=button.left-bounds.left+button.width*.3,startY=button.top-bounds.top+button.height*.5;
  const endX=target.left-bounds.left+target.width*.5,endY=target.top-bounds.top+target.height*.5;
  let flight;
  const arrive=()=>{
   if(!feedFlights.has(hay))return;
   feedFlights.delete(hay);hay.remove();flight?.cancel();
   if(milkBuild!==session)return;
   data.stock+=window.MilkEvents?.clickPower(1+data.owned[1])||1+data.owned[1];
   eventStep('productArrived',{stock:data.stock});
   render();
  };
  feedFlights.set(hay,arrive);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){arrive();return}
  flight=hay.animate([
   {transform:`translate(${startX}px,${startY}px) translate(-50%,-50%) scale(.6) rotate(-12deg)`,opacity:1},
   {transform:`translate(${(startX+endX)/2+20}px,${endY-height*.08}px) translate(-50%,-50%) scale(.85) rotate(8deg)`,opacity:1,offset:.55},
   {transform:`translate(${endX}px,${endY}px) translate(-50%,-50%) scale(.45) rotate(-8deg)`,opacity:0}
  ],{duration:720,easing:'ease-in-out',fill:'both'});
  flight.finished.then(arrive,()=>{feedFlights.delete(hay);hay.remove()});
 }
 function updateHiredWorkers(dt){
  for(const [worker,entry] of hiredWorkers){
   entry.time+=dt;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(reduced&&entry.time>.6||entry.time>=RECRUIT_DURATION){hiredWorkers.delete(worker);worker.remove();
    if(step()==='employee'){
     eventStep('workerExited');
     const ticket=q('.milk-live-rate'),bounds=host.getBoundingClientRect(),target=ticket.getBoundingClientRect();
     const tag=document.createElement('div');tag.className='rate-gain';tag.setAttribute('aria-hidden','true');
     tag.innerHTML='<img src="img/svg/milk-bottle.svg" alt=""><span>+0.2/s</span>';
     tag.style.left='8%';tag.style.top='55%';host.append(tag);
     const move=tag.animate([{transform:'translate(0,0)'},{transform:`translate(${target.left-bounds.left+target.width*.5-host.clientWidth*.08}px,${target.top-bounds.top+target.height*.5-host.clientHeight*.55}px) scale(.75)`}],{duration:1250,easing:'cubic-bezier(.33,0,.5,1)',fill:'forwards'});
     move.finished.then(()=>{tag.remove();eventStep('rateArrived')},()=>tag.remove());
    }
    continue}
   const motion=recruitMotion(entry.time);worker.dataset.motion=motion.phase;
   positionWorker(worker,motion.x);paintWorkerPose(worker,reduced?0:motion.pose);
  }
 }
 function spawnHiredWorker(building){
  const worker=document.createElement('div');worker.className='milk-hired-worker';worker.setAttribute('aria-hidden','true');worker.dataset.role=String(building);
  const entry={time:0};
  const shadow=document.createElement('div');shadow.className='fish-worker-shadow';
  const canvas=document.createElement('canvas');canvas.className='worker-sprite';canvas.width=256;canvas.height=376;worker.append(shadow,canvas);
  worker.workerContext=canvas.getContext('2d');worker.workerPose=-1;
  worker.workerAtlas=recruitWorkerAtlas(building);worker.dataset.look=BUILDINGS[building]?.workerLook||'ordinary';
  paintWorkerPose(worker,0);
  ui.append(worker);sizeRecruitWorker(worker);positionWorker(worker,WORKER_START);hiredWorkers.set(worker,entry);
 }
 function settleFeed(){for(const arrive of [...feedFlights.values()])arrive()}
 function act(action){
  const data=progress();
  if(action==='mission'&&data.missionRewardPending){openMissionCostumeReward(data.missionRewardPending);return}
  if(action==='wardrobe'){showWardrobe(true);return}
  if(action==='outdoor'){notify('未开放');return}
  if(action==='produce'&&canProduce()){
   eventStep('produceStarted');
   feedCow();playPopSound();
  }
  if(action==='sell'&&canSell()){
   const sale=FarmExperience.sale(data.stock,crateSize(),COINS_PER_CRATE,data.owned[2]*CHEF_COIN_BONUS);
   data.stock-=sale.units;data.sold+=sale.units;data.deliveries.milk+=sale.units;data.coins+=sale.coins;data.earned+=sale.coins;playCashRegisterSound();
   eventStep('saleCompleted');
  }
  if(action==='mission'){
   if(!['mission3','mission16','waitRecruit','done'].includes(step()))return;
   modal='mission';eventStep('missionOpened');
  }
  if(action==='closeMission'){
   if(!['mission7','waitRecruit','done'].includes(step()))return;
   modal=null;eventStep('missionClosed',{employees:count()});
  }
  if(action.startsWith('claim-'))claimDairyMission(action.slice(6));
  if(action==='upgrade'&&['mission10','done'].includes(step())){modal='upgrade';eventStep('upgradeOpened')}
  if(action==='closeUpgrade'){
   if(!['mission11','done'].includes(step()))return;
   modal=null;eventStep('upgradeClosed');
  }
  if(action==='levelUp'){
   const level=milkBuild.previewLevel||1,price=FARM_LEVEL_UP_PRICES[level];
   if(level>=3||data.coins<price)return;
   window.MilkProducts?.settleFlights();
   data.coins-=price;data.level=level+1;data.step='done';data.fullMissionListUnlocked=true;
   milkBuild.previewLevel=level+1;modal=null;playPopSound();renderMilkBuild();return;
  }
  render();
 }
 host.addEventListener('click',event=>{
  if(previewFarm!=='milk'||event.target.closest('.settings'))return;
  if(dialogue.hidden)return;
  const following=next();
  const target=step()==='mission11'?q('[data-common-upgrade-hint]'):text;
  FarmExperience.advance({event,text:target,typing:guideTyping.get(target),next:event.target.closest('[data-milk-action="sell"]')&&canSell()?null:following,setStep});
 },true);
 ui.addEventListener('click',event=>{
  const action=event.target.closest('[data-milk-action]');
  if(action){act(action.dataset.milkAction);return}
  const card=event.target.closest('.recruit-card');
  if(card&&event.target.closest('.recruit-hit')&&canHire()){
   const i=Number(card.dataset.building),data=progress(),price=Math.ceil(BUILDINGS[i].price*Math.pow(1.15,data.owned[i]));
   if(i===4&&!recruitUnlocked(i)){showRecruitEarnings(data.earned);return}
   if(card.querySelector('button').disabled||data.coins<price||data.owned[i]>=RECRUIT_LIMITS[i])return;
   const firstOfType=data.owned[i]===0;
   data.coins-=price;data.owned[i]++;playRecruitSound();
   spawnHiredWorker(i);
   eventStep('hired');render();
   if(firstOfType&&!(i===0&&step()==='employee'))speakRecruitIntroduction(i);
  }
 });
 function reset(){for(const worker of hiredWorkers.keys()){worker.getAnimations().forEach(animation=>animation.cancel());worker.remove()}hiredWorkers.clear();for(const hay of feedFlights.keys()){hay.getAnimations().forEach(a=>a.cancel());hay.remove()}feedFlights.clear();modal=null;boardEntered=false;guideTyping.delete(text);host.querySelectorAll('.milk-hired-worker').forEach(e=>e.remove())}
 render();
 function fastForward(id){
  settleFeed();
  if(id==='testUnlockAllRecruits'){
   modal=null;const data=progress();milkBuild.phase='complete';milkBuild.clicks=10;
   data.step='done';data.level=3;milkBuild.previewLevel=3;data.fullMissionListUnlocked=true;
   data.sold=Math.max(30,data.sold);data.owned[0]=Math.max(5,data.owned[0]);
   data.deliveries.milk=Math.max(150,data.deliveries.milk);data.earned=Math.max(10000,data.earned);
   renderMilkBuild();return true;
  }
  if(['testFarmLevelTwo','testFarmLevelThree'].includes(id)){
   modal=null;milkBuild.previewLevel=id==='testFarmLevelTwo'?2:3;
   const data=progress();data.level=milkBuild.previewLevel;data.step='done';data.fullMissionListUnlocked=true;milkBuild.phase='complete';milkBuild.clicks=10;data.sold=Math.max(30,data.sold);
   renderMilkBuild();return true;
  }

  if(!['testBuildComplete','testFiveEmployees','testTutorialComplete'].includes(id))return false;
  modal=null;milkBuild.previewLevel=1;
  const data=progress();milkBuild.clicks=10;milkBuild.phase='complete';
  if(id==='testBuildComplete')setStep('start');
  else{
   data.sold=Math.max(30,data.sold);data.deliveries.milk=Math.max(30,data.deliveries.milk);
   data.owned[0]=Math.max(5,data.owned[0]);data.stock=Math.max(50,data.stock);
   data.coins=Math.max(100,data.coins);
   if(id==='testFiveEmployees'){data.reward=false;data.claimedMissions=data.claimedMissions.filter(id=>id!=='hire');setStep('mission16')}
   else{data.reward=true;setStep('done')}
  }
  renderMilkBuild();return true;
 }
 return {render,update,reset,fastForward,settleFeed,getProgress:progress,previewWorkers:(count,building)=>{if(milkBuild.phase==='complete')for(let i=0;i<count;i++)spawnHiredWorker(building)},openUpgrade:()=>act('upgrade')};
})();
