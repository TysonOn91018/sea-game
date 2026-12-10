const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const store=new Map(),context={wardrobeItemKey:(category,id)=>category+':'+id,state:{gachaOwned:[]},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},sessionStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}}};vm.createContext(context);
vm.runInContext(fs.readFileSync('wardrobe-data.js','utf8')+';this.groups=WARDROBE_CATEGORIES;this.catalog=wardrobeCatalogByKey;',context);
const prefix=fs.readFileSync('gacha.js','utf8').split('const GACHA_PITY_KEY=')[0];vm.runInContext(prefix+';this.pool=gachaPool;this.items=wardrobeRewardItems;',context);
const ids=['coffee-cup-suit','bread-suit','pizza-suit'];
assert.deepEqual(Array.from(context.groups.find(g=>g.id==='suit').items.filter(i=>i.missionOnly),i=>i.id),ids);
for(const id of ids){const item=context.catalog.get('suit:'+id);assert.equal(item.rarity,'SSR');assert(!context.pool.some(i=>i.id===id));assert(fs.existsSync(item.icon));context.unlockWardrobeItem('suit',id);assert(context.isWardrobeItemUnlocked('suit',id));for(const [category,piece] of Object.entries(item.pieces))assert(context.isWardrobeItemUnlocked(category,piece),id+' piece '+piece);}
assert(!context.pool.some(i=>i.missionOnly||i.rarity==='SSR'));
const normalize=fs.readFileSync('gacha.js','utf8').split('function normalizeGacha(){')[1].split('\nfunction openGacha')[0];vm.runInContext('function normalizeGacha(){'+normalize+';normalizeGacha();',context);for(const id of ids)assert(context.isWardrobeItemUnlocked('suit',id),'normalizing must preserve '+id);

// Test the real shared claim transaction for eligibility and duplicate prevention.
const claims={window:{FarmTutorial:{}},document:{}};vm.createContext(claims);vm.runInContext(fs.readFileSync('farm-experience.js','utf8'),claims);
for(const [id,target,outfitId] of [['milk',150,ids[0]],['butter',120,ids[1]],['cheese',10,ids[2]]]){const data={coins:0,earned:0,claimedMissions:[]},unlocked=[];const mission={id,target,value:target-1,outfitId};const opts={earnedKey:'earned',unlock:id=>unlocked.push(id)};assert(!claims.window.FarmExperience.claim(data,mission,opts));mission.value=target;assert(claims.window.FarmExperience.claim(data,mission,opts));assert(!claims.window.FarmExperience.claim(data,mission,opts));assert.deepEqual(unlocked,[outfitId]);assert.equal(data.coins,0);}
console.log('Mission-only SSR catalog, random-pool exclusion, collection persistence, thresholds and duplicate claims passed.');

// Run the actual reveal without wearGacha: collection and SSR page must be ready.
const revealSource=fs.readFileSync('gacha.js','utf8').split('function revealGacha(){')[1].split('\nfunction wearGacha')[0];
Object.assign(context,{
 stopGachaMechanicalSound(){},playCapsuleOpenSound(){},markGachaCategoryNew(){},
 wardrobeWallet:()=>({missionRewardWasNew:true}),save(){},renderWardrobe(){},renderGacha(){},
 window:{},matchMedia:()=>({matches:true}),clearTimeout(){},gachaRevealTimer:0,
 wardrobeRarity:'N',wardrobeMode:'single',wardrobeCategory:'helmet',wardrobeSelected:null
});
vm.runInContext('function revealGacha(){'+revealSource,context);
for(const id of ids){
 context.missionGachaReward=context.items.find(item=>item.key==='suit:'+id);
 context.gachaStage='capsule';context.state.outfit={skin:'milk-frog'};
 context.revealGacha();
 assert.equal(context.wardrobeRarity,'SSR');assert.equal(context.wardrobeMode,'suit');
 assert.equal(context.wardrobeCategory,'suit');assert.equal(context.wardrobeSelected,'suit:'+id);
 assert.equal(context.state.outfit.suit,undefined,'revealing does not equip');
 context.state.gachaOwned=[];context.hydrateWardrobeCollection();
 assert(context.isWardrobeItemUnlocked('suit',id),'reload without wearing keeps '+id);
}
console.log('All three mission suits remain collected without wearing and reveal selects suit / SSR.');
