const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../create/story-swipe.js'),'utf8');
function setup(){
 const handlers={},steps=[],timers=new Map();let time=0,id=0;
 const context={window:{},performance:{now:()=>time},setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:id=>timers.delete(id)};
 vm.createContext(context);vm.runInContext(source,context);
 const frame={clientHeight:800,classList:{add(){},remove(){}},setPointerCapture(){},addEventListener:(type,fn)=>handlers[type]=fn};context.window.attachStorySwipe(frame,step=>steps.push(step));
 const event=(x,y,extra={})=>({button:0,pointerId:1,isPrimary:true,clientX:x,clientY:y,target:{closest:()=>false},...extra});
 return {steps,handlers,down:(x,y,extra)=>handlers.pointerdown(event(x,y,extra)),up:(x,y)=>handlers.pointerup(event(x,y)),advance:ms=>time+=ms,wheel:(dy,extra={})=>handlers.wheel({deltaY:dy,deltaX:0,deltaMode:0,ctrlKey:false,preventDefault(){},...extra}),endWheel:()=>{for(const fn of timers.values())fn();timers.clear();}};
}
test('down advances, up returns, and each pointer gesture advances at most once',()=>{const a=setup();a.down(0,0);a.up(2,130);a.up(2,250);a.down(0,200);a.up(0,50);assert.deepEqual(a.steps,[1,-1]);});
test('taps, short movement, horizontal drags, cancelled and multi-touch gestures do not turn pages',()=>{const a=setup();a.down(0,0);a.up(0,0);a.down(0,0);a.up(0,30);a.down(0,0);a.up(150,90);a.down(0,0);a.handlers.pointercancel();a.up(0,150);a.down(0,0);a.down(0,0,{isPrimary:false});a.up(0,150);assert.deepEqual(a.steps,[]);});
test('buttons remain clickable, and an excessively slow drag is ignored',()=>{const a=setup();a.down(0,0,{target:{closest:()=>true}});a.up(0,200);a.down(0,0);a.advance(2000);a.up(0,200);assert.deepEqual(a.steps,[]);});
test('wheel inertia advances only once, and a separate reverse gesture goes back',()=>{const a=setup();a.wheel(35);a.wheel(35);a.wheel(100);a.wheel(100);assert.deepEqual(a.steps,[1]);a.endWheel();a.wheel(-70);assert.deepEqual(a.steps,[1,-1]);});
