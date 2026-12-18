// Default outing view reads the shared public map; My factories shows private progress.
(()=>{
 const M=FactoryOutingModel,initial=M.OPEN.includes(SeaOnboarding?.profile?.factory)?SeaOnboarding.profile.factory:'apple';
 const loaded=window.savedFactoryBook;
 let foreground=!document.hidden;
 let book=loaded||{version:1,owned:[initial],active:initial,coins:state.coins},busy=false,lastSaved=0;
 const clocks={apple:Date.now(),milk:Date.now()},rates={apple:null,milk:null};
 const language=()=>GameI18n.language;
 const words={ja:{outing:'お出掛け',back:'戻る',add:'工場追加',mine:'自分の工場',next:'次の工場を選ぼう！',agriculture:'農業',livestock:'畜産業',buy:'この工場を追加！',price:'必要コイン',locked:'準備中',owned:'所有済み',funds:'コインが足りません',save:'保存できませんでした。もう一度お試しください。',hint:'左右にスワイプして工場を選ぼう',enter:'この工場へ',wallet:'共通コイン'},zh:{outing:'外出',back:'返回',add:'新增工廠',mine:'自己的工廠',next:'選擇下一間工廠！',agriculture:'農業',livestock:'畜產業',buy:'新增這間工廠！',price:'所需金幣',locked:'尚未開放',owned:'已擁有',funds:'金幣不足',save:'無法保存，請重試。',hint:'左右滑動選擇自己的工廠',enter:'進入工廠',wallet:'共用金幣'},en:{outing:'Outing',back:'Back',add:'Add factory',mine:'My factories',next:'Choose your next factory!',agriculture:'Agriculture',livestock:'Livestock',buy:'Add this factory!',price:'Price',locked:'Coming soon',owned:'Owned',funds:'Not enough coins',save:'Could not save. Please try again.',hint:'Swipe to choose your factories',enter:'Enter factory',wallet:'Shared coins'}};
 const names={apple:['りんご工場','蘋果工廠','Apple factory'],strawberry:['いちご工場','草莓工廠','Strawberry factory'],tea:['茶葉工場','茶葉工廠','Tea factory'],coffee:['コーヒー豆工場','咖啡工廠','Coffee factory'],cocoa:['カカオ豆工場','可可工廠','Cocoa factory'],wool:['羊毛工場','羊毛工廠','Wool factory'],honey:['はちみつ工場','蜂蜜工廠','Honey factory'],pork:['豚肉工場','豬肉工廠','Pork factory'],egg:['卵工場','雞蛋工廠','Egg factory'],milk:['牛乳工場','牛奶工廠','Milk factory']};
 const t=key=>words[language()]?.[key]||words.en[key],name=id=>names[id][{ja:0,zh:1,en:2}[language()]??2];
 function attach(data){if(Object.getOwnPropertyDescriptor(data,'coins')?.get)return;Object.defineProperty(data,'coins',{enumerable:true,configurable:true,get:()=>state.coins,set:value=>{state.coins=Math.max(0,Number(value)||0)}})}
 window.FactoryOutingWallet={attach};
 if(loaded){state.coins=book.coins;if(loaded.milk&&Array.isArray(loaded.milk.tutorial?.owned||[]))milkBuild=loaded.milk;if(milkBuild.phase==='entering')milkBuild.phase='ready'}
 attach(window.MilkTutorial.getProgress());
 function snapshotRate(id){
  if(id==='apple')return {rate:state.phase==='operation'?baseCps():0,autoSell:state.phase==='operation'&&state.owned[4]>0&&factorySaleReady(),interval:autoSellInterval(),clock:state.autoSellTime,firstSize:currentCrateSize(),crateSize:sellingJuice()?40:50,price:crateBasePrice()+state.owned[2]*chefCrateBonus()};
  const data=MilkTutorial.getProgress(),level=milkBuild.previewLevel||1;
  return {rate:milkBuild.phase==='complete'?data.owned[0]*.2*FarmExperience.productionRate(level):0,autoSell:milkBuild.phase==='complete'&&level>1&&data.owned[4]>0&&(level===2||data.cheese?.startupTaps>=5),interval:120,clock:data.outingAutoSellTime||0,firstSize:level===2?40:50,crateSize:level===2?40:50,price:(level===2?100:50)+data.owned[2]*CHEF_COIN_BONUS};
 }
 function settle(id,now=Date.now()){
  const seconds=!foreground?0:Math.max(0,(now-clocks[id])/1000);clocks[id]=now;
  if(id===previewFarm||!book.owned.includes(id))return;
  const options=rates[id]||snapshotRate(id);if(!options.rate&&!options.autoSell)return;
  if(id==='apple'){
   const old=state.apples,result=M.production(old,seconds,options.rate,{...options,clock:state.autoSellTime});
   state.apples=result.stock;state.total+=seconds*options.rate;state.autoSellTime=result.clock;state.soldApples+=result.sold;state.soldProducts[sellingJuice()?'juice':farmStage()===3?'laptops':'apples']+=result.sold;state.coins+=result.coins;state.earnedCoins+=result.coins;
  }else{
   const data=MilkTutorial.getProgress(),level=milkBuild.previewLevel||1,key=level===2?'butter':level===3?'cheese':null;
   const product=key?(data[key]??={stock:0,total:0,sold:0,startupTaps:0,startupAt:null,firstOutput:false}):data;
   const result=M.production(product.stock||0,seconds,options.rate,{...options,clock:data.outingAutoSellTime||0});
   product.stock=result.stock;product.total=(product.total||0)+seconds*options.rate;product.sold=(product.sold||0)+result.sold;data.outingAutoSellTime=result.clock;data.deliveries[key||'milk']+=result.sold;state.coins+=result.coins;data.earned+=result.coins;
  }
 }
 function persist(candidate=book){
  const next={...candidate,active:previewFarm,coins:state.coins,apple:state,milk:milkBuild};
  try{localStorage.setItem(M.KEY,JSON.stringify(next));book=next;lastSaved=Date.now();return true}catch{notify(t('save'));return false}
 }
 function checkpoint(){for(const id of book.owned)settle(id);return persist()}
 function switchTo(id){
  if(!book.owned.includes(id)||busy)return;
  if(id!==previewFarm){
   MilkTutorial.settleFeed();window.MilkProducts?.settleFlights();settle(id);rates[previewFarm]=snapshotRate(previewFarm);clocks[previewFarm]=Date.now();
   if(wardrobeOpen)showWardrobe(false);
   switchFarmPreview(id);if(id==='milk')loadMilkBuildScene();
  }
  book.active=id;persist();close();updatePageTitle();render();MilkTutorial.render();
 }
 function buy(id){
  if(busy)return;busy=true;
  try{
   const result=M.purchase(book,id,state.coins);if(result.error){status.textContent=t(result.error==='funds'?'funds':result.error==='owned'?'owned':'locked');return}
   const before=state.coins,oldApple=state,oldMilk=milkBuild;
   if(id==='milk'){milkBuild={clicks:0,phase:'building',previewLevel:1};attach(MilkTutorial.getProgress())}
   else{state=fresh();state.outfit=oldApple.outfit;state.bodySizes=oldApple.bodySizes}
   state.coins=result.book.coins;
   if(!persist(result.book)){state=oldApple;milkBuild=oldMilk;state.coins=before;status.textContent=t('save');return}
   switchToPurchased(id);
  }finally{busy=false}
 }
 function switchToPurchased(id){busy=false;switchTo(id)}
 const dialog=document.createElement('dialog');dialog.className='outing-dialog';dialog.id='outingDialog';dialog.setAttribute('data-translated','');
 dialog.innerHTML='<div class="outing-screen"><header class="outing-hud"><img class="outing-hud-art" src="img/outing/hud.svg" alt=""><img class="outing-coin-art" src="img/svg/level-one-coin.svg" alt=""><span class="outing-level"></span><span class="outing-coins"></span><span class="outing-stock"></span></header><button class="outing-return"></button><nav class="outing-nav"><button class="outing-add"><img src="img/outing/add.svg" alt=""><span></span></button><button class="outing-mine"><img src="img/outing/mine.svg" alt=""><span></span></button></nav><div class="outing-map" tabindex="0"></div><p class="outing-hint"></p><div class="outing-map-status" role="status"></div><button class="outing-retry" hidden></button><section class="outing-picker" hidden><h2></h2><div class="outing-sector-options"></div><div class="outing-factory-options"></div><p class="outing-price"></p><p class="outing-status" role="status"></p><button class="outing-buy"></button><button class="outing-picker-back"></button></section></div>';
 document.body.append(dialog);settingsDialogObserver.observe(dialog,{attributes:true,attributeFilter:['open']});const q=s=>dialog.querySelector(s),map=q('.outing-map'),picker=q('.outing-picker'),status=q('.outing-status');let selection=null,pickerPage='sector',mapMode='all';
 const publicFeed=OutingPublic.create(handlers=>{if(!window.factoryCloud?.configured)throw Error('Cloud unavailable');return factoryCloud.subscribe(handlers)},()=>{if(dialog.open&&mapMode==='all')paint()});
 const button=(label,action,cls)=>{const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=label;b.onclick=action;return b};
 function product(id,level=1){return id}
 function globe(id,level=1){const e=document.createElement('span');e.className='outing-globe '+id+(level>1&&M.OPEN.includes(id)?' '+(id==='apple'?(level===2?'juice':'computer'):(level===2?'butter':'cheese')):'');const img=document.createElement('img');img.src='img/outing/map-'+(level>1?(id==='apple'?(level===2?'juice':'computer'):(level===2?'butter':'cheese')):id)+'.svg';img.alt='';img.draggable=false;e.append(img);return e}
 function avatar(){const svg=$('residentCharacter')?.contentDocument?.querySelector('#character>svg');return svg?svg.cloneNode(true):null}
 function paint(){
  const activeLevel=previewFarm==='apple'?farmStage():milkBuild.previewLevel||1;
  q('.outing-level').textContent='Lv.'+activeLevel;q('.outing-coins').textContent=number(state.coins);q('.outing-coins').setAttribute('aria-label',t('wallet'));
  const d=MilkTutorial.getProgress(),l=milkBuild.previewLevel||1;q('.outing-stock').textContent=number(Math.floor(previewFarm==='apple'?state.apples:l===1?d.stock:d[l===2?'butter':'cheese']?.stock||0));
  q('.outing-return').textContent='↩ '+t('back');q('.outing-add span').textContent=t('add');q('.outing-mine span').textContent=t('mine');q('.outing-hint').textContent='↔ '+t('hint');
  const previousScroll=map.scrollLeft,canvas=document.createElement('div');canvas.className='outing-map-canvas';map.replaceChildren(canvas);
  q('.outing-screen').dataset.mapMode=mapMode;q('.outing-mine').setAttribute('aria-pressed',String(mapMode==='mine'));
  const player=localStorage.getItem('sea-game-world-name')||SeaOnboarding?.profile?.name||'魚人',feed=publicFeed.snapshot();
  const entries=mapMode==='mine'?book.owned.map(id=>({id,level:id==='apple'?farmStage():milkBuild.previewLevel||1,player})):feed.factories.map(f=>({id:f.id,level:f.stage,player:f.name,type:f.type||['apple','juice','computer'][f.stage-1],public:true}));
  const pages=Math.max(1,Math.ceil(entries.length/5));canvas.style.width=pages*100+'%';
  entries.forEach((entry,i)=>{
   const {id,level}=entry,b=entry.public?document.createElement('article'):button('',()=>switchTo(id),'outing-owned-factory');b.className='outing-owned-factory';
   b.setAttribute('aria-label',entry.public?entry.player+' · Lv.'+level:name(id)+' · '+t('enter'));if(!entry.public)b.setAttribute('aria-current',String(id===previewFarm));
   const tag=document.createElement('span');tag.className='outing-name';tag.textContent=entry.player+(language()==='ja'?'の工場':' · '+(entry.public?'Lv.'+level:name(id)));
   let art;if(entry.public){art=document.createElement('span');art.className='outing-globe';const image=document.createElement('img');image.alt='';image.draggable=false;const type=['apple','juice','computer','milk','butter','cheese'].includes(entry.type)?entry.type:'apple';image.src='img/homepage/'+type+'.svg';art.append(image)}else art=globe(id,level);
   b.append(tag,art);
   if(!entry.public){const fish=avatar();if(fish){const host=document.createElement('span');host.className='outing-avatar';host.append(fish);b.append(host)}}
   const positions=[[130,200],[-3,281],[274,281],[40,482],[221,562]],position=positions[i%5],page=Math.floor(i/5);
   b.style.left=(position[0]+page*402)/(pages*402)*100+'%';b.style.top=position[1]/874*100+'%';b.style.width=143.4/(pages*402)*100+'%';canvas.append(b);
  });
  map.scrollLeft=previousScroll;
  const copy={ja:{loading:'工場を読み込み中…',error:'工場を読み込めませんでした',empty:'公開された工場はまだありません',retry:'再試行'},zh:{loading:'正在讀取工廠…',error:'未能讀取公開工廠',empty:'暫時未有公開工廠',retry:'重試'},en:{loading:'Loading factories…',error:'Could not load factories',empty:'No public factories yet',retry:'Retry'}}[language()];
  q('.outing-map-status').textContent=mapMode==='all'?(feed.status==='error'?copy.error:feed.status==='loading'?copy.loading:entries.length?'':copy.empty):'';
  q('.outing-retry').textContent=copy.retry;q('.outing-retry').hidden=mapMode!=='all'||feed.status!=='error';

 }
 function showPicker(page='sector'){
  picker.dataset.page=page;pickerPage=page;selection=null;picker.hidden=false;map.inert=true;q('.outing-nav').inert=true;q('.outing-return').disabled=true;status.textContent='';const sectors=q('.outing-sector-options'),choices=q('.outing-factory-options');sectors.replaceChildren();choices.replaceChildren();q('.outing-buy').hidden=true;q('.outing-price').textContent='';q('.outing-picker-back').textContent=t('back');if(language()==='ja'){const backArt=document.createElement('img');backArt.src='img/outing/back.svg';backArt.alt=t('back');q('.outing-picker-back').replaceChildren(backArt)}q('.outing-add').setAttribute('aria-expanded','true');
  q('.outing-picker h2').textContent=t(page==='sector'?'next':page);if(page!=='sector'){const heading=document.createElement('img');heading.src='img/outing/heading-'+page+'.svg';heading.alt=t(page);q('.outing-picker h2').replaceChildren(heading)}q('.outing-picker h2').classList.toggle('outing-next-title',page==='sector'&&language()==='ja');if(page==='sector'&&language()==='ja'){const banner=document.createElement('img');banner.src='img/outing/next.svg';banner.alt=t('next');q('.outing-picker h2').replaceChildren(banner)}sectors.hidden=page!=='sector';choices.hidden=page==='sector';
  if(page==='sector')for(const id of ['agriculture','livestock']){const b=button('',()=>showPicker(id),'outing-sector');const img=document.createElement('img');img.src='img/outing/'+id+'.svg';img.alt=t(id);b.append(img);sectors.append(b)}
  else for(const id of page==='agriculture'?['apple','strawberry','tea','coffee','cocoa']:['wool','honey','pork','egg','milk']){
   const owned=book.owned.includes(id),locked=!M.OPEN.includes(id),b=button('',()=>{
    selection=id;for(const n of choices.children)n.classList.toggle('selected',n===b);q('.outing-buy').hidden=false;q('.outing-buy').textContent=t('buy');q('.outing-buy').disabled=state.coins<M.PRICE;const coin=document.createElement('img');coin.src='img/svg/level-one-coin.svg';coin.alt='';q('.outing-price').replaceChildren(document.createTextNode(t('price')+': '),coin,document.createTextNode(number(M.PRICE)));status.textContent=state.coins<M.PRICE?t('funds'):'';
   },'outing-choice');b.disabled=owned||locked;b.setAttribute('aria-label',name(id)+(owned?' · '+t('owned'):locked?' · '+t('locked'):''));b.dataset.factory=id;const art=document.createElement('img');art.className='outing-choice-vector';art.src='img/outing/choice-'+id+'.svg';art.alt='';b.append(art);if(owned||locked){const badge=document.createElement('small');badge.textContent=(locked?'🔒 ':'✓ ')+t(owned?'owned':'locked');b.append(badge)}choices.append(b);
  }
 }
 function dismissPicker(){picker.hidden=true;map.inert=false;q('.outing-nav').inert=false;q('.outing-return').disabled=false;q('.outing-add').setAttribute('aria-expanded','false')}
 function updatePageTitle(){document.title='海発 KAIHATSU｜'+(dialog.open?t('outing'):name(previewFarm))}
 function close(){publicFeed.stop();dialog.close();dismissPicker();syncSettingsLauncher();updatePageTitle()}
 function open(){if(wardrobeOpen)showWardrobe(false);checkpoint();mapMode='all';paint();dismissPicker();dialog.setAttribute('aria-label',t('outing'));dialog.showModal();syncSettingsLauncher();updatePageTitle();q('.outing-return').focus();publicFeed.start()}
 q('.outing-return').onclick=close;q('.outing-add').onclick=()=>showPicker();q('.outing-mine').onclick=()=>{dismissPicker();mapMode=mapMode==='all'?'mine':'all';if(mapMode==='mine')publicFeed.stop();paint();map.scrollTo({left:0,behavior:'smooth'});if(mapMode==='all')publicFeed.start()};q('.outing-retry').onclick=()=>publicFeed.start();q('.outing-picker-back').onclick=()=>pickerPage==='sector'?dismissPicker():showPicker();q('.outing-buy').onclick=()=>{if(selection)buy(selection)};
 dialog.addEventListener('cancel',()=>{publicFeed.stop();dismissPicker()});dialog.addEventListener('close',()=>{syncSettingsLauncher();updatePageTitle()});window.addEventListener('factory-player-name-changed',updatePageTitle);
 const launch=document.createElement('button');launch.className='outing-construction-entry';launch.type='button';launch.innerHTML='<img src="img/svg/dairy-submarine.svg" alt="">';launch.onclick=open;document.querySelector('.phone').append(launch);
 function syncEntry(){launch.setAttribute('aria-label',t('outing'));const native=previewFarm==='apple'?$('openShop'):document.querySelector((milkBuild.previewLevel||1)>1?'.dairy-outdoor':'.milk-outdoor-entry');launch.hidden=wardrobeOpen||!!native?.getClientRects().length;for(const e of document.querySelectorAll('#openShop,#wardrobeOutdoor'))e.setAttribute('aria-label',t('outing'))}
 syncEntry();setInterval(syncEntry,1000);
 document.addEventListener('click',event=>{if(event.target.closest('#openShop,#wardrobeOutdoor,.milk-outdoor-entry,.dairy-outdoor')){event.preventDefault();event.stopImmediatePropagation();open()}},true);
 // Native touch scrolling plus pointer dragging on desktop, with click suppression after a drag.
 let drag=null,dragged=false;map.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();map.scrollTo({left:e.key==='Home'?0:e.key==='End'?map.scrollWidth:map.scrollLeft+(e.key==='ArrowRight'?1:-1)*map.clientWidth*.8,behavior:'smooth'})}});map.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag={x:e.clientX,left:map.scrollLeft};dragged=false});
 map.addEventListener('pointermove',e=>{if(!drag)return;if(Math.abs(e.clientX-drag.x)>6){dragged=true;map.setPointerCapture(e.pointerId);map.scrollLeft=drag.left+drag.x-e.clientX}});map.addEventListener('pointerup',()=>{drag=null});map.addEventListener('pointercancel',()=>{drag=null});map.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopImmediatePropagation();dragged=false}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint();foreground=!document.hidden;clocks.apple=clocks.milk=Date.now()});window.addEventListener('pagehide',checkpoint);
 setInterval(()=>{checkpoint();if(dialog.open){q('.outing-coins').textContent=number(state.coins);if(selection)q('.outing-buy').disabled=state.coins<M.PRICE}},15000);
 if(book.active!==previewFarm){switchFarmPreview(book.active);if(book.active==='milk')loadMilkBuildScene()}
 updatePageTitle();rates.apple=snapshotRate('apple');rates.milk=snapshotRate('milk');persist();
 window.FactoryOuting={open,checkpoint,owned:()=>[...book.owned],getSummary:()=>({mode:mapMode,publicCount:publicFeed.snapshot().factories.length,owned:[...book.owned],active:previewFarm,coins:state.coins,price:M.PRICE})};
})();
