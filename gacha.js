// Closet artwork: machine and capsule extracted from the supplied SVG designs.
const GACHA_PRICE=100;
const wardrobeRewardItems=WARDROBE_CATEGORIES
 .flatMap(group=>group.items.filter(item=>item.id).map(item=>({...item,category:group.id,key:wardrobeItemKey(group.id,item.id)})));
const gachaPool=wardrobeRewardItems.filter(item=>!item.missionOnly);
const GACHA_SUIT_GUARANTEE=4;
const GACHA_PITY_KEY='sea-game-gacha-suit-pity-v1';
function readGachaSuitMisses(){
 try{const value=JSON.parse(localStorage.getItem(GACHA_PITY_KEY));return Number.isInteger(value)&&value>=0&&value<GACHA_SUIT_GUARANTEE?value:0}catch{return 0}
}
function selectGachaReward(pool,misses,random=Math.random){
 const guaranteed=misses>=GACHA_SUIT_GUARANTEE-1;
 let candidates=guaranteed?pool.filter(item=>item.category==='suit'):pool;
 // The gift prefers unowned items, but a suit guarantee must still hold.
 if(guaranteed&&!candidates.length)candidates=gachaPool.filter(item=>item.category==='suit');
 const item=candidates[Math.floor(random()*candidates.length)];
 return {item,guaranteed,before:misses,misses:item.category==='suit'?0:misses+1};
}
function commitGachaSuitPity(result){
 try{localStorage.setItem(GACHA_PITY_KEY,JSON.stringify(result.misses))}catch{}
}
const gachaCopy=(zh,ja,en)=>GameI18n.language==='ja'?ja:GameI18n.language==='en'?en:zh;
let missionGachaReward=null;
let gachaStage='machine',gachaReward=null,gachaRevealTimer=0,gachaSpinTimer=0;
const GACHA_OPEN_DURATION=850;
const GACHA_SPIN_DURATION=1100;
function normalizeGacha(){
 state.gachaOwned=Array.isArray(state.gachaOwned)?[...new Set(state.gachaOwned.filter(key=>wardrobeRewardItems.some(item=>item.key===key)))]:[];
 state.draws=Number.isInteger(state.draws)&&state.draws>=0?state.draws:0;
 state.gachaColor=Number.isInteger(state.gachaColor)&&state.gachaColor>=0&&state.gachaColor<8?state.gachaColor:0;
 const pending=gachaPool.find(item=>item.key===state.gachaPending);
 if(!pending)state.gachaPending=null;
 return pending;
}
function openGacha(){
 missionGachaReward=null;
 const pending=normalizeGacha();
 // Reopening starts a fresh visit; only an unopened paid capsule is resumed.
 gachaReward=pending||null;gachaStage=pending?'capsule':'machine';
 const box=document.querySelector('.phone').getBoundingClientRect();
 $('gachaDialog').style.setProperty('--gacha-width',box.width+'px');
 $('gachaDialog').style.setProperty('--gacha-height',box.height+'px');
 renderGacha();if(!$('gachaDialog').open)$('gachaDialog').showModal();
}
function closeGacha(){
 if(missionGachaReward&&gachaStage!=='result')return;
 if(window.PresentTutorial&&!PresentTutorial.canClose())return;
 clearTimeout(gachaRevealTimer);clearTimeout(gachaSpinTimer);
 if(gachaStage==='spinning')gachaStage='capsule';
 if(gachaStage==='opening')gachaStage='result';
 $('gachaDialog').close();
 const returnTarget=wardrobeOpen?$('wardrobeGacha'):previewFarm==='milk'?document.querySelector('.milk-wardrobe-entry'):$('openGacha');
 returnTarget?.focus({preventScroll:true});
}
function setGachaButtonArt(button,asset,label){
 button.setAttribute('aria-label',label);
 setActionArt(button,asset+'?v=1.0.351',false);
}
// Suit thumbnails show the complete dressed Sakajin; accessories keep their own art.
function renderGachaRewardArt(item){
 const image=$('gachaItemArt');
 image.parentElement.classList.toggle('gacha-skin-swatch',item.category==='skin');
 if(image.getAttribute('src')!==item.icon)image.src=item.icon;
 image.alt=t(item.name);
}
function openMissionCostumeReward(key){
 const item=wardrobeRewardItems.find(item=>item.key===key&&item.missionOnly);if(!item)return;
 missionGachaReward=item;gachaReward=item;gachaStage='capsule';
 const box=document.querySelector('.phone').getBoundingClientRect();
 $('gachaDialog').style.setProperty('--gacha-width',box.width+'px');$('gachaDialog').style.setProperty('--gacha-height',box.height+'px');
 renderGacha();if(!$('gachaDialog').open)$('gachaDialog').showModal();
 $('gachaCapsuleButton').focus({preventScroll:true});
}
const missionFront=document.createElement('img');missionFront.className='mission-capsule-front';missionFront.alt='';missionFront.src='img/gacha/mission-front.svg?v=1.0.351';$('gachaResult').append(missionFront);
function renderGacha(){
 $('gachaDialog').classList.toggle('mission-reward',!!missionGachaReward);

 const spinning=gachaStage==='spinning',machine=gachaStage==='machine',capsule=gachaStage==='capsule',result=gachaStage==='result',opening=gachaStage==='opening';
 const enough=wardrobeWallet().coins>=GACHA_PRICE;
 const title=gachaCopy('扭蛋机','ガチャ','Gacha');
 setText($('gachaTitle'),title);$('gachaDialog').setAttribute('aria-label',title);
 $('gachaDialog').dataset.stage=gachaStage;
 $('gachaDraw').setAttribute('aria-busy',String(spinning));
 setText($('gachaBalance'),number(wardrobeWallet().coins));
 const color=state.gachaColor||0;
 for(const [el,file] of [[$('gachaEjected'),`capsule-${color}`],[$('gachaCapsuleButton').querySelector('img'),`capsule-${color}`],[$('gachaCapsuleTop'),`capsule-top-${color}`],[$('gachaCapsuleBottom'),`capsule-bottom-${color}`]]){
  const missionFile=el===$('gachaCapsuleTop')?'mission-top':el===$('gachaCapsuleBottom')?'mission-bottom':'mission-capsule';
  const src=`img/gacha/${missionGachaReward?missionFile:file}.svg?v=1.0.351`;if(el.getAttribute('src')!==src)el.src=src;
 }
 setText($('gachaPrice'),gachaCopy('每次 100 金幣 · 最多四抽必有套裝','1回100コイン・4回以内にスーツ確定','100 coins per draw · a suit within 4 draws'));
 $('gachaMachineRig').hidden=!(machine||spinning);$('gachaEjected').hidden=!spinning;$('gachaCapsuleButton').hidden=!capsule;$('gachaResult').hidden=!(result||opening);
 $('gachaWear').disabled=opening;$('gachaAgain').disabled=opening||!enough;
 $('gachaDraw').hidden=!(machine||spinning);$('gachaDraw').disabled=spinning||!enough||!gachaPool.length;
 setGachaButtonArt($('gachaDraw'),`img/gacha/draw-${enough&&!spinning?'ready':'disabled'}.svg`,spinning?gachaCopy('转动中…','まわしています…','Spinning…'):enough?gachaCopy('转动扭蛋！','ガチャを回す！','Draw!'):gachaCopy('金币不足','コインが足りません','Not enough coins'));
 setText($('gachaHint'),spinning?gachaCopy('胶囊正在滚出来！','カプセルが出てくるよ！','Here comes your capsule!'):machine?gachaCopy('抽到的服装会永久解锁。可能抽到重复服装。','アイテムはコレクションに追加。同じ物が出る場合があります。','Items join your permanent collection. Duplicates are possible.'):capsule?gachaCopy('点击胶囊，看看抽到了什么！','カプセルをタップして開けよう！','Tap the capsule to open it!'):gachaCopy('已解锁并加入收藏','コレクションに追加しました','Added to your permanent collection'));
 $('gachaCapsuleButton').setAttribute('aria-label',gachaCopy('打开胶囊','カプセルを開ける','Open capsule'));
 setGachaButtonArt($('gachaWear'),missionGachaReward?'img/gacha/mission-wear.svg':'img/gacha/wear-button.svg',gachaCopy('立即穿上！','すぐ着る！','Wear now!'));
 setGachaButtonArt($('gachaAgain'),'img/gacha/again-button.svg',gachaCopy('再抽一次','も一度回す','Draw again'));
 $('gachaAgain').title=enough?'':gachaCopy('金币不足（需要100）','コインが足りません（100コイン必要）','Not enough coins (100 required)');
 setGachaButtonArt($('gachaClose'),'img/closet/back-button.svg',missionGachaReward?gachaCopy('返回工場','工場に戻る','Back to farm'):gachaCopy('返回衣橱','クローゼットに戻る','Back to closet'));
 if((result||opening)&&gachaReward){
  renderGachaRewardArt(gachaReward);
  setText($('gachaItemName'),t(gachaReward.name));
  $('gachaNew').dataset.rarity=gachaReward.rarity;
  setText($('gachaNew'),gachaReward.rarity+' · '+(gachaReward.isNew?gachaCopy('新服装！','NEW!','New item!'):gachaCopy('已拥有的服装','持っているアイテム','Already collected')));
 }
 window.PresentTutorial?.render();
}
function drawGacha(){
 if(gachaStage!=='machine'||!$('gachaDialog').open||window.PresentTutorial&&!PresentTutorial.canDraw())return;
 normalizeGacha();
 const gift=window.PresentTutorial?.freeDrawAvailable();
 if(!gift&&wardrobeWallet().coins<GACHA_PRICE||!gachaPool.length){renderGacha();return}
 const giftPool=gift?gachaPool.filter(item=>item.category!=='skin'):gachaPool;
 const unseen=gift?giftPool.filter(item=>!isWardrobeItemUnlocked(item.category,item.id)):[];
 const pool=unseen.length?unseen:giftPool;
 const previewGift=window.PresentTutorial?.isDemo();
 const result=selectGachaReward(pool,previewGift?0:readGachaSuitMisses());
 const item=result.item;
 // Commit payment and reward together before allowing another input.
 if(!gift)wardrobeWallet().coins-=GACHA_PRICE;
 if(!previewGift)commitGachaSuitPity(result);
 state.draws++;state.gachaPending=item.key;state.gachaColor=gift?0:Math.floor(Math.random()*8);
 if(gift)PresentTutorial.onDraw(item);
 gachaReward=item;stopCapsuleOpenSound();playGachaMechanicalSound();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 gachaStage=reduced?'capsule':'spinning';save();render();renderWardrobeWallet();renderGacha();
 if(reduced)window.PresentTutorial?.onCapsule();
 clearTimeout(gachaSpinTimer);
 if(!reduced){
  const pending=state.gachaPending;
  gachaSpinTimer=setTimeout(()=>{
   if(gachaStage!=='spinning'||state.gachaPending!==pending)return;
   gachaStage='capsule';renderGacha();window.PresentTutorial?.onCapsule();
  },GACHA_SPIN_DURATION);
 }
}
function revealGacha(){
 if(gachaStage!=='capsule'||(!missionGachaReward&&!state.gachaPending))return;
 stopGachaMechanicalSound();
 const item=missionGachaReward||normalizeGacha();if(!item)return;
 playCapsuleOpenSound();
 const isNew=missionGachaReward?!!wardrobeWallet().missionRewardWasNew:!isWardrobeItemUnlocked(item.category,item.id);
 unlockWardrobeItem(item.category,item.id);
 if(isNew)markGachaCategoryNew(item.category);
 if(missionGachaReward)wardrobeWallet().missionRewardPending=null;
 gachaReward={...item,isNew};if(!missionGachaReward)state.gachaPending=null;gachaStage=matchMedia('(prefers-reduced-motion: reduce)').matches?'result':'opening';
 // Opening a prize selects its collection page even when it is not worn.
 wardrobeRarity=item.rarity;wardrobeMode=item.category==='suit'?'suit':'single';wardrobeCategory=item.category;
 wardrobeSelected=item.key;save();renderWardrobe();renderGacha();window.PresentTutorial?.onReveal();
 clearTimeout(gachaRevealTimer);
 if(gachaStage==='opening')gachaRevealTimer=setTimeout(()=>{
  if(gachaStage!=='opening')return;gachaStage='result';renderGacha();
 },GACHA_OPEN_DURATION);
}
function wearGacha(){
 if(gachaStage!=='result'||!gachaReward||!isWardrobeItemUnlocked(gachaReward.category,gachaReward.id))return;
 const fish=document.querySelector('.fish-character')?.contentWindow;
 if(!fish?.characterWardrobeReady?.())return;
 // Restore the exact garment, rather than toggling an already worn item off.
 rememberWardrobeOutfit();
 if(gachaReward.category==='suit'){
  state.outfit=fish.restoreCharacterOutfit({skin:gachaReward.defaultSkin?null:fish.getCharacterOutfit().skin,suit:gachaReward.id,...gachaReward.pieces});
 }else{
  const current=fish.getCharacterOutfit();
  state.outfit=current[gachaReward.category]===gachaReward.id?current:fish.toggleCharacterGarment(gachaReward.category,gachaReward.id);
 }
 if(missionGachaReward){state.personalOutfit={...state.outfit};state.outfitOrigin='personal'}
 wardrobeRarity=gachaReward.rarity;wardrobeMode=gachaReward.category==='suit'?'suit':'single';wardrobeCategory=gachaReward.category;wardrobeSelected=gachaReward.key;save();renderWardrobe();closeGacha();
 $('wardrobeSlots').querySelector(`[data-wardrobe-item="${gachaReward.key}"]`)?.scrollIntoView({block:'nearest'});
}
$('wardrobeGacha').onclick=openGacha;$('gachaClose').onclick=closeGacha;
$('gachaDraw').onclick=drawGacha;$('gachaCapsuleButton').onclick=revealGacha;$('gachaWear').onclick=wearGacha;
$('gachaAgain').onclick=()=>{
 if(missionGachaReward||gachaStage!=='result'||wardrobeWallet().coins<GACHA_PRICE||$('gachaDialog').classList.contains('present-tutorial'))return;
 gachaStage='machine';gachaReward=null;renderGacha();$('gachaDraw').focus({preventScroll:true});
};
$('gachaDialog').addEventListener('close',()=>{stopGachaMechanicalSound();stopCapsuleOpenSound()});
$('gachaDialog').addEventListener('cancel',event=>{event.preventDefault();closeGacha()});
normalizeGacha();
