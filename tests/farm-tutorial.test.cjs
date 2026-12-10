'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../farm-tutorial.js'),'utf8'),sandbox);
const tutorial=sandbox.window.FarmTutorial;
const farm=(overrides={})=>({step:'waitRecruit',complete:true,skipTutorial:false,sold:30,coins:0,...overrides});

// Recruitment stays hidden during the first-sale dialogue, with or without money.
for(const step of ['saleReward','saleCoins'])assert.equal(tutorial.view(farm({step,coins:100})).recruitmentVisible,false,step);
assert.equal(tutorial.view(farm({step:'shop'})).recruitmentVisible,true);
assert.equal(tutorial.view(farm({step:'hireCoins'})).recruitmentVisible,true);
assert.equal(tutorial.view(farm({skipTutorial:true,sold:0})).recruitmentVisible,false);
assert.equal(tutorial.view(farm({skipTutorial:true,sold:30})).recruitmentVisible,true);

// A second farm needs its own gift: balance, not lifetime earnings or five hires.
for(const id of ['apple','milk']){
 for(const coins of [0,84,85,120])assert.equal(tutorial.view(farm({coins})).presentEligible,coins>=85,id+': '+coins);
 assert.equal(tutorial.view(farm({step:'mission6',coins:200})).presentEligible,false);
 assert.equal(tutorial.view(farm({skipTutorial:true,coins:200})).presentEligible,false);
 assert.equal(tutorial.view(farm({coins:85})).navigationVisible,false);
 assert.equal(tutorial.view(farm({closetTutorial:{step:0,done:false}})).navigationVisible,true);
 assert.equal(tutorial.view(farm({closetTutorial:{step:14,done:true}})).navigationVisible,true);
}

// Reward acknowledgement must wait for a real claim; the finale cannot skip a line.
assert.equal(tutorial.next('mission8'),null);
assert.equal(tutorial.next('mission18'),null);
assert.equal(tutorial.next('mission9'),'mission17');
assert.equal(tutorial.next('mission17'),'mission10');
assert.equal(tutorial.next('mission10'),null);
assert.equal(tutorial.next('mission11'),null);
let step='mission12';
const finale=[];
while(step!=='done'){finale.push(step);assert.equal(tutorial.view(farm({step})).shadeVisible,false);step=tutorial.next(step);assert.ok(finale.length<10)}
assert.deepEqual(finale,['mission12','mission13','mission19','mission20','mission21','mission22']);
assert.equal(tutorial.REWARD_RECEIPT_SECONDS,1.1);

// No extra hand pointers on mission/level explanations.
for(const step of ['mission3','mission8','mission10','mission11','mission16','mission18'])assert.equal(tutorial.view(farm({step})).pointer,null);
assert.equal(tutorial.view(farm({step:'growComplete'})).pointer,'produce');
assert.equal(tutorial.next('employee'),null); // Apple waits for worker animation.
assert.equal(tutorial.next('employee'),null);
assert.equal(tutorial.transition('employee','workerExited'),'rateFlying');
assert.equal(tutorial.transition('rateFlying','rateArrived'),'rate');
assert.equal(tutorial.transition('click','produceStarted'),'appleFlight');
assert.equal(tutorial.transition('appleFlight','productArrived',{stock:1}),'balance');
assert.equal(tutorial.transition('balance','productArrived',{stock:30}),'growComplete');
assert.equal(tutorial.next('hireHelp'),'mission0');
console.log('Farm tutorial regression checks passed: recruitment, 85 coins, navigation, reward, finale and pointers.');

// Construction uses scene-level emphasis, with the newest part lit until completion.
for(let clicks=0;clicks<=10;clicks++){
 const build=tutorial.construction({clicks});
 assert.equal(build.remaining,10-clicks);
 assert.equal(build.highlightAll,clicks===10);
 assert.equal(build.shadeMode,'scene');
}

// A completed production step must be stable across animation frames.
assert.equal(tutorial.transition('growComplete','productArrived',{stock:33}),null);
assert.equal(tutorial.transition('balance','productArrived',{stock:33}),'growComplete');
assert.equal(tutorial.focus('employee'),'worker');

// Closing the mission introduction returns to normal play without a lingering shade.
assert.equal(tutorial.transition('mission7','missionClosed',{employees:1}),'waitRecruit');
for(const step of ['waitRecruit','done'])assert.equal(tutorial.view(farm({step})).shadeVisible,false);

// The closet spotlight follows the supplied artboards, independently of farm/product.
const closetRegions=[['character'],['categories','items'],['character','categories','items'],['gacha'],['level'],['collection'],['undo'],['undo'],[],['reset'],['shuffle'],['shuffle']];
closetRegions.forEach((regions,index)=>assert.deepEqual(Array.from(tutorial.closetView(index+1).regions),regions));
assert.equal(tutorial.closetView('choose').dim,false);
assert.equal(tutorial.closetView(13).dim,false);
