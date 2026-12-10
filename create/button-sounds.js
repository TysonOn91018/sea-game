// Play only from a user activation; capture handles controls replaced by rendering.
(() => {
 const files={pop:'01_button_pop',confirm:'02_confirm',back:'03_back',select:'04_select',cancel:'05_cancel',shuffle:'06_shuffle',disabled:'07_disabled',edit:'08_edit_name'};
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 let context=null,active=null;
 const buffers=new Map(),pending=new Map();
 const toggle=document.createElement('button');toggle.type='button';toggle.className='sound-toggle';
 document.body.append(toggle);
 const fallback=document.createElement('audio');fallback.preload='auto';fallback.volume=.8;fallback.hidden=true;document.body.append(fallback);
 function enabled(){try{return localStorage.getItem('sea-game-sfx')!=='off';}catch{return true;}}
 function renderToggle(){toggle.textContent=enabled()?'♪ 音 ON':'♪ 音 OFF';toggle.setAttribute('aria-label',enabled()?'効果音をオフにする':'効果音をオンにする');toggle.setAttribute('aria-pressed',String(enabled()));}
 function load(key){
  if(!pending.has(key))pending.set(key,fetch(`audio/${files[key]}.mp3`).then(response=>{if(!response.ok)throw new Error('Audio unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{buffers.set(key,buffer);return buffer;}));
  return pending.get(key);
 }
 function unlock(){
  if(!AudioEngine)return;
  if(!context){context=new AudioEngine();for(const key of Object.keys(files))load(key).catch(()=>{});}
  // Resume inside the user gesture, before waiting for downloads or decoding.
  if(context.state!=='running')context.resume().catch(()=>{});
 }
 function report(error){toggle.dataset.audioState='blocked';toggle.title='音を再生できません。もう一度タップしてください。';console.warn('Button sound playback failed',error);}
 async function play(key){
  if(!enabled())return;
  try{
   unlock();
   if(context){
    const buffer=buffers.get(key)||await load(key);
    if(context.state!=='running')await context.resume();
    if(active){try{active.stop();}catch{}}
    const gain=context.createGain();gain.gain.value=.8;gain.connect(context.destination);
    active=context.createBufferSource();active.buffer=buffer;active.connect(gain);active.onended=()=>gain.disconnect();active.start();
   }else{
    fallback.pause();fallback.src=`audio/${files[key]}.mp3`;await fallback.play();
   }
   toggle.dataset.audioState='playing';toggle.title='効果音 ON';
  }catch(error){report(error);}
 }
 toggle.onclick=()=>{
  const next=!enabled();try{localStorage.setItem('sea-game-sfx',next?'on':'off');}catch{}
  renderToggle();if(next)play('pop');else{if(active){try{active.stop();}catch{}}fallback.pause();}
 };
 renderToggle();
 document.addEventListener('pointerdown',()=>{if(enabled())unlock();},{capture:true,passive:true});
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
  if(button&&button!==toggle)play(kind(button));
 },true);
 // Ranges provide one cue on release, rather than a sound on every input frame.
 document.addEventListener('change',event=>{if(event.target.matches('.creation-range'))play('select');},true);
})();
