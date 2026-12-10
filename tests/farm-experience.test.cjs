"use strict";
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const context={window:{}};
for(const file of ['farm-tutorial.js','farm-experience.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
const shared=context.window.FarmExperience;
for(const size of [30,40,50]){
 const result=shared.sale(size*12+3,size,50,5);
 assert.equal(result.boxes,12);assert.equal(result.units,size*12);assert.equal(result.coins,660);
 assert.equal(shared.sale(size-1,size,50).boxes,0);
}
for(const earnedKey of ['earnedCoins','earned']){
 const data={coins:85,[earnedKey]:20,claimedMissions:[]};
 const mission={id:'hire',value:5,target:5,coins:100};
 assert.equal(shared.claim(data,mission,{earnedKey}),true);
 assert.equal(shared.claim(data,mission,{earnedKey}),false);
 assert.equal(data.coins,185);assert.equal(data[earnedKey],120);
 assert.equal(shared.claim(data,{id:'locked',value:0,target:1,coins:100}),false);
}
for(const step of ['start','click','balance','saleReward','mission8','mission22']){
 const apple=shared.textFor(step);const milk=shared.textFor(step,{product:{'リンゴ':'牛乳','りんご':'牛乳'}});
 assert.equal(milk,apple.replaceAll('リンゴ','牛乳').replaceAll('りんご','牛乳'));
 assert.equal(shared.layout(step).length,3);
}
let next=null,prevented=0;
const event={preventDefault(){prevented++},stopImmediatePropagation(){}};
const text={textContent:'partial'},typing={text:'complete'};
assert.equal(shared.advance({event,text,typing,next:'click',setStep:s=>next=s}),true);
assert.equal(next,null);assert.equal(text.textContent,'complete');
shared.advance({event,text,typing,next:'click',setStep:s=>next=s});assert.equal(next,'click');
assert.equal(shared.canAct('mission8','sell'),false);
assert.equal(shared.canAct('waitRecruit','sell'),true);
console.log('Shared experience checks passed: product-only copy, layouts, typing, sales and duplicate rewards.');

// Every farm resolves the same emphasis plan, including the introductory produce button.
for(const step of ['start','click','appleFlight','balance','sellGoal','growComplete'])assert.ok(shared.presentation(step,{active:true}).lit.includes('produce'),step);
assert.deepEqual(Array.from(shared.presentation('mission10',{active:true}).lit),['coins','stock','plus']);
assert.equal(shared.presentation('mission22',{active:true}).dim,false);
for(const step of context.window.FarmTutorial.TUTORIAL_ORDER){
 const a=shared.presentation(step,{active:true});
 assert.equal(a.dim,context.window.FarmTutorial.view({step,complete:true}).shadeVisible);
}

// A third farm supplies elements only; the controller chooses identical emphasis and locks.
for(const farm of ['apple','milk','future'])for(const step of context.window.FarmTutorial.TUTORIAL_ORDER){
 const host={dataset:{}},produce={dataset:{},disabled:false},sell={dataset:{},disabled:false};
 const roles={produce,sell};
 const plan=shared.renderPresentation({host,step,active:true,roles});
 assert.equal(host.dataset.sharedFocus,plan.focus,farm+': '+step);
 assert.equal(produce.disabled,!shared.canAct(step,'produce'));
 assert.equal(sell.disabled,!shared.canAct(step,'sell'));
 assert.equal(produce.dataset.tutorialEmphasis,!plan.dim?'normal':plan.lit.includes('produce')?'lit':'dim');
}
console.log('All farm adapters use identical emphasis and action permissions.');

// The pointer must stop forcing display when its tutorial step ends.
function element(){const values={};return {dataset:{},style:{getPropertyValue:k=>values[k]||'',getPropertyPriority:()=>'important',setProperty(k,v){values[k]=v},removeProperty(k){delete values[k]}},values,hidden:false}}
const root=element(),bubble=element(),copy=element(),fish=element(),hand=element();
bubble.querySelector=s=>s==='span'?copy:fish;
root.querySelector=s=>s==='.grow-guide-dialogue'?bubble:hand;
root.querySelectorAll=()=>[];
shared.renderGuide({root,step:'sell',active:true,message:'Sell',write(){}});
assert.equal(hand.hidden,false);assert.equal(hand.values.display,'block');
shared.renderGuide({root,step:'saleReward',active:true,message:'Sold',write(){}});
assert.equal(hand.hidden,true);assert.equal(hand.values.display,undefined);
assert.ok(shared.presentation('employee',{active:true}).lit.includes('worker'));
console.log('Pointer lifecycle and worker emphasis checks passed.');

// First-hire arrivals must be lit on every farm adapter.
for(const farm of ['apple','milk','future']){
 const worker={dataset:{}},host={dataset:{}};
 shared.renderPresentation({host,step:'employee',active:true,roles:{worker:[worker]}});
 assert.equal(worker.dataset.tutorialEmphasis,'lit',farm+': first employee must be lit');
}

// Upgrade hints live outside Apple's query container; both adapters use game pixels.
for(const farm of ['apple','milk'])for(const width of [330,684]){
 context.document={querySelector:()=>({getBoundingClientRect:()=>({width})})};
 const values={};
 const text={dataset:{},style:{getPropertyValue:key=>values[key]||'',getPropertyPriority:()=>'important',setProperty:(key,value)=>{values[key]=value},removeProperty:key=>delete values[key]}};
 shared.renderUpgradeHint({panel:{},text,step:'mission11',message:'upgrade',write:()=>{}});
 assert.equal(values['font-size'],width*.03+'px',farm);
 assert.equal(values['--guide-game-width'],width+'px',farm);
 assert.equal(text.hidden,false);
 shared.renderUpgradeHint({panel:{},text,step:'mission12',message:'upgrade',write:()=>{}});
 assert.equal(text.hidden,true);
}

// Both farms share slower advanced production and the same special-drop schedule.
for(const farm of ['apple','milk']){
 assert.equal(shared.productionRate(1),1,farm);
 assert.equal(shared.productionRate(2),.5,farm);
 assert.equal(shared.productionRate(3),.25,farm);
 const events={};
 assert.equal(shared.specialDrop(events,119,()=>.99),null,farm);
 assert.equal(shared.specialDrop(events,1,()=>.99),'lucky',farm);
 assert.equal(shared.specialDrop(events,events.nextDrop,()=>.99),'golden',farm);
 assert.equal(shared.specialDrop(events,events.nextDrop,()=>0),'lucky',farm);
 const plan=shared.presentation('employee',{active:true});
 for(const role of ['worker','hire','firstHire'])assert.ok(plan.lit.includes(role),farm+': '+role);
}

for(const farm of ['apple','milk'])for(const step of ['shop','hireCoins','hireConditions','hireUnlock','hireExplain','hireFirst','employee']){
 const board={dataset:{}},card={dataset:{}};
 shared.renderPresentation({host:{dataset:{}},step,active:true,roles:{hire:board,firstHire:card}});
 assert.equal(board.dataset.tutorialEmphasis,'lit',farm+': '+step);
 assert.equal(board.dataset.tutorialRecruitFocus,'first',farm+': '+step);
 assert.equal(card.dataset.tutorialEmphasis,'lit',farm+': '+step);
 assert.equal(shared.canAct(step,'hire'),step==='hireFirst',farm+': keep dialogue action gates');
}

// Exercise the actual Apple unitCps with old level-up upgrade bonuses present.
const gameSource=fs.readFileSync(path.join(__dirname,'../game.js'),'utf8');
const unitSource=gameSource.slice(gameSource.indexOf('const unitCps='),gameSource.indexOf('const baseCps='));
for(const [level,expected] of [[1,1],[2,.5],[3,.25]]){
 const runtime={BUILDINGS:[{cps:.02}],PRODUCTION_SPEED_MULTIPLIER:10,FarmExperience:shared,
  farmStage:()=>level,multiplier:()=>level===1?1:4,fingerBonus:()=>0,upgradeEffects:()=>({global:level===1?1:1.1})};
 vm.runInNewContext(unitSource+';this.total=unitCps(0)*5;',runtime);
 assert.equal(runtime.total,expected,'five workers at level '+level);
}

// Native SVG dimming changes RGB only, never artwork alpha.
const created=[];
context.document={createElementNS:(ns,tag)=>{const node={tag,dataset:{},attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(child){this.children.push(child)}};created.push(node);return node}};
const makePart=step=>({dataset:{milkStep:String(step)},style:{values:{},setProperty(k,v){this.values[k]=v}}});
const parts=[makePart(1),makePart(5)];
const svgRoot={querySelector:()=>null,querySelectorAll:selector=>selector==='[data-milk-step]'?parts:[],prepend(){}};
shared.renderSvgEmphasis(svgRoot,{active:true,lit:[5]});
assert.equal(parts[0].style.values.filter,'url(#farm-tutorial-dim)');assert.equal(parts[1].style.values.filter,'none');
for(const part of parts)assert.equal(part.style.values.opacity,'1');
assert.deepEqual(created.filter(n=>n.tag.startsWith('feFunc')).map(n=>n.tag),['feFuncR','feFuncG','feFuncB']);
// Repeated rendering of unchanged emphasis does not rewrite SVG filter styles.
let svgWrites=0;
const cachedParts=[{dataset:{milkStep:'1'},style:{setProperty(){svgWrites++}}}];
const cachedRoot={querySelector:()=>({}),querySelectorAll:s=>s==='[data-milk-step]'?cachedParts:[],prepend(){}};
shared.renderSvgEmphasis(cachedRoot,{active:true,lit:[1]});
const firstWrites=svgWrites;
for(let frame=0;frame<120;frame++)shared.renderSvgEmphasis(cachedRoot,{active:true,lit:[1]});
assert.equal(svgWrites,firstWrites);
shared.renderSvgEmphasis(cachedRoot,{active:false});assert.ok(svgWrites>firstWrites);
