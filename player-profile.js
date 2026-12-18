// Ask once, remember the public factory name, and allow editing from Settings.
(() => {
 const KEY='sea-game-world-name';
 const dialog=document.getElementById('playerNameDialog'),input=document.getElementById('factoryPlayerName');
 const message=document.getElementById('playerNameMessage'),cancel=document.getElementById('cancelPlayerName');
 function savedName(){try{return localStorage.getItem(KEY)?.trim().slice(0,24)||''}catch{return ''}}
 function open(){input.value=savedName();cancel.hidden=!input.value;message.textContent='';if(!dialog.open)dialog.showModal()}
 const renameButton=document.getElementById('editPlayerName');if(renameButton)renameButton.onclick=()=>{document.getElementById('settingsDialog').close();open()};
 cancel.onclick=()=>dialog.close();
 dialog.addEventListener('cancel',event=>{if(!savedName())event.preventDefault()});
 document.getElementById('playerNameForm').onsubmit=event=>{
  event.preventDefault();const name=input.value.trim();
  if(!name||name.length>24){message.textContent='请输入 1–24 个字的名字。';input.focus();return}
  try{localStorage.setItem(KEY,name);const profile=window.SeaProfile?.load();if(profile)SeaProfile.save({...profile,name})}catch{message.textContent='请允许浏览器保存名字后重试。';return}
  dialog.close();window.dispatchEvent(new Event('factory-player-name-changed'));
 };
 if(!savedName())open();
})();
