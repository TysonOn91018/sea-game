'use strict';

// Explicit cosmetic reset; farm balances, staff and mission progress stay intact.
function clearGachaWardrobeTestRecords(){
 clearTimeout(gachaRevealTimer);clearTimeout(gachaSpinTimer);
 stopGachaMechanicalSound();
 $('gachaDialog').close();missionGachaReward=null;gachaReward=null;gachaStage='machine';
 for(const key of [WARDROBE_COLLECTION_KEY,GACHA_PITY_KEY,WARDROBE_ALERT_KEY,WARDROBE_ALERT_KEY+'-return'])localStorage.removeItem(key);
 sessionStorage.removeItem(WARDROBE_PENDING_KEY);
 state.gachaOwned=[];state.gachaPending=null;state.gachaColor=0;state.draws=0;state.prizes=[0,0,0];
 state.personalOutfit=null;state.outfit=null;state.outfitOrigin='farm-default';state.wardrobeEdited=false;
 for(const farm of [state,milkBuild.tutorial]){
  if(!farm)continue;
  farm.missionRewardPending=null;farm.missionRewardWasNew=false;
  if(farm.presentTutorial)farm.presentTutorial.reward=null;
 }
 wardrobeNewCategories.clear();wardrobeAlertsToClear.clear();wardrobeHistory.length=0;
 wardrobeInitialOutfit=null;wardrobeSelected=null;wardrobeGridCategory=null;
 wardrobeMode='single';wardrobeCategory='helmet';wardrobeRarity='N';wardrobeUnlockedOnly=false;
 initializeCharacterWardrobe();save();renderWardrobe();
}
(()=>{
 const button=document.createElement('button');button.id='testClearGachaWardrobe';
 button.textContent='DEMO：清除扭蛋及衣櫃測試記錄';$('testClosetTutorial').after(button);
 button.onclick=()=>{
  if(window.PresentTutorial?.isActive()||window.ClosetTutorial?.isActive()){
   notify(gachaCopy('請先結束目前教學','先にチュートリアルを終了してください','Finish the current tutorial first'));return;
  }
  $('mobileDemoDialog').close();clearGachaWardrobeTestRecords();
  notify(gachaCopy('已清除扭蛋及衣櫃測試記錄','ガチャ・クローゼットのテスト記録を削除しました','Gacha and wardrobe test records cleared'));
 };
})();
