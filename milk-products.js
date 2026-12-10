'use strict';

// Dairy levels share controls, currency and workers; each product keeps its own stock.
window.MilkProducts=(()=>{
 const host=$('milkFarmPreview');
 const configs={
  2:{product:'butter',scene:'milk-butter-animated',icon:'butter-packet-original',crateSize:JUICE_CRATE_SIZE,price:COINS_PER_JUICE_CRATE,target:[213,277],copy:{ja:['バターを作る','バターを売る','箱'],en:['Make butter','Sell butter',' boxes'],zh:['製作牛油','出售牛油','箱']}},
  3:{product:'cheese',scene:'milk-cheese-animated',icon:'cheese-wheel-original',crateSize:APPLE_CRATE_SIZE,price:COINS_PER_CRATE,target:[89,215],copy:{ja:['チーズを作る','チーズを売る','箱'],en:['Make cheese','Sell cheese',' boxes'],zh:['製作芝士','出售芝士','箱']}}
 };
 const asset=name=>'img/svg/'+name+'.svg?v=1.0.351';
 let level=2,config=configs[2],lastPaint='',autoSellClock=0,session=null;
 const view=document.createElement('div');view.className='milk-product-preview';view.hidden=true;
 view.innerHTML=`<div class="dairy-scene" aria-hidden="true"></div>
  <div class="dairy-hud"><span class="dairy-header-art" aria-hidden="true"></span><button class="dairy-level-entry" aria-label="レベルアップ"></button><span class="dairy-level-title">Lv.2</span><span class="dairy-coins" role="status"></span><span class="dairy-stock" role="status"></span></div>
  <button class="dairy-outdoor" aria-label="お出掛け"><img src="img/svg/dairy-submarine.svg" alt=""><span></span></button><button class="dairy-wardrobe" aria-label="着替え"><img src="img/svg/dairy-mirror.svg" alt=""><span></span></button>
  <button class="dairy-produce"><img class="dairy-material-icon" src="img/svg/milk-butter-input.svg?v=1.0.351" alt=""><span class="dairy-produce-title"></span><small></small></button>
  <button class="dairy-sell"><span class="dairy-sale-art" aria-hidden="true"></span><span class="dairy-sale-stack" aria-hidden="true"><span class="dairy-packet-art"></span><span class="dairy-packet-art"></span><span class="dairy-packet-art"></span></span><span class="dairy-sale-title"></span><span class="dairy-sale-count"></span><span class="dairy-sale-unit" aria-hidden="true"></span><span class="dairy-sale-reward-title"></span><span class="dairy-sale-reward"><img src="img/svg/level-one-coin.svg" alt=""><b></b></span><span class="dairy-sale-cta" aria-hidden="true"></span></button>`;
 host.append(view);
 const q=selector=>view.querySelector(selector);
 const art=q('.dairy-scene'),button=q('.dairy-produce'),sell=q('.dairy-sell'),flights=new Map();
 function progress(){
  const data=window.MilkTutorial.getProgress();
  data[config.product]??={stock:0,total:0,sold:0,startupTaps:0,startupAt:null,firstOutput:false};
  if(session!==data){session=data;autoSellClock=0;lastPaint=''}
  return data;
 }
 function output(){return progress()[config.product]}
 function saleReady(){return level===2||output().startupTaps>=FACTORY_STARTUP_TAPS}
 function crates(){return saleReady()?Math.floor((output().stock+1e-9)/config.crateSize):0}
 function reward(){return crates()*(config.price+progress().owned[2]*CHEF_COIN_BONUS)}
 function refresh(){
  if(view.hidden)return;
  const data=progress(),product=output(),stock=product.stock;
  const key=[level,Math.floor(stock),data.coins,data.owned[2],product.startupTaps,product.firstOutput,GameI18n.language].join('|');
  if(key===lastPaint)return;lastPaint=key;
  const root=art.querySelector('svg');
  if(level===3&&root){
   const running=product.startupTaps>=FACTORY_STARTUP_TAPS;
   if(running&&!root.classList.contains('cheese-operating'))root.style.setProperty('--cheese-startup-offset',Math.min(0,product.startupAt-Date.now())+'ms');
   root.classList.toggle('cheese-operating',running);
  }
  for(const slot of art.querySelectorAll('[data-butter-stack-slot],[data-dairy-stack-slot]')){
   const visible=Math.min(3,Math.floor((stock+1e-9)/(config.crateSize/3)));
   slot.style.visibility=Number(slot.dataset.butterStackSlot??slot.dataset.dairyStackSlot)<visible?'visible':'hidden';
  }
  const language=GameI18n.language,copy=config.copy[language];
  const common={ja:['タップして牛乳を入れよう！','獲得コイン','牛乳を5回入れて、工場を動かすのじゃ！','よし！最初のチーズを作っておるぞ！'],en:['Tap to add milk!','Coins earned','Tap 5 times to start!','Making the first cheese…'],zh:['點擊投入牛奶！','獲得金幣','投入牛奶5次，啟動工場吧！','好！正在製作第一塊芝士！']}[language];
  q('.dairy-level-title').textContent='Lv.'+level;
  q('.dairy-level-entry').hidden=false;
  q('.dairy-level-entry').disabled=level>=3;
  renderLevelBadge(q('.dairy-level-entry'),level,level<3&&data.coins>=FARM_LEVEL_UP_PRICES[level]);
  const header=asset('milk-bottle-hud-art');
  setActionArt(q('.dairy-header-art'),header,false);

  q('.dairy-outdoor span').textContent=({ja:'お出掛け',en:'Outing',zh:'外出'})[language];
  q('.dairy-wardrobe span').textContent=({ja:'着替え',en:'Closet',zh:'衣櫃'})[language];
  q('.dairy-produce-title').textContent=copy[0];button.querySelector('small').textContent=common[0];button.setAttribute('aria-label',copy[0]);
  q('.dairy-coins').textContent=number(data.coins);q('.dairy-coins').setAttribute('aria-label',common[1]+' '+number(data.coins));
  q('.dairy-stock').textContent=number(Math.floor(stock));q('.dairy-stock').setAttribute('aria-label',copy[0]+' '+Math.floor(stock));
  q('.dairy-sale-title').textContent=copy[1];setSellLabel(q('.dairy-sale-count'),crates()+copy[2]+'='+Math.floor(stock)+'/'+config.crateSize);
  q('.dairy-sale-reward-title').textContent=common[1];setSellLabel(q('.dairy-sale-reward b'),'+'+number(reward()));
  sell.disabled=crates()===0;sell.setAttribute('aria-label',copy[1]+' '+crates()+copy[2]+' +'+reward());
  prompt.hidden=level!==3||product.startupTaps>=FACTORY_STARTUP_TAPS;
  prompt.querySelector('span').textContent=product.startupTaps<FACTORY_STARTUP_TAPS?common[2]+' '+product.startupTaps+'/'+FACTORY_STARTUP_TAPS:common[3];
 }
 const prompt=document.createElement('div');prompt.className='dairy-startup-prompt';prompt.innerHTML='<img src="img/svg/build-guide-fish.svg" alt=""><span role="status"></span>';view.append(prompt);
 function render(nextLevel){
  const wasHidden=view.hidden,changed=nextLevel!==level;
  const active=previewFarm==='milk'&&Boolean(configs[nextLevel]);
  if(!active||nextLevel!==level){settleFlights();autoSellClock=0}
  view.hidden=!active;host.classList.toggle('milk-product-active',active);
  if(!active){lastPaint='';return}
  level=nextLevel;config=configs[level];view.dataset.product=config.product;
  progress();setActionArt(art,asset(config.scene),false);
  renderButtonArt(button,asset('butter-produce-frame'));
  setActionArt(q('.dairy-sale-art'),asset('butter-sell-frame'),false);
  setActionArt(q('.dairy-sale-cta'),asset('sell-apple-juice-boxes-cta'));
  for(const icon of view.querySelectorAll('.dairy-packet-art,.dairy-sale-unit'))setActionArt(icon,asset(config.icon),false);
  lastPaint='';refresh();
  if(wasHidden||changed)showEntrance();
 }
 function showEntrance(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const rect=host.getBoundingClientRect();
  for(const [x,y] of [[90,240],[200,240],[295,260],[135,365],[260,400],[200,500]])showConstructionDust(rect.left+x/402*rect.width,rect.top+y/874*rect.height,'renovation',1.4);
  for(const [x,y] of [[80,330],[300,370],[120,480],[290,510]])showConstructionDust(rect.left+x/402*rect.width,rect.top+y/874*rect.height,'renovationOuter',1.6);
  actionArtCache.get(asset(config.scene))?.then(()=>{
   if(view.hidden)return;
   const paint=art.querySelector('[data-dairy-factory]')||art;
   paint.style.transformOrigin='200px 360px';
   paint.animate([{transform:'scale(.88)',opacity:.25},{transform:'scale(1.025)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],{duration:650,easing:'ease-out'});
  });
 }
 function addProduct(product,quantity){product.stock+=quantity;product.total+=quantity}
 function settleFlights(){for(const finish of Array.from(flights.values()))finish()}
 function sellProduct(){
  if(view.hidden||crates()<1)return;
  const data=progress(),product=output(),sold=crates()*config.crateSize,earned=reward();
  product.stock-=sold;product.sold+=sold;data.deliveries[config.product]+=sold;data.coins+=earned;data.earned+=earned;
  playCashRegisterSound();refresh();window.MilkTutorial.render();
 }
 button.addEventListener('click',()=>{
  if(view.hidden)return;
  const data=progress(),product=output(),quantity=window.MilkEvents?.clickPower(1+data.owned[1])||1+data.owned[1],target=config.target;
  if(level===3){
   // Match the laptop factory: each press produces stock; five presses start the line.
   addProduct(product,quantity);
   if(product.startupTaps<FACTORY_STARTUP_TAPS){
    product.startupTaps++;
    if(product.startupTaps===FACTORY_STARTUP_TAPS)product.startupAt=Date.now();
   }
   refresh();
  }
  const creditOnArrival=level===2;
  const bottle=document.createElement('img');bottle.src=asset('milk-butter-input');bottle.alt='';bottle.className='dairy-input-flight';view.append(bottle);
  const w=host.clientWidth,h=host.clientHeight;
  const animation=bottle.animate([
   {transform:`translate(${w*.312}px,${h*596/874}px) translate(-50%,-50%) rotate(-20deg) scale(.8)`,opacity:1},
   {transform:`translate(${w*(target[0]/402+.07)}px,${h*(target[1]/874-.09)}px) translate(-50%,-50%) rotate(15deg) scale(1)`,opacity:1,offset:.65},
   {transform:`translate(${w*target[0]/402}px,${h*target[1]/874}px) translate(-50%,-50%) rotate(100deg) scale(.35)`,opacity:0}
  ],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:900,easing:'ease-in-out',fill:'both'});
  const finish=()=>{
   if(!flights.has(bottle))return;flights.delete(bottle);bottle.remove();animation.cancel();
   if(milkBuild.tutorial!==data)return;
   if(creditOnArrival)addProduct(product,quantity);
   refresh();
   if(view.hidden)return;
   const splash=document.createElement('span');splash.className='dairy-pot-splash';splash.style.left=(target[0]/402*100-6)+'%';splash.style.top=(target[1]/874*100-1.5)+'%';view.append(splash);splash.addEventListener('animationend',()=>splash.remove(),{once:true});
  };
  flights.set(bottle,finish);animation.finished.then(finish,()=>{});playPopSound();
 });
 sell.addEventListener('click',sellProduct);
 q('.dairy-level-entry').addEventListener('click',()=>window.MilkTutorial.openUpgrade());
 q('.dairy-wardrobe').addEventListener('click',()=>showWardrobe(true));
 q('.dairy-outdoor').addEventListener('click',()=>notify('未开放'));
 function update(dt){
  if(view.hidden)return;
  const data=progress(),product=output();
  const speed=window.MilkEvents?.multiplier()>1?FEVER_ANIMATION_RATE:1;
  if(product.startupAt!==null)product.startupAt-=dt*(speed-1)*1000;
  addProduct(product,data.owned[0]*.2*FarmExperience.productionRate(level)*dt*(window.MilkEvents?.multiplier()||1));
  // The laptop line opens at 6 seconds; its first product clears the opening at 9.6.
  if(level===3&&product.startupAt!==null&&Date.now()-product.startupAt>=COMPUTER_STARTUP_DURATION_MS+3600)product.firstOutput=true;
  if(data.owned[4]>0){autoSellClock+=dt*speed;if(autoSellClock>=AUTO_SELL_INTERVAL){autoSellClock%=AUTO_SELL_INTERVAL;sellProduct()}}else autoSellClock=0;
  refresh();
 }
 render(milkBuild.previewLevel||1);
 return {render,update,settleFlights};
})();
