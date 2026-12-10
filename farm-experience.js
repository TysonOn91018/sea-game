'use strict';

// Shared UI and transactions. Farm adapters supply products, scene anchors and missions.
window.FarmExperience=(()=>{
 const policy=window.FarmTutorial;
 const growY='calc(var(--action-row-top) + var(--action-row-height) + var(--production-offset) + 3.5cqw)';
 const sellY='calc(var(--action-row-top) + var(--action-row-height) + 2.7cqw)';
 const layouts={
  start:[20.502,growY,69.057],click:[11.049,growY,65.823],appleFlight:[11.049,growY,65.823],balance:[17.268,growY,57.863],sellGoal:[16.770,growY,59.356],growComplete:[11.546,growY,67.813],
  sellIntro:[13.536,sellY,51.893],sell:[15.527,sellY,68.808],saleReward:[49.357,'calc(var(--action-row-top) + var(--action-row-height) + 3.7cqw)',42.938],saleCoins:[11.795,'7.459%',61.594],
  mission0:[25.22786,'8.03117%',73.78333],mission1:[27.96443,'10.09066%',69.86393],mission2:[28.71045,'9.17533%',65.32562],mission3:[27.71542,'8.03117%',69.61517],mission4:[12.79015,'22.10435%',86.03308],mission5:[13.28764,'57.00137%',82.79925],mission6:[9.05878,'56.42929%',78.57040],mission7:[19.75530,'56.42929%',76.08284],mission8:[37.91468,'56.20046%',59.66493],mission18:[37.91468,'56.20046%',59.66493],mission9:[44.8,'7.8%',42.6],mission17:[20,'8.3%',75],mission10:[21,'8%',65],mission11:[21,'8%',65],mission12:[43.5,'10%',39],mission13:[40,'10%',58],mission16:[27.96,'12.38%',69.62],
  mission19:[13.784,'27.48192%',82.73856],mission20:[23.23791,'27.36751%',58.11169],mission21:[23.23791,'27.36751%',58.11169],mission22:[23.23791,'27.36751%',58.11169]
 };
 function layout(step){
  if(policy.hireGuide[step]){const [,x,y,w]=policy.hireGuide[step];return [x/402,y/874,w/402]}
  const [x,y,w]=layouts[step]||[14.05,'62.64%',83.99];
  return [x/100,y,w/100];
 }
 function style(element,values){for(const [name,value] of Object.entries(values)){const text=String(value);if(element.style.getPropertyValue(name)!==text||element.style.getPropertyPriority(name)!=='important')element.style.setProperty(name,text,'important')}}
 function createGuide(host){
  const root=document.querySelector('#growGuide').cloneNode(true);
  for(const element of [root,...root.querySelectorAll('[id]')])element.removeAttribute('id');
  root.removeAttribute('inert');root.hidden=true;host.append(root);return root;
 }
 function textFor(step,{translate,product}={}){
  const raw=/^mission\d+$/.test(step)?policy.missionLines[Number(step.slice(7))]:policy.growGuideLines[step]||policy.sellGuideLines[step]||policy.hireGuide[step]?.[0]||'';
  let copy=translate?translate(raw):raw;
  // Only product terms change. Layout, sentence and interaction stay shared.
  if(product)for(const [from,to] of Object.entries(product))copy=copy.split(from).join(to);
  return copy;
 }
 function renderGuide({root,step,active,message,write}){
  root.dataset.commonGuide=step;root.hidden=!active||step==='mission11';
  const bubble=root.querySelector('.grow-guide-dialogue'),text=bubble.querySelector('span');
  const [x,y,w]=layout(step);
  style(root,{'position':'absolute','inset':'0','z-index':'103','pointer-events':'none'});
  style(bubble,{left:x*100+'%',top:typeof y==='number'?y*100+'%':y,width:w*100+'%',right:'auto',height:'auto','min-height':'14.34cqw',padding:'0',border:'0',background:'none',display:'flex'});
  style(text,{'display':'grid','place-items':'center','width':'100%','min-height':'14.34cqw',padding:'1.5cqw 2cqw 1.5cqw 11.5cqw','font-size':'3.05cqw','font-weight':'900','line-height':'1.4','text-align':'center','border':'1px solid #111','border-radius':'2.36cqw',background:'#fff',color:'#000'});
  const fish=bubble.querySelector('img'),ending=/^mission(?:19|20|21|22)$/.test(step);
  fish.src='img/svg/'+(step==='mission22'?'tutorial-end-fish':'build-guide-fish')+'.svg?v=1.0.351';
  style(fish,{left:ending?(step==='mission19'?'-13.7cqw':'-12cqw'):'-12.5cqw',top:ending?'-6.1cqw':'-3.1cqw',width:'24.38cqw',height:'24.38cqw'});
  const pointer=active?policy.tutorialPointer(step):null;
  const hand=root.querySelector('.grow-guide-tap');
  for(const el of root.querySelectorAll('.hire-guide-tap,.sell-guide-tap'))el.hidden=true;
  hand.hidden=!pointer||pointer==='closeMission';
  if(hand.hidden)hand.style.removeProperty('display');
  if(!hand.hidden){
   const target=pointer==='hire'?[8.5,'89.3%',12.5]:pointer==='sell'?[80.85,'calc(var(--action-row-top) - 2.5cqw)',16.42]:[step==='balance'||step==='growComplete'?77:75,'calc(var(--action-row-top) + var(--production-offset) - 5.5cqw)',step==='balance'||step==='growComplete'?19:22.5];
   hand.src='img/svg/'+(pointer==='produce'?'build-guide-tap':'sell-guide-tap')+'.svg';
   style(hand,{display:'block',left:target[0]+'%',top:target[1],width:target[2]+'cqw',height:'auto',animation:step==='growComplete'?'none':''});
  }
  if(active&&message)write(text,message);
  return text;
 }
 function advance({event,text,typing,next,setStep}){
  if(typing&&text.textContent!==typing.text){typing.complete=true;text.textContent=typing.text;event.preventDefault();event.stopImmediatePropagation();return true}
  if(next){event.preventDefault();event.stopImmediatePropagation();setStep(next);return true}
  return false;
 }
 function sale(stock,size,price,bonus=0){const boxes=Math.floor((stock+1e-9)/size);return {boxes,units:boxes*size,coins:boxes*(price+bonus)}}
 function claim(data,{id,value,target,coins=0,outfitId=null},{earnedKey='earnedCoins',unlock=null}={}){
  data.claimedMissions??=[];
  if(value<target||data.claimedMissions.includes(id))return false;
  data.claimedMissions.push(id);data.coins+=coins;data[earnedKey]=(data[earnedKey]||0)+coins;
  if(outfitId&&unlock)unlock(outfitId);
  return true;
 }
 // Higher-tier products require more automatic production work.
 function productionRate(level){return 1/([1,2,4][Math.max(0,Math.min(2,level-1))])}
 function specialDrop(events,dt,random=Math.random){
  events.dropClock=(events.dropClock||0)+dt;
  const target=events.firstLuckyShown?(events.nextDrop||120):120;
  if(events.dropClock+1e-9<target)return null;
  events.dropClock=0;
  const kind=events.firstLuckyShown?(random()<10/14?'lucky':'golden'):'lucky';
  events.firstLuckyShown=true;events.nextDrop=45+random()*75;
  return kind;
 }
 // SVG-native color filters also work on iOS, where CSS brightness on <g> can fail.
 const svgEmphasisState=new WeakMap();
 function renderSvgEmphasis(root,{active=false,lit=[]}={}){
  if(!root)return;
  const signature=active+':'+lit.join(',');
  if(svgEmphasisState.get(root)===signature)return;
  svgEmphasisState.set(root,signature);
  const ns='http://www.w3.org/2000/svg',id='farm-tutorial-dim';
  if(!root.querySelector('[data-common-dim-filter]')){
   const defs=document.createElementNS(ns,'defs'),filter=document.createElementNS(ns,'filter');
   filter.id=id;filter.dataset.commonDimFilter='';filter.setAttribute('color-interpolation-filters','sRGB');
   const transfer=document.createElementNS(ns,'feComponentTransfer');
   for(const channel of ['R','G','B']){
    const fn=document.createElementNS(ns,'feFunc'+channel);fn.setAttribute('type','linear');fn.setAttribute('slope','.67');transfer.append(fn);
   }
   filter.append(transfer);defs.append(filter);root.prepend(defs);
  }
  for(const node of root.querySelectorAll('[data-milk-step]')){
   const dim=active&&!lit.includes(Number(node.dataset.milkStep));
   node.style.setProperty('filter',dim?'url(#'+id+')':'none','important');
   node.style.setProperty('opacity','1','important');
  }
  // Background / floor nodes are explicitly marked by the adapter.
  for(const node of root.querySelectorAll('[data-common-scene-background]')){
   node.style.setProperty('filter',active?'url(#'+id+')':'none','important');
  }
 }
 function canAct(step,action){
  const allowed={produce:['start','click','appleFlight','balance','sellGoal','waitRecruit','done'],sell:['sellIntro','sell','waitRecruit','done'],hire:['hireFirst','waitRecruit','done']};
  return allowed[action]?.includes(step)||false;
 }
 // Farm-specific selectors are adapters; emphasis and action permissions live here.
 const firstRecruitSteps=new Set(['shop','hireCoins','hireConditions','hireUnlock','hireExplain','hireFirst','employee']);
 function presentation(step,{active,modal=false}={}){
  const focus=policy.focus(step);
  const lit=new Set();
  if(active){
   lit.add('coins');lit.add('stock');
   if(firstRecruitSteps.has(step)){lit.add('hire');lit.add('firstHire')}
   if(focus==='produce')lit.add('produce');
   if(focus==='sell')lit.add('sell');
   if(focus==='coins')lit.add('coins');
   if(focus==='rate')lit.add('rate');
   if(focus==='worker'){lit.add('worker');lit.add('hire');lit.add('firstHire')}
   if(focus==='mission')lit.add('mission');
   if(focus==='level')lit.add(step==='mission10'?'plus':'level');
   if(focus==='hire'){lit.add('hire');if(step==='hireFirst')lit.add('firstHire')}
   if(['click','appleFlight','balance','sellGoal','growComplete','sellIntro'].includes(step))lit.add('stock');
  }
  return {focus,lit:[...lit],dim:active&&policy.view({step,complete:true}).shadeVisible,modal};
 }
 function renderPresentation({host,step,active,modal,roles}){
  const plan=presentation(step,{active,modal});
  host.dataset.sharedTutorial=active?'active':'';
  host.dataset.sharedFocus=plan.focus;
  for(const [role,elements] of Object.entries(roles)){
   for(const element of (Array.isArray(elements)?elements:[elements])){
    if(!element)continue;
    element.dataset.tutorialRole=role;
    if(role==='hire')element.dataset.tutorialRecruitFocus=active&&firstRecruitSteps.has(step)?'first':'';
    element.dataset.tutorialEmphasis=!plan.dim?'normal':role==='level'&&plan.lit.includes('plus')?'plus':plan.lit.includes(role)?'lit':'dim';
    if(active&&['produce','sell'].includes(role)&&'disabled' in element)element.disabled=element.disabled||!canAct(step,role);
   }
  }
  return plan;
 }
 function renderUpgradeHint({panel,text,step,message,write}){
  if(!text){text=panel.querySelector('[data-common-upgrade-hint]');if(!text){text=document.createElement('p');panel.append(text)}}
  text.dataset.commonUpgradeHint='';text.hidden=step!=='mission11';
  if(text.hidden)text.style.removeProperty('display');
  if(!text.hidden){
   const gameWidth=document.querySelector('.phone').getBoundingClientRect().width;
   text.style.setProperty('--guide-game-width',gameWidth+'px');
   style(text,{position:'absolute',left:'-3.62%',top:'102.13%',width:'110.89%','min-height':(gameWidth*.1434)+'px',margin:'0',padding:'3% 4% 3% 16%',display:'flex','align-items':'center','justify-content':'center',background:'#fff',border:'1px solid #111','border-radius':(gameWidth*.0236)+'px','font-size':(gameWidth*.03)+'px','font-weight':'900','line-height':'1.4',color:'#000','text-align':'center'});
   write(text,message,true);
  }
  return text;
 }
 function renderBuild({bubble,button,step,complete,write}){
  const text=bubble.querySelector('span');
  style(bubble,{left:'14.05%',right:'1.96%',top:'62.64%',width:'auto','min-height':'14.34cqw',padding:'0',border:'0',background:'none'});
  style(text,{'display':'grid','place-items':'center','width':'100%','min-height':'14.34cqw',padding:'1.5cqw 2cqw 1.5cqw 11cqw','font-size':'3.05cqw','font-weight':'900','line-height':'1.4','text-align':'center',background:'#fff',border:'1px solid #111','border-radius':'2.36cqw'});
  style(bubble.querySelector('img'),{left:'-12.56cqw',top:'-7.8cqw',width:'24.38cqw',height:'24.38cqw'});
  style(button,{left:'6.846%',top:'72.319%',width:'86.07%',height:'7.388%',opacity:'1'});
  button.style.removeProperty('filter');
  write(text,complete?'完成啦！做得好！':step);
 }
 return Object.freeze({renderSvgEmphasis,productionRate,specialDrop,layout,createGuide,textFor,renderGuide,advance,sale,claim,canAct,renderBuild,presentation,renderPresentation,renderUpgradeHint});
})();
