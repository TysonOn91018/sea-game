(() => {
 const name=document.getElementById('playerName'),message=document.getElementById('joinMessage');
 try{name.value=localStorage.getItem('sea-game-world-name')||''}catch{}
 document.getElementById('joinForm').onsubmit=event=>{
  event.preventDefault();
  try{localStorage.setItem('sea-game-world-name',name.value.trim().slice(0,24)||'小鱼');location.assign('index.html')}
  catch{message.textContent='请允许浏览器保存游戏资料后重试。'}
 };
})();
