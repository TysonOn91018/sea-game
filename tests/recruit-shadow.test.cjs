const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('game.js','utf8');
test('recruit shadow remains at the floor when the level-three rig extends upwards',()=>{
 for(const rigTop of [390,72.5]){
  const shadow={style:{}},wrap={style:{},querySelector:()=>shadow,parentElement:{getBoundingClientRect:()=>({top:0})}};
  const resident={getBoundingClientRect:()=>({top:rigTop,width:266,height:rigTop===390?400:900})};
  const floor={getBoundingClientRect:()=>({top:390})};
  const context={$:id=>id==='residentCharacter'?resident:floor,getComputedStyle:()=>({top:'216.4px',height:'19.2px'}),parseFloat};
  vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function sizeRecruitWorker('),source.indexOf('// All ordinary visitors')),context);
  context.sizeRecruitWorker(wrap);
  assert.equal(rigTop+parseFloat(shadow.style.top),606.4);assert.equal(shadow.style.height,'19.2px');
 }
});
