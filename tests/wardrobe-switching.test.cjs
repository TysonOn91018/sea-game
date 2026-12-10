'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={wardrobeItemKey:(a,b)=>a+':'+b,state:{},localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('wardrobe-data.js','utf8')+';this.groups=WARDROBE_CATEGORIES;',context);
const source=fs.readFileSync('character/upstream/script.js','utf8');
const apply=source.slice(source.indexOf('function applyDecorationSelection('),source.indexOf('\nfunction selectDecoration(',source.indexOf('function applyDecorationSelection(')));
Object.assign(context,{decorationCatalog:Object.fromEntries(context.groups.map(g=>[g.id,g.items])),baseDecorationSelections:{},isCostumeOuterwear:id=>['drink-cup','coffee-cup','bread-coat'].includes(id),setHatSelection:value=>{context.selectedDecorations.helmet=value}});
vm.runInContext(apply,context);
let count=0;
for(const suit of context.groups.find(g=>g.id==='suit').items.filter(i=>i.pieces)){
 for(const category of ['helmet','neck','shirt','pants','shoes','outerwear']){
  const item=context.decorationCatalog[category]?.find(i=>i.id);if(!item)continue;
  context.selectedDecorations={skin:'milk-frog',suit:suit.id,...suit.pieces};
  context.applyDecorationSelection(category,item.id);
  assert.equal(context.selectedDecorations.suit,null,suit.id);
  assert.equal(context.selectedDecorations[category],item.id,suit.id+': '+category);
  for(const [part,id] of Object.entries(suit.pieces))if(part!==category)assert.notEqual(context.selectedDecorations[part],id,suit.id+': leftover '+part);
  count++;
 }
}
for(const group of context.groups)for(const item of group.items)if(item.icon)assert(fs.existsSync(item.icon),item.icon);
console.log(count+' suit-to-garment transitions passed; all wardrobe icon files exist.');
