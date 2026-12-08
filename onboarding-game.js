// Apply the chosen first factory to the existing factory progression.
(() => {
 const profile=window.SeaOnboarding?.profile,factory=window.SeaOnboarding?.factory;
 if(!profile||!factory)return;
 const language=GameI18n.language;
 const badge=document.getElementById('creatorIdentity');badge.hidden=false;
 const name=document.createElement('b');name.textContent=profile.name;
 const type=document.createElement('span');type.textContent=factory[language]||factory.ja;
 badge.append(name,type);
 window.addEventListener('factory-player-name-changed',()=>{const saved=SeaProfile.load();if(saved){name.textContent=saved.name;document.title=saved.name+' · '+type.textContent;}});
 document.title=profile.name+' · '+type.textContent;
 const product=factory.products[{ja:0,zh:1,en:2}[language]??0];
 const icon='create/assets/creation/products/'+profile.factory+'.svg';
 function updateIcons(node){
  const images=node.nodeType===1&&node.matches('img')?[node]:node.querySelectorAll?.('img')||[];
  for(const image of images){if(/^img\/svg\/apple\.svg(?:\?|$)/.test(image.getAttribute('src')||'')){image.src=icon;image.alt=product;}}
 }
 updateIcons(document.body);
 const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='attributes')updateIcons(record.target);else for(const node of record.addedNodes)updateIcons(node);}});
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
})();
