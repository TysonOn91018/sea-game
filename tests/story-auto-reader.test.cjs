const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../create/auto-reader.js');
function fixture(){
 const story={hidden:false,scrollTop:0,clientHeight:720,scrollHeight:5760};
 const control={hidden:true,setAttribute(key,value){this[key]=value;}};
 const queue=new Map();let next=0,now=0;
 const reader=create(story,control,{requestFrame:fn=>{queue.set(++next,fn);return next;},cancelFrame:id=>queue.delete(id)});
 function step(ms){now+=ms;const callbacks=[...queue.values()];queue.clear();callbacks.forEach(fn=>fn(now));}
 return {story,control,reader,step,queue};
}
test('starts only on demand and moves at the same speed across refresh rates',()=>{
 const run=hz=>{const f=fixture();f.step(1000);assert.equal(f.story.scrollTop,0);assert(f.control.hidden);f.reader.play();for(let i=0;i<=hz*10;i++)f.step(1000/hz);assert(f.reader.playing);assert(!f.control.hidden);return f.story.scrollTop;};
 assert(Math.abs(run(30)-run(60))<1);
});
test('pause leaves the reader still; resume starts from the manually chosen position',()=>{
 const f=fixture();f.reader.play();for(let i=0;i<180;i++)f.step(16.67);
 assert(f.story.scrollTop>0);f.reader.pause();const position=f.story.scrollTop;f.step(5000);assert.equal(f.story.scrollTop,position);assert.equal(f.queue.size,0);
 f.story.scrollTop=1500;f.control.onclick();f.step(16);assert.equal(f.story.scrollTop,1500);for(let i=0;i<120;i++)f.step(16.67);assert(f.story.scrollTop>1500);
});
test('stops exactly at the last scene without launching the creation flow',()=>{
 const f=fixture();f.reader.play();for(let i=0;i<2000;i++)f.step(100);
 assert.equal(f.story.scrollTop,5040);assert(!f.reader.playing);assert(f.control.hidden);assert.equal(f.queue.size,0);
});
test('hidden story or explicit stop cancels pending work without jumping forward',()=>{
 const f=fixture();f.reader.play();f.step(16);f.story.hidden=true;f.step(16);assert(!f.reader.playing);assert(f.control.hidden);assert.equal(f.queue.size,0);
 f.story.hidden=false;f.reader.play();f.reader.stop();assert(f.control.hidden);assert.equal(f.queue.size,0);
});
test('one viewport now takes about 23 seconds, with a gentle startup',()=>{
 const f=fixture();f.reader.play();for(let i=0;i<=1440;i++)f.step(1000/60);
 assert(f.story.scrollTop>720&&f.story.scrollTop<735);
});
