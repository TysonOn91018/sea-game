// Play only from a user activation; capture handles controls replaced by rendering.
(() => {
 const files={pop:'01_button_pop',confirm:'02_confirm',back:'03_back',select:'04_select',cancel:'05_cancel',shuffle:'06_shuffle',disabled:'07_disabled',edit:'08_edit_name'};
 const sounds=Object.fromEntries(Object.entries(files).map(([key,file])=>{
  const sound=new Audio(`audio/${file}.mp3`);sound.preload='auto';sound.volume=.55;return [key,sound];
 }));
 function enabled(){try{return localStorage.getItem('sea-game-sfx')!=='off';}catch{return true;}}
 function play(key){
  if(!enabled())return;
  // Restart the short cue instead of stacking rapid clicks indefinitely.
  for(const sound of Object.values(sounds)){sound.pause();sound.currentTime=0;}
  sounds[key].play().catch(()=>{});
 }
 function kind(button){
  if(button.disabled||button.getAttribute('aria-disabled')==='true')return 'disabled';
  const label=button.getAttribute('aria-label')||button.textContent||'';
  if(/キャンセル|取消/.test(label))return 'cancel';
  if(/名前を変更/.test(label))return 'edit';
  if(/戻|元に/.test(label))return 'back';
  if(/ランダム/.test(label))return 'shuffle';
  if(/決定|この名前にする|はじめる|始める/.test(label))return 'confirm';
  if(button.matches('.factory-hit,.sector-hit,[role="tab"],.group-tabs button,.group-wardrobe button')||/選ぶ|選択|外す/.test(label))return 'select';
  return 'pop';
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('button,a.creation-hit,[role="button"]');
  if(button)play(kind(button));
 },true);
 // Ranges provide one cue on release, rather than a sound on every input frame.
 document.addEventListener('change',event=>{if(event.target.matches('.creation-range'))play('select');},true);
})();
