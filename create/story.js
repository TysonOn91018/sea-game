const frame=document.querySelector('#story-frame');
const advance=document.querySelector('#advance');
const storyButton=document.querySelector('#story-button');
const sevenFactories=document.querySelector('.seven-factories');
let sevenFactoryRun=0;
let page=0;
const storyLines={top:['むかしむかし…','ではなく、これは100年後のお話。'],bottom:['西暦2127年。','地球は今よりずっと','にぎやかになっていました。']};
let typewriterRun=0;
let laterRun=0;
const laterLines={
  4:{top:['住む場所も、食べものをつくる','場所も、どんどん足りなく','なってきました。'],bottom:['そこで魚人たちは、地上でみんなと暮らしながら、','ものづくりの場所を海の中につくることにしました。','こうして、新しい計画が動き出したのです！']},
  5:{top:['こうして始まった「海発」プロジェクト！','地上には暮らす場所を。海の中には工場や畑を！','魚人たちの海の開拓が始まりました！']},
  6:{top:['畑をつくって、工場を建てて、仲間を増やして！','海の中はどんどんにぎやかになっていきました。']},
  7:{top:['海の開拓はまだまだこれから！','自分だけの魚人をつくって、好きな工場を選ぼう！'],bottom:['さあ、海の未来をつくろう！']}
};
function startLaterTypewriter(){
  const run=++laterRun;
  const currentPage=page;
  const started=Date.now();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const letters=[];
  let step=0;
  for(const area of ['top','bottom']){
    const target=document.querySelector(`#story-later-${area}`);
    target.replaceChildren();
    if(area==='bottom'&&laterLines[currentPage].bottom)step+=10;
    for(const line of laterLines[currentPage][area]||[]){
      const row=document.createElement('span');row.className='line';
      for(const char of line){
        const letter=document.createElement('span');letter.className='letter';letter.textContent=char;
        letter.dataset.step=step++;
        letters.push(letter);row.append(letter);
      }
      target.append(row);
      step+=3;
    }
  }
  function tick(){
    if(run!==laterRun||page!==currentPage)return;
    const elapsed=Date.now()-started;
    let remaining=0;
    for(const letter of letters){
      const visible=reduce||elapsed>=220+Number(letter.dataset.step)*55;
      letter.style.opacity=visible?'1':'0';
      if(!visible)remaining++;
    }
    if(remaining)requestAnimationFrame(tick);
  }
  tick();
}
let fourthRun=0;
const fourthLines=['…でも、','ちょっと困ったことがありました。','みんなが暮らす地上は、'];
function startFourthPage(){
  const run=++fourthRun;
  const started=Date.now();
  const target=document.querySelector('#story-four-top');
  const letters=[];
  target.replaceChildren();
  let step=0;
  for(const line of fourthLines){
    const row=document.createElement('span');row.className='line';
    for(const char of line){
      const letter=document.createElement('span');letter.className='letter';letter.textContent=char;
      letter.dataset.step=step++;
      letters.push(letter);row.append(letter);
    }
    target.append(row);
    step+=4;
  }
  frame.classList.remove('fourth-playing');
  void frame.offsetWidth;
  frame.classList.add('fourth-playing');
  function tick(){
    if(run!==fourthRun||page!==3)return;
    const elapsed=Date.now()-started;
    let remaining=0;
    for(const letter of letters){
      const visible=elapsed>=220+Number(letter.dataset.step)*58;
      letter.style.opacity=visible?'1':'0';
      if(!visible)remaining++;
    }
    if(remaining)requestAnimationFrame(tick);
  }
  tick();
}

let thirdRun=0;
const thirdObjects=[...document.querySelectorAll('.third-object')];
const thirdLines={top:['空には空飛ぶ乗り物、街には大きなビル、地上には巨大な生き物たち！','そして海の中にも、魚人たちが暮らすにぎやかな世界が広がっていました。'],bottom:['地上は毎日がお祭り騒ぎ！']};
function startThirdPageSequence(){
  const run=++thirdRun;
  const started=Date.now();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const letters=[];
  let step=0;
  for(const area of ['top','bottom']){
    const target=document.querySelector(`#story-three-${area}`);
    target.replaceChildren();
    if(area==='bottom')step+=8;
    for(const line of thirdLines[area]){
      const row=document.createElement('span');row.className='line';
      for(const char of line){
        const letter=document.createElement('span');letter.className='letter';letter.textContent=char;
        letter.dataset.step=step++;
        letters.push(letter);row.append(letter);
      }
      target.append(row);
    }
  }
  function tick(){
    if(run!==thirdRun||page!==2)return;
    const elapsed=Date.now()-started;
    thirdObjects.forEach((object,index)=>{
      const progress=reduce?1:Math.max(0,Math.min(1,(elapsed-index*580)/580));
      const eased=1-Math.pow(1-progress,3);
      object.style.opacity=String(eased);
      object.style.transform=`translateY(${Math.round((1-eased)*10)}px)`;
    });
    let remaining=0;
    for(const letter of letters){
      const visible=reduce||elapsed>=250+Number(letter.dataset.step)*55;
      letter.style.opacity=visible?'1':'0';
      if(!visible)remaining++;
    }
    if(remaining||(!reduce&&elapsed<2320))requestAnimationFrame(tick);
  }
  tick();
}

function updateTypewriter(){
  if(page!==1)return;
  const elapsed=Date.now()-typewriterStartedAt;
  let remaining=0;
  for(const letter of typewriterLetters){
    const visible=elapsed>=250+Number(letter.dataset.step)*65;
    letter.style.opacity=visible?'1':'0';
    if(!visible)remaining++;
  }
  return remaining;
}
function startSecondPageTypewriter(){
  const run=++typewriterRun;
  typewriterStartedAt=Date.now();
  typewriterLetters=[];
  let index=0;
  for(const area of ['top','bottom']){
    const target=document.querySelector(`#story-two-${area}`);
    target.replaceChildren();
    for(const line of storyLines[area]){
      const row=document.createElement('span');row.className='line';
      for(const char of line){
        const letter=document.createElement('span');letter.className='letter';letter.textContent=char;
        letter.dataset.step=index;
        typewriterLetters.push(letter);
        row.append(letter);index++;
      }
      target.append(row);
    }
    if(area==='top')index+=7;
  }
  function tick(){
    if(run!==typewriterRun||page!==1)return;
    if(updateTypewriter()>0)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
function render(){
  frame.style.setProperty('--page',page);
  document.querySelector('.story').style.setProperty('--page',page);
  frame.dataset.page=page;
  document.querySelector('#story-swipe-hint').textContent=page>0&&page<7?`↓ 下にスワイプして次へ · ${page}/6`:'';
}
function setPage(value){if(Math.max(0,Math.min(7,value))===page)return;window.transitionScene(()=>setPageNow(value));}
function setPageNow(value){const previousPage=page;page=Math.max(0,Math.min(7,value));render();if(page===1&&previousPage!==1)startSecondPageTypewriter();else if(previousPage===1&&page!==1)typewriterRun++;if(page===2&&previousPage!==2)startThirdPageSequence();else if(previousPage===2&&page!==2)thirdRun++;if(page===3&&previousPage!==3)startFourthPage();else if(previousPage===3&&page!==3){fourthRun++;frame.classList.remove('fourth-playing');}if(page>=4&&previousPage!==page)startLaterTypewriter();else if(previousPage>=4&&page!==previousPage)laterRun++;if(page===6&&previousPage!==6){sevenFactories.removeAttribute('src');const run=++sevenFactoryRun;requestAnimationFrame(()=>{if(page===6&&run===sevenFactoryRun)sevenFactories.src=`assets/story-seven-factories.svg?v=seven-grow-2&run=${run}`;});}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&page===1)updateTypewriter();});
window.attachStorySwipe(frame,direction=>setPageNow(Math.max(0,Math.min(7,page+direction))),{getPage:()=>page,maxPage:7});
let storyTapPending=false;
storyButton.addEventListener('click',()=>{
  if(storyTapPending)return;
  storyTapPending=true;
  storyButton.classList.add('is-pressed');
  window.setTimeout(()=>{storyButton.classList.remove('is-pressed');storyTapPending=false;if(page===0)setPage(1);},420);
});
document.querySelector('#skip').addEventListener('click',()=>setPage(7));
document.querySelector('#home-skip').addEventListener('click',()=>setPage(7));
const startButton=document.querySelector('#start');
let startTapPending=false;
startButton.addEventListener('click',()=>{
  if(startTapPending)return;
  startTapPending=true;
  startButton.classList.add('is-pressed');
  window.setTimeout(()=>{
    startButton.classList.remove('is-pressed');
    startTapPending=false;
    if(page===7)window.openCreation();
  },420);
});
document.querySelector('#coming-soon button').addEventListener('click',()=>document.querySelector('#coming-soon').close());
document.addEventListener('keydown',event=>{
  if(document.querySelector('#coming-soon').open || !document.querySelector('#creation').hidden)return;
  if(['ArrowLeft','ArrowUp'].includes(event.key)){event.preventDefault();setPage(page-1);}
  else if(['ArrowRight','ArrowDown',' '].includes(event.key)){event.preventDefault();setPage(page+1);}
});
render();

