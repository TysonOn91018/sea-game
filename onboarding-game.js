// Apply the chosen first factory to the existing factory progression.
(() => {
 const profile=window.SeaOnboarding?.profile,factory=window.SeaOnboarding?.factory;
 if(!profile||!factory)return;
 const language=GameI18n.language;
 const factoryName=factory[language]||factory.ja;
 document.title=profile.name+' · '+factoryName;
 window.addEventListener('factory-player-name-changed',()=>{const saved=SeaProfile.load();if(saved)document.title=saved.name+' · '+factoryName;});
 if(profile.factory==='milk'){switchFarmPreview('milk');loadMilkBuildScene();return;}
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
