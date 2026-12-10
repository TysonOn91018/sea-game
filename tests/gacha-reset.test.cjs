'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const local=new Map([['collection','old'],['pity','3'],['alerts','old'],['alerts-return','old'],['unrelated','keep']]);
const session=new Map([['pending','old']]);
const context={localStorage:{removeItem:k=>local.delete(k)},sessionStorage:{removeItem:k=>session.delete(k)},
 WARDROBE_COLLECTION_KEY:'collection',GACHA_PITY_KEY:'pity',WARDROBE_ALERT_KEY:'alerts',WARDROBE_PENDING_KEY:'pending',
 state:{coins:875,owned:[5],claimedMissions:['milk'],gachaOwned:['suit:bread-suit'],gachaPending:'suit:bread-suit',draws:7},
 milkBuild:{tutorial:{coins:120,earned:600,claimedMissions:['milk'],missionRewardPending:'suit:bread-suit'}},
 wardrobeNewCategories:new Set(['suit']),wardrobeAlertsToClear:new Set(['suit']),wardrobeHistory:[{}],
 clearTimeout(){},gachaRevealTimer:0,gachaSpinTimer:0,stopGachaMechanicalSound(){},$:()=>({close(){}}),
 initializeCharacterWardrobe(){},save(){},renderWardrobe(){}};
for(const key of ['missionGachaReward','gachaReward','gachaStage','wardrobeInitialOutfit','wardrobeSelected','wardrobeGridCategory','wardrobeMode','wardrobeCategory','wardrobeRarity','wardrobeUnlockedOnly'])context[key]=null;
vm.createContext(context);vm.runInContext(fs.readFileSync('gacha-demo.js','utf8').split('(()=>{')[0],context);
context.clearGachaWardrobeTestRecords();
assert.equal(local.size,1);assert.equal(local.get('unrelated'),'keep');assert.equal(session.size,0);
assert.equal(context.state.gachaOwned.length,0);assert.equal(context.state.gachaPending,null);assert.equal(context.state.draws,0);
assert.equal(context.state.coins,875);assert.deepEqual(context.state.owned,[5]);assert.deepEqual(context.state.claimedMissions,['milk']);
assert.equal(context.milkBuild.tutorial.coins,120);assert.equal(context.milkBuild.tutorial.earned,600);assert.deepEqual(context.milkBuild.tutorial.claimedMissions,['milk']);
assert.equal(context.milkBuild.tutorial.missionRewardPending,null);assert.equal(context.wardrobeNewCategories.size,0);
console.log('Cosmetic reset clears records and pity while preserving both farm economies and missions.');
