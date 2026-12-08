// Bridge to the group project's original wardrobe and fitted SVG renderer.
window.ipadWardrobe={
 ready:()=>window.characterWardrobeReady?.(),
 catalog:()=>Object.fromEntries(Object.entries(decorationCatalog).map(([key,items])=>[key,items.filter(item=>key!=='suit'||!disabledSuitIds.includes(item.id)).map(({id,name,icon})=>({id,name,icon:new URL(icon,location.href).href}))])),
 outfit:()=>window.getCharacterOutfit(),
 select:(category,id)=>window.toggleCharacterGarment(category,id),
 clear:()=>clearAllDecorations(),
 random:()=>document.querySelector('[data-action="randomize"]').click(),
 undo:()=>document.querySelector('[data-action="undo"]').click(),
 body:values=>{['body','width','arms','legs','head'].forEach((key,i)=>{controls[key].value=Math.round(values[i]*100);});update();},
 snapshot:()=>host.querySelector('svg')?.outerHTML||''
};
function signalReady(){if(window.ipadWardrobe.ready())parent.postMessage({type:'ipad-wardrobe-ready'},location.origin);else requestAnimationFrame(signalReady);}
signalReady();
