const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function rig(){
 const frames=[],calls=[],saved=[];let profile={version:1,name:'test',factory:'apple',outfit:{},sizes:[1,1,1,1,1]};
 const context={state:{},creatorProfile:profile,document:{querySelector:()=>({contentWindow:{restoreCharacterBody:values=>calls.push([...values]),document:{querySelector:()=>null}}})},SeaProfile:{load:()=>profile,save:value=>{profile=value;saved.push(value)}},wardrobeOpen:false,window:{addEventListener(){}},save(){},renderWardrobe(){},requestAnimationFrame:fn=>{frames.push(fn);return frames.length}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../wardrobe-body.js'),'utf8'),context);
 return {context,calls,saved,flush:()=>{while(frames.length)frames.shift()()}};
}
test('clamps saved body proportions and replaces invalid dimensions',()=>{
 const r=rig();assert.deepEqual(Array.from(r.context.normalizeWardrobeBody([NaN,5,.2,1.1])),[1,1.2,.8,1.1,1]);
});
test('live adjustment coalesces rendering and saves the final proportions',()=>{
 const r=rig();r.context.applyWardrobeBody([1.1,1,1,1,1]);r.context.applyWardrobeBody([1.2,.9,1,1,1]);r.flush();assert.equal(r.calls.length,1);assert.deepEqual(r.calls[0],[1.2,.9,1,1,1]);assert.deepEqual(Array.from(r.saved.at(-1).sizes),[1.2,.9,1,1,1]);
});
test('undo restores the preceding body proportions',()=>{
 const r=rig();r.context.rememberWardrobeBody();r.context.applyWardrobeBody([1.2,1,1,1,1]);r.flush();r.context.wardrobeBodyAction('undo');r.flush();assert.deepEqual(r.calls.at(-1),[1,1,1,1,1]);
});
