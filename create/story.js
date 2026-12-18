// A native, unsnapped reading surface. Every chapter remains in document flow.
(() => {
 const story=document.querySelector('.story'),template=document.querySelector('#story-frame');
 const replay=new URLSearchParams(location.search).get('replay')==='1';
 const returnToGame=()=>location.replace('../index.html?skipCreate=1');
 if(replay){
  document.title='海発 KAIHATSU｜ストーリー';
  const back=document.createElement('button');back.className='story-return-game';back.textContent='工場に戻る';back.onclick=returnToGame;document.body.append(back);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const chapters=[],visible=new Set();let scheduled=false;
 const playback=document.createElement('button');playback.type='button';playback.className='story-playback-control';document.body.append(playback);
 const reader=SeaStoryReader.create(story,playback);
 const narration={
  1:{type:'two',top:['むかしむかし…','ではなく、これは100年後のお話。'],bottom:['西暦2127年。','地球は今よりずっと','にぎやかになっていました。']},
  2:{type:'three',top:['空には空飛ぶ乗り物、街には大きなビル、地上には巨大な生き物たち！','そして海の中にも、魚人たちが暮らすにぎやかな世界が広がっていました。'],bottom:['地上は毎日がお祭り騒ぎ！']},
  3:{type:'four',top:['…でも、','ちょっと困ったことがありました。','みんなが暮らす地上は、']},
  4:{type:'later',top:['住む場所も、食べものをつくる','場所も、どんどん足りなく','なってきました。'],bottom:['そこで魚人たちは、地上でみんなと暮らしながら、','ものづくりの場所を海の中につくることにしました。','こうして、新しい計画が動き出したのです！']},
  5:{type:'later',top:['こうして始まった「海発」プロジェクト！','地上には暮らす場所を。海の中には工場や畑を！','魚人たちの海の開拓が始まりました！']},
  6:{type:'later',top:['畑をつくって、工場を建てて、仲間を増やして！','海の中はどんどんにぎやかになっていきました。']},
  7:{type:'later',top:['海の開拓はまだまだこれから！','自分だけの魚人をつくって、好きな工場を選ぼう！'],bottom:['さあ、海の未来をつくろう！']}
 };
 const titles=['海発のものがたり','100年後の地球','にぎやかな世界','地上がいっぱいに','海の中で新しい計画を','海発プロジェクト','仲間と工場を増やそう','海の未来をつくろう'];
 const layers=[['.second-star-layer',1],['.third-object,.third-star-layer',2],['.fourth-layer',3],['.imagination-layer',4],['.six-card',5],['.seven-factories',6]];
 story.replaceChildren();story.classList.add('story-scroll');story.tabIndex=0;
 story.setAttribute('aria-label','海発のものがたり。下にスクロールして読む');
 for(let index=0;index<(replay?7:8);index++){
  const chapter=document.createElement('article');chapter.className='story-chapter';chapter.id=`story-chapter-${index}`;chapter.setAttribute('aria-label',titles[index]);
  const frame=template.cloneNode(true);frame.removeAttribute('id');frame.dataset.page=index;frame.classList.add('story-reading-frame');frame.style.setProperty('--page',index);frame.querySelector('.story-art').src=`assets/story-chapter-${index}.svg?v=1.0.382`;
  for(const node of frame.querySelectorAll('[id]'))node.removeAttribute('id');
  frame.querySelector('.advance-hit')?.remove();frame.querySelector('.story-swipe-hint')?.remove();
  for(const [selector,owner] of layers)if(index!==owner)frame.querySelectorAll(selector).forEach(node=>node.remove());
  for(const type of ['two','three','four','later']){
   const copy=frame.querySelector(`.story-${type}-copy`);
   if(!copy)continue;
   if(narration[index]?.type!==type){copy.remove();continue;}
   for(const area of ['top','bottom']){
    const target=copy.querySelector(`.story-${type}-${area}`);if(!target)continue;
    target.replaceChildren();target.classList.add('story-text-group');let letterIndex=0;
    for(const text of narration[index][area]||[]){
     const line=document.createElement('span');line.className='line scroll-story-line';const accessible=document.createElement('span');accessible.className='story-a11y-text';accessible.textContent=text;const visual=document.createElement('span');visual.setAttribute('aria-hidden','true');line.append(accessible,visual);
     for(const char of Array.from(text)){const letter=document.createElement('span');letter.className='story-letter';letter.textContent=char;letter.style.setProperty('--letter-delay',`${letterIndex++*.065}s`);visual.append(letter);}
     target.append(line);
    }
   }
  }
  frame.querySelectorAll('img').forEach(img=>{img.draggable=false;img.loading=index<2?'eager':'lazy';img.decoding='async';});
  if(index===0){
   frame.querySelector('.story-button-hit').onclick=()=>{frame.querySelector('.story-read-hint')?.remove();reader.play();};
   const skip=document.createElement('button');skip.type='button';skip.className='home-skip-button';skip.setAttribute('aria-label','ストーリーをスキップして魚人をつくる');skip.innerHTML='<span class="home-skip-label">ストーリーを<strong>スキップ</strong>してはじめる</span><span class="home-skip-arrow" aria-hidden="true"></span>';skip.onclick=()=>{reader.stop();if(replay)returnToGame();else window.openCreation();};if(replay){skip.setAttribute('aria-label','工場に戻る');skip.querySelector('.home-skip-label').textContent='工場に戻る';}frame.append(skip);
   const hint=document.createElement('p');hint.className='story-read-hint';hint.textContent='STORYを押すと、ゆっくり自動で読み進めます';frame.append(hint);
  }else frame.querySelectorAll('.story-button-hit').forEach(node=>node.remove());
  if(index===7)frame.querySelector('.start-hit').onclick=()=>{reader.stop();window.openCreation();};
  else frame.querySelector('.start-hit')?.remove();
  const backdrop=document.createElement('div');backdrop.className='chapter-backdrop';backdrop.setAttribute('aria-hidden','true');backdrop.style.setProperty('--page',index);
  chapter.append(backdrop,frame);story.append(chapter);chapters.push(chapter);
 }
 // Inline the existing artwork so every factory can follow the reading progress.
 const factoryImage=chapters[6].querySelector('.seven-factories');
 let factoriesLoaded=false;
 function loadFactories(){
 if(factoriesLoaded)return;factoriesLoaded=true;
 fetch(factoryImage.src).then(response=>{if(!response.ok)throw new Error('Factory artwork unavailable');return response.text();}).then(source=>{
  const svg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
  if(svg.localName!=='svg')throw new Error('Invalid factory artwork');
  svg.querySelectorAll('style').forEach(node=>node.remove());
  const holder=document.createElement('div');holder.className='seven-factories';holder.setAttribute('aria-hidden','true');
  const order=[7,8,9,0,1,2,3,6,4,5];
  order.forEach((id,index)=>{const node=svg.querySelector(`.factory-${id}`);node.dataset.revealOrder=index;node.style.opacity=reduced.matches?1:0;});
  holder.append(document.importNode(svg,true));factoryImage.replaceWith(holder);schedule();
 }).catch(()=>{factoryImage.style.opacity=1;});
 }
 const clamp=value=>Math.max(0,Math.min(1,value));
 function update(){
  scheduled=false;
  const height=story.clientHeight;
  const atEnd=story.scrollHeight-height-story.scrollTop<3;
  // Read geometry before writing styles, avoiding forced layout per line.
  const measurements=[...visible].map(chapter=>{const frame=chapter.querySelector('.story-reading-frame');return {frame,rect:frame.getBoundingClientRect(),groups:[...frame.querySelectorAll('.story-text-group')].map(group=>({group,top:group.getBoundingClientRect().top}))};});
  for(const {frame,rect,groups} of measurements){
   const progress=clamp((height*.95-rect.top)/(height*.4+rect.height*.55));
   for(const {group,top} of groups)if(reduced.matches||atEnd||top<height*.84)group.classList.add('is-revealing');
   const objects=frame.querySelectorAll('.imagination-layer');
   frame.querySelectorAll('.third-object').forEach((node,index)=>{
    const amount=reduced.matches?1:clamp((progress-.16-index*.21)/.16),p=amount*amount*(3-2*amount);
    node.style.opacity=p;node.style.transform=`translate3d(0,${(1-p)*30}px,0) scale(${.96+p*.04})`;
   });
   const title=frame.querySelector('.fourth-full-title');
   if(title){
    title.style.opacity=reduced.matches?1:clamp((progress-.38)/.12);
    if(!reduced.matches&&progress>=.5)title.classList.add('is-emphasized');
   }
   frame.querySelectorAll('.factory').forEach(node=>{
    const amount=reduced.matches?1:clamp((progress-.1-Number(node.dataset.revealOrder)*.075)/.065);
    const p=amount*amount*(3-2*amount);
    node.style.opacity=p;node.style.transform=`translateY(${(1-p)*24}px) scale(${.94+p*.06})`;
   });
   // Give each photograph its own reveal interval, with a pause before the next.
   frame.querySelectorAll('.six-card').forEach((node,index)=>{
    const amount=reduced.matches?1:clamp((progress-.18-index*.28)/.2);
    const p=amount*amount*(3-2*amount);
    node.style.opacity=p;
    node.style.transform=`translate3d(0,${(1-p)*40}px,0) scale(${.97+p*.03})`;
   });
   objects.forEach((node,index)=>{
    const p=reduced.matches?1:clamp((progress-.12-index*.11)/.3);
    node.style.opacity=p;node.style.transform=`translate3d(0,${(1-p)*32}px,0)`;
   });
  }
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){entry.target.classList.toggle('is-reading',entry.isIntersecting);if(entry.isIntersecting){visible.add(entry.target);if(entry.target===chapters[6])loadFactories();}else{visible.delete(entry.target);const title=entry.target.querySelector('.fourth-full-title');title?.classList.remove('is-emphasized');}}
  schedule();
 },{root:story,rootMargin:'160px 0px',threshold:0});
 chapters.forEach(chapter=>observer.observe(chapter));
 // Leave all wheel/touch/key scrolling native; only suspend automatic movement.
 for(const event of ['wheel','touchstart','pointerdown'])story.addEventListener(event,()=>reader.pause(),{passive:true});
 story.addEventListener('keydown',event=>{if(!event.target.closest('button,input,a')&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))reader.pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reader.pause();});
 const playbackVisibility=new MutationObserver(()=>{if(story.hidden)reader.pause();reader.refresh();});playbackVisibility.observe(story,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('pagehide',()=>reader.stop());
 story.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);reduced.addEventListener('change',()=>{for(const chapter of chapters){const title=chapter.querySelector('.fourth-full-title');title?.classList.remove('is-emphasized');}schedule();});
 document.querySelector('#coming-soon button').onclick=()=>document.querySelector('#coming-soon').close();
})();
