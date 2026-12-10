/* Shared, versioned profile format. QR data stays in the URL fragment. */
(function(root){
 const KEY='sea-game-creator-profile-v1';
 const slots=['skin','suit','helmet','neck','shirt','pants','outerwear','cape','shoes','gloves'];
 const factories={
  apple:{sector:'agriculture',index:0,ja:'りんご工場',zh:'苹果工厂',en:'Apple Factory',products:['リンゴ','苹果','Apples']},
  strawberry:{sector:'agriculture',index:1,ja:'いちご工場',zh:'草莓工厂',en:'Strawberry Factory',products:['いちご','草莓','Strawberries']},
  cocoa:{sector:'agriculture',index:2,ja:'カカオ豆工場',zh:'可可豆工厂',en:'Cocoa Factory',products:['カカオ豆','可可豆','Cocoa beans']},
  coffee:{sector:'agriculture',index:3,ja:'コーヒー豆工場',zh:'咖啡豆工厂',en:'Coffee Factory',products:['コーヒー豆','咖啡豆','Coffee beans']},
  tea:{sector:'agriculture',index:4,ja:'茶葉工場',zh:'茶叶工厂',en:'Tea Factory',products:['茶葉','茶叶','Tea leaves']},
  wool:{sector:'livestock',index:0,ja:'羊毛工場',zh:'羊毛工厂',en:'Wool Factory',products:['羊毛','羊毛','Wool']},
  egg:{sector:'livestock',index:1,ja:'卵工場',zh:'鸡蛋工厂',en:'Egg Factory',products:['卵','鸡蛋','Eggs']},
  pork:{sector:'livestock',index:2,ja:'豚肉工場',zh:'猪肉工厂',en:'Pork Factory',products:['豚肉','猪肉','Pork']},
  honey:{sector:'livestock',index:3,ja:'はちみつ工場',zh:'蜂蜜工厂',en:'Honey Factory',products:['はちみつ','蜂蜜','Honey']},
  milk:{sector:'livestock',index:4,ja:'牛乳工場',zh:'牛奶工厂',en:'Milk Factory',products:['牛乳','牛奶','Milk']}
 };
 function validate(value){
  if(!value||value.version!==1||typeof value.name!=='string'||!value.name.trim()||value.name.length>24||!Object.hasOwn(factories,value.factory))throw Error('角色资料无效，请重新创建。');
  if(!Array.isArray(value.sizes)||value.sizes.length!==5||!value.sizes.every(n=>Number.isFinite(n)&&n>=.8&&n<=1.2))throw Error('体型资料无效。');
  if(!value.outfit||typeof value.outfit!=='object'||Array.isArray(value.outfit))throw Error('服装资料无效。');
  const outfit={};
  for(const slot of slots){const id=value.outfit[slot];if(id===null||id===undefined)outfit[slot]=null;else if(typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id))outfit[slot]=id;else throw Error('服装编号无效。');}
  return {version:1,name:value.name.trim(),factory:value.factory,sizes:[...value.sizes],outfit};
 }
 // Keep QR slider values stable, with a wider visible range in both renderers.
 function bodyControls(values=[]){
  const ranges=[[55,220],[60,150],[55,200],[55,165],[70,140]];
  return ranges.map(([min,max],i)=>{
   const value=Number.isFinite(values[i])?Math.max(.8,Math.min(1.2,values[i])):1;
   const delta=(value-1)/.2;
   return Math.round(100+delta*(delta<0?100-min:max-100));
  });
 }
 function encode(value){const bytes=new TextEncoder().encode(JSON.stringify(validate(value)));let text='';for(const byte of bytes)text+=String.fromCharCode(byte);return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
 function decode(token){if(typeof token!=='string'||token.length>2500||!/^[A-Za-z0-9_-]+$/.test(token))throw Error('角色链接无效。');const text=atob(token.replaceAll('-','+').replaceAll('_','/'));return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(text,c=>c.charCodeAt(0)))));}
 function load(){try{return validate(JSON.parse(localStorage.getItem(KEY)))}catch{return null;}}
 function save(value){const profile=validate(value);localStorage.setItem(KEY,JSON.stringify(profile));localStorage.setItem('sea-game-world-name',profile.name);return profile;}
 root.SeaProfile={KEY,slots,factories,validate,bodyControls,encode,decode,load,save};
 if(typeof module!=='undefined')module.exports=root.SeaProfile;
})(typeof window!=='undefined'?window:globalThis);
