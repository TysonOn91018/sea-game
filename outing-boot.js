// Restore only private local progress. The public homepage remains a separate service.
(()=>{try{
 const book=JSON.parse(localStorage.getItem(FactoryOutingModel.KEY));if(!FactoryOutingModel.valid(book)){
  const legacy=sessionStorage.getItem('apple-works-demo-v1');
  if(legacy&&!sessionStorage.getItem('sea-game-language-progress')){const old=JSON.parse(legacy);if(old?.version===1&&old.state)sessionStorage.setItem('sea-game-language-progress',legacy)}
  return;
 }
 window.savedFactoryBook=book;
 if(book.apple&&!sessionStorage.getItem('sea-game-language-progress'))sessionStorage.setItem('sea-game-language-progress',JSON.stringify({version:1,state:{...book.apple,coins:book.coins},frenzyExpiresAt:0}));
}catch{}})();
