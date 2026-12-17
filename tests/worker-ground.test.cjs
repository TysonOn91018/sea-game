'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../game.js'),'utf8');
const fn=source.slice(source.indexOf('function sizeRecruitWorker('),source.indexOf('// All ordinary visitors',source.indexOf('function sizeRecruitWorker(')));
// The same rig must align in both the phone and nested dairy UI coordinate spaces.
for(const parentTop of [0,75]){
 const shadow={style:{}};
 const wrap={style:{},parentElement:{getBoundingClientRect:()=>({top:parentTop})},querySelector:()=>shadow};
 const resident={getBoundingClientRect:()=>({top:320,width:186,height:405})};
 const ctx={$:id=>id==='residentCharacter'?resident:{getBoundingClientRect:()=>({top:320})},getComputedStyle:()=>({top:'227.6px',height:'19.44px'})};
 vm.createContext(ctx);vm.runInContext(fn,ctx);ctx.sizeRecruitWorker(wrap);
 assert.equal(parseFloat(wrap.style.top)+parentTop,320);
 assert.equal(wrap.style.width,'186px');assert.equal(wrap.style.height,'405px');
 assert.ok(Math.abs(parseFloat(shadow.style.top)-227.6)<1e-8);
}
console.log('Worker rigs and shadows share the resident ground in both parent coordinate spaces.');
