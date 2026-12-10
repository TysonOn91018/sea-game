'use strict';

// Shared tutorial policy. Farm controllers retain only data, copy and animation adapters.
window.FarmTutorial=(()=>{
const TUTORIAL_ORDER=['start','click','appleFlight','balance','sellGoal','growComplete','sellIntro','sell','saleReward','saleCoins','shop','hireCoins','hireConditions','hireUnlock','hireExplain','hireFirst','employee','rateFlying','rate','hireSkills','hireHelp','mission0','mission1','mission2','mission3','mission4','mission5','mission6','mission7','mission8','mission9','mission17','mission10','mission11','mission12','mission13','mission14','mission15','mission16','mission18','mission19','mission20','mission21','mission22','factory','newFactory','waitRecruit','closing','done'];
const TUTORIAL_LINES={
 factory:'右上角可以查看招募进度，先雇满5名鱼人吧！',newFactory:'右上角可以查看招募进度，先雇满5名鱼人吧！',closing:'开始工作吧！'
};
const growGuideLines={
 start:'好！接下来生产苹果吧！',
 click:'点击上面的按钮吧！',
 appleFlight:'点击上面的按钮吧！',
 balance:'来生产30个苹果吧！',
 sellGoal:'继续点击吧！',
 growComplete:'哦！已经生产了30个苹果！'
};
const sellGuideLines={
 sellIntro:'已经装好一箱苹果了！',
 sell:'卖掉苹果，赚取金币吧！',
 saleReward:'做得好！',
 saleCoins:'这样就拿到金币了！'
};
const hireGuide={
 shop:['哦！可以雇用第一位员工了！',76.416,640.192,271.609],
 hireCoins:['用金币来雇用员工吧！',107.416,640.192,233.609],
 hireConditions:['完成名牌上写着的条件，',80.416,640.192,285.609],
 hireUnlock:['就能解锁新的员工！',83.416,640.192,259.609],
 hireExplain:['各位鱼人都有自己的技能。',37.416,686.192,359.609],
 hireFirst:['先雇用这位兼职鱼人吧！',59.416,638.192,321.609],
 employee:['这位兼职鱼人会提高苹果的生产速度！',97.416,99.192,284.609],
 rateFlying:['这位兼职鱼人会提高苹果的生产速度！',97.416,99.192,284.609],
 rate:['这位兼职鱼人会提高苹果的生产速度！',97.416,99.192,284.609],
 hireSkills:['每位鱼人都有独特的技能，',130.416,780.192,223.609],
 hireHelp:['会帮助你提高工厂的产量！',130.416,780.192,247.609]
};
const HIRE_DELAYS={
 shop:[3,'hireCoins'],hireCoins:[2.7,'hireConditions'],hireConditions:[2.7,'hireUnlock'],
 hireUnlock:[2.7,'hireExplain'],hireExplain:[2.7,'hireFirst'],
 rate:[3,'hireSkills'],hireSkills:[2.7,'hireHelp'],hireHelp:[2.7,'mission0']
};
const missionLines=[
 'あの上の工場は、まだレベル1じゃ！','工場をどんどん大きくするのじゃ！',
 'ミッションをクリアすると、工場のレベルを上げられるぞ！',
 'このボタンを押すと、ミッションを確認できるぞ！',
 'ミッションをクリアして、お金を稼ぐのじゃ！',
 'ワシから最初のミッションを出してやろう！',
 'スタッフを5人雇えば、このミッションは達成じゃ！',
 'さっそくスタッフを集めてくるのじゃ！',
 'おお！ミッション達成じゃ！報酬を受け取るのじゃ！',
 'よくやったのう！これでコインが増えたぞ！',
 '＋ボタンを押すと、レベルアップに必要なお金が確認できるぞ！',
 '必要なコインが貯まったら、ここからレベルアップできるぞ！',
 'ミッションをクリアしてコインを集め、','工場をどんどん大きくするのじゃ！',
 '＋ボタンを押すと、レベルアップに必要なお金が確認できるぞ！',
 'おおっ！育てるのじゃ！','ミッションを達成したようじゃぞ！確認してみるのじゃ！',
 '次は工場のレベルを上げてみるのじゃ！',
 'おお！ミッション達成じゃ！報酬を受け取るのじゃ！',
 'これでチュートリアルはおしまいじゃ！','さあ、自分だけの工場を',
 'どんどん大きくするのじゃ！','ワシも応援しておるぞ！'
];
// Shared post-reward sequence: wallet → level → plus → upgrade panel → closing.
function nextMissionGuideStep(number){
 if([3,7,8,10,11,16,18].includes(number))return null;
 if(number===13)return 'mission19';
 if(number>=19)return number===22?'done':'mission'+(number+1);
 if(number===9)return 'mission17';
 if(number===17)return 'mission10';
 return number===13||number===15?'done':'mission'+(number+1);
}
// Pointer presence follows the accepted Apple tutorial in every farm.
function tutorialPointer(step){
 return ({click:'produce',appleFlight:'produce',balance:'produce',sellGoal:'produce',growComplete:'produce',sell:'sell',hireFirst:'hire',mission7:'closeMission'})[step]||null;
}

const PRESENT_COIN_THRESHOLD=85;
const REWARD_RECEIPT_SECONDS=1.1;
const brightSteps=new Set(['waitRecruit','done','mission1','mission12','mission13','mission19','mission20','mission21','mission22']);
const transitions={opening0:'opening1',opening1:'building',start:'click',growComplete:'sellIntro',sellIntro:'sell',saleReward:'saleCoins',saleCoins:'shop',factory:'waitRecruit',newFactory:'waitRecruit',closing:'done'};
function next(step){
 if(/^mission\d+$/.test(step))return nextMissionGuideStep(Number(step.slice(7)));
 return transitions[step]||HIRE_DELAYS[step]?.[1]||null;
}
function transition(step,event,{stock=0,target=30,employees=0}={}){
 if(event==='productArrived'){
  if(step!=='growComplete'&&growGuideLines[step]&&stock>=target)return 'growComplete';
  if(step==='appleFlight')return 'balance';
  if(step==='balance'&&stock>=10)return 'sellGoal';
 }
 if(event==='staffReady'&&step==='waitRecruit'&&employees>=5)return 'mission16';
 if(event==='missionClosed'&&step==='mission7')return employees>=5?'mission16':'waitRecruit';
 const events={produceStarted:{click:'appleFlight'},saleCompleted:{sell:'saleReward',sellIntro:'saleReward'},hired:{hireFirst:'employee'},workerExited:{employee:'rateFlying'},rateArrived:{rateFlying:'rate'},missionOpened:{mission3:'mission4',mission16:'mission8'},missionClaimed:{mission8:'mission18'},rewardSettled:{mission18:'mission9'},upgradeOpened:{mission10:'mission11'},upgradeClosed:{mission11:'mission12'}};
 return events[event]?.[step]||null;
}
function focus(step){
 if(step.startsWith('opening'))return 'intro';
 if(step==='building')return 'build';
 if(['start','click','appleFlight','balance','sellGoal','growComplete'].includes(step))return 'produce';
 if(['sellIntro','sell'].includes(step))return 'sell';
 if(['saleReward','saleCoins','hireCoins','mission9'].includes(step))return 'coins';
 if(step==='employee')return 'worker';
 if(hireGuide[step])return ['rateFlying','rate'].includes(step)?'rate':'hire';
 if(['mission3','mission16'].includes(step))return 'mission';
 if(['mission10','mission17'].includes(step))return 'level';
 return '';
}
// A farm adapts its data once. Neither policy nor UI code needs to guess its field names.
// Bright regions from Closet-1.svg through Closet-12.svg. No blanket Header exemption.
function closetView(step){
 const regions={0:['navigation'],1:['character'],2:['categories','items'],3:['character','categories','items'],4:['gacha'],5:['level'],6:['collection'],7:['undo'],8:['undo'],9:[],10:['reset'],11:['shuffle'],12:['shuffle'],14:['back']};
 return {dim:step!=='choose'&&step!==13,regions:regions[step]||[]};
}
function construction({clicks,total=10}){
 const complete=clicks>=total;
 return {complete,remaining:Math.max(0,total-clicks),shadeMode:'scene',highlightAll:complete};
}
function view({step,complete,skipTutorial=false,sold=0,coins=0,closetTutorial=null}){
 const enabled=!skipTutorial;
 const presentReady=complete&&enabled&&['waitRecruit','done'].includes(step);
 return {
  navigationVisible:complete&&(skipTutorial||step==='done'||!!closetTutorial),
  recruitmentVisible:complete&&sold>0&&(skipTutorial||TUTORIAL_ORDER.indexOf(step)>=TUTORIAL_ORDER.indexOf('shop')),
  shadeVisible:enabled&&!brightSteps.has(step),
  pointer:enabled?tutorialPointer(step):null,
  focus:enabled?focus(step):'',
  stockVisible:complete&&TUTORIAL_ORDER.indexOf(step)>=TUTORIAL_ORDER.indexOf('click'),
  coinsVisible:complete&&TUTORIAL_ORDER.indexOf(step)>=TUTORIAL_ORDER.indexOf('sell'),
  rateVisible:complete&&TUTORIAL_ORDER.indexOf(step)>=TUTORIAL_ORDER.indexOf('rateFlying'),
  missionVisible:complete&&(skipTutorial?sold>0:['waitRecruit','done'].includes(step)||/^mission\d+$/.test(step)),
  presentReady,
  presentEligible:presentReady&&coins>=PRESENT_COIN_THRESHOLD
 };
}
return Object.freeze({TUTORIAL_ORDER, TUTORIAL_LINES, growGuideLines, sellGuideLines, hireGuide, HIRE_DELAYS, missionLines, nextMissionGuideStep, tutorialPointer,next,transition,focus,view,PRESENT_COIN_THRESHOLD,REWARD_RECEIPT_SECONDS,construction,closetView});
})();
