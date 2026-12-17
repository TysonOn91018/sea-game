(() => {
  const base='assets/creation/';
  if(new URLSearchParams(location.search).has('invalid')){const notice=document.createElement('p');notice.className='profile-error';notice.textContent='リンクを読み込めませんでした。もう一度、魚人を作ってください。';document.body.append(notice);}
  const section=document.createElement('section');
  section.id='creation'; section.hidden=true; section.setAttribute('aria-label','魚人づくり');
  section.innerHTML='<div class="creation-backdrop" aria-hidden="true"></div><div class="creation-frame"><img class="creation-art" alt="" draggable="false"><div class="creation-controls"></div></div>';
  document.body.append(section);
  const art=section.querySelector('.creation-art'),backdrop=section.querySelector('.creation-backdrop'),controls=section.querySelector('.creation-controls');
  const renderer=document.createElement('iframe');
  renderer.src='wardrobe/index.html?v=1.0.355';renderer.className='wardrobe-renderer';renderer.title='服装描画';renderer.setAttribute('aria-hidden','true');renderer.tabIndex=-1;document.body.append(renderer);
  const api=()=>renderer.contentWindow?.ipadWardrobe;
  let catalog=null,category='helmet',refreshEditor=null,previewFrame=0;
  window.addEventListener('message',event=>{if(event.source===renderer.contentWindow&&event.origin===location.origin&&event.data?.type==='ipad-wardrobe-ready'){catalog=api().catalog();if(stage==='editor')render();}});
  let stage='name',name='',sector='',factory=-1,sizes=[1,1,1,1,1];
  let nameReturnStage=null,nameBeforeEdit='';
  const agriculture=['りんご工場','いちご工場','カカオ豆工場','コーヒー豆工場','茶葉工場'];
  const factoryIds={agriculture:['apple','strawberry','cocoa','coffee','tea'],livestock:['wool','egg','pork','honey','milk']};
  function makeProfile(){return SeaProfile.validate({version:1,name,factory:factoryIds[sector][factory],outfit:api().outfit(),sizes});}
  const livestock=['羊毛工場','卵工場','豚肉工場','はちみつ工場','牛乳工場'];
  const point=(node,x,y,w,h)=>{Object.assign(node.style,{left:x/13.66+'%',top:y/10.24+'%',width:w/13.66+'%',height:h/10.24+'%'});return node;};
  function button(label,x,y,w,h,action){const b=document.createElement('button');b.type='button';b.className='creation-hit';b.setAttribute('aria-label',label);point(b,x,y,w,h);b.onclick=action;controls.append(b);return b;}
  function copy(text,x,y,w,h,cls=''){const e=document.createElement('div');e.className='creation-copy '+cls;e.textContent=text;point(e,x,y,w,h);controls.append(e);return e;}
  function go(next){window.transitionScene(()=>{stage=next;render();});}
  function namedHeader(){button('名前を変更',496,46,374,84,()=>{nameReturnStage=stage;nameBeforeEdit=name;go('name');});copy(name,560,55,236,65,'name-header');}
  function picture(file){
    art.src=base+file;
    const stem=file.split('?')[0].replace(/\.svg$/,'');
    const scene=({'confirm-personal':'4','last-personal':'last'})[stem]||stem;
    backdrop.style.backgroundImage=`url("${base}${scene}-edge-left.png?v=1.0.378.2"),url("${base}${scene}-edge-right.png?v=1.0.378.2")`;
  }
  function render(){
    cancelAnimationFrame(previewFrame);previewFrame=0;
    controls.replaceChildren(); section.dataset.stage=stage;
    if(stage==='name'){
      picture('1.svg');
      const input=document.createElement('input');input.className='creation-name';input.type='text';input.maxLength=20;input.autocomplete='off';input.placeholder='好きな名前を入力してください';input.setAttribute('aria-label','魚人の名前');input.value=name;point(input,382,442,601,68);controls.append(input);
      input.onfocus=()=>{picture('2.svg');};input.onblur=()=>{picture(name.trim()?'3.svg':'1.svg');};input.oninput=()=>{name=input.value;input.setCustomValidity('');};
      const submit=()=>{name=input.value.trim();if(!name){input.setCustomValidity('名前を入力してください');input.reportValidity();return;}input.setCustomValidity('');go('confirm');};
      button('この名前にする',480,552,405,100,submit);input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit();};
      if(nameReturnStage){
        button('名前の変更をキャンセル',24,930,180,65,()=>{const destination=nameReturnStage;name=nameBeforeEdit;nameReturnStage=null;go(destination);}).textContent='戻る';
      }else{
        button('ストーリーに戻る',24,930,180,65,()=>window.transitionScene(()=>{section.hidden=true;document.querySelector('.story').hidden=false;})).textContent='戻る';
      }
    }else if(stage==='confirm'){
      picture('confirm-personal.svg?v=1.0.378');copy(`「${name}」で決定しますか？`,396,420,575,100,'cream');
      const back=button('戻って変更する',405,515,292,84,()=>go('name'));back.innerHTML='<img src="assets/creation/name-button-back.svg?v=1.0.378" alt="">';back.classList.add('confirmation-action','confirmation-back');
      const confirm=button('この名前で決定',703,515,258,84,()=>{
        const destination=nameReturnStage||'greeting';nameReturnStage=null;
        try{const saved=JSON.parse(localStorage.getItem('fishman-profile'));if(saved){saved.name=name;localStorage.setItem('fishman-profile',JSON.stringify(saved));}}catch{}
        go(destination);
      });confirm.innerHTML='<img src="assets/creation/name-button-confirm.svg?v=1.0.378" alt="">';confirm.classList.add('confirmation-action','confirmation-confirm');
    }else if(stage==='greeting'){
      picture('5.svg');copy(`${name}、よろしくね！`,388,82,570,66,'cream');button('次は見た目を決める',334,52.5,698,163,()=>go('editor')).classList.add('dialogue-hit');
    }else if(stage==='editor'){
      picture('editor.svg?v=1.0.378');namedHeader();
      const character=document.createElement('div');character.className='creation-character group-character';character.setAttribute('aria-label','魚人のプレビュー');point(character,515,240,340,530);controls.append(character);
      const update=()=>{if(previewFrame)return;previewFrame=requestAnimationFrame(()=>{previewFrame=0;if(character.isConnected&&api()?.ready()){api().body(sizes);const delta=(sizes[0]-1)/.2,height=530+delta*(delta<0?80:130);point(character,515,770-height,340,height);character.innerHTML=api().snapshot();}});};
      const categories=[['suit','セット'],['skin','肌'],['helmet','帽子'],['neck','首'],['shirt','トップス'],['outerwear','アウター'],['pants','ボトムス'],['gloves','手袋'],['cape','背中'],['shoes','靴']];
      const tabs=document.createElement('div');tabs.className='group-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','服装カテゴリー');point(tabs,39.25,201.25,67.5,578.5);controls.append(tabs);
      const cover=document.createElement('div');cover.className='group-wardrobe-cover';point(cover,106,203,303,576);cover.setAttribute('aria-hidden','true');controls.append(cover);
      const heading=copy('',113,149,294,45,'group-heading');
      const panel=document.createElement('div');panel.className='group-wardrobe';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-label','服装一覧');point(panel,125,221,275,552);controls.append(panel);
      const draw=()=>{
        const scroll=panel.scrollTop;panel.replaceChildren();tabs.replaceChildren();heading.textContent=categories.find(([id])=>id===category)[1];
        const outfit=api()?.ready()?api().outfit():{};
        categories.forEach(([id,label])=>{const tab=document.createElement('button');tab.type='button';tab.setAttribute('role','tab');tab.setAttribute('aria-label',label);tab.setAttribute('aria-selected',String(category===id));const icon=document.createElement('img');icon.alt='';icon.src=`wardrobe/svg/ui/${id}.svg`;tab.append(icon);tab.onclick=()=>{category=id;panel.scrollTop=0;draw();};tabs.append(tab);});
        if(!catalog){panel.textContent='読み込み中…';return;}
        const choices=[{id:null,name:'外す',icon:null},...catalog[category]];
        choices.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='group-garment';b.setAttribute('aria-label',item.name);b.title=item.name;b.setAttribute('aria-pressed',String((outfit[category]||null)===item.id));if(item.icon){const img=document.createElement('img');img.src=item.icon;img.alt='';img.loading='lazy';b.append(img);}else b.textContent='−';b.onclick=()=>{api().select(category,item.id);update();draw();};panel.append(b);});panel.scrollTop=scroll;
      };
      refreshEditor=()=>{update();draw();};draw();update();
      const labels=['身長','体の太さ','腕の長さ','脚の長さ','頭の大きさ'];
      labels.forEach((label,i)=>{const input=document.createElement('input');input.type='range';input.min='.8';input.max='1.2';input.step='.01';input.value=sizes[i];input.className='creation-range';input.setAttribute('aria-label',label);point(input,1025,278+i*111,266,27);input.oninput=()=>{sizes[i]=+input.value;update();};controls.append(input);});
      button('服装を元に戻す',105,818,66,74,()=>{api()?.undo();refreshEditor();});
      button('服装をすべて外す',193,818,66,74,()=>{api()?.clear();refreshEditor();});
      button('服装をランダムにする',278,818,66,74,()=>{api()?.random();refreshEditor();});
      button('体型をリセット',1036,818,66,74,()=>{sizes=[1,1,1,1,1];render();});
      button('体型を元に戻す',1123,818,66,74,()=>{sizes=[1,1,1,1,1];render();});
      button('体型をランダムにする',1209,818,66,74,()=>{sizes=sizes.map(()=>.8+Math.random()*.4);render();});
      const confirm=button('この見た目で決定',460,870,445,110,()=>go('intro'));confirm.disabled=!catalog;
    }else if(stage==='intro'){
      picture('intro-personal.svg?v=1.0.356');
      const character=document.createElement('div');character.className='creation-character group-character intro-personal-character';character.setAttribute('aria-label','作った魚人のプレビュー');const height=Math.min(580,530+(sizes[0]-1)/.2*80);point(character,513,780-height,340,height);if(api()?.ready()){api().body(sizes);character.innerHTML=api().snapshot();}controls.append(character);
      button('工場を選ぶ',188.5,52.5,989,163,()=>go('sector')).classList.add('dialogue-hit');button('見た目に戻る',54,890,190,86,()=>go('editor'));
    }else if(stage==='sector'){
      picture('8.svg');namedHeader();button('農業を選ぶ',226.5,319.5,385.65,385.65,()=>{sector='agriculture';factory=-1;go('factory');}).classList.add('sector-hit');button('畜産業を選ぶ',753.151,319.5,385.65,385.65,()=>{sector='livestock';factory=-1;go('factory');}).classList.add('sector-hit');button('戻る',54,890,190,86,()=>go('intro'));
    }else if(stage==='factory'){
      picture(`${sector}-background.svg`);namedHeader();
      const labels=sector==='agriculture'?agriculture:livestock;
      const positions=[[416,273],[683,273],[950,273],[543,507],[809,507]];
      const labelWidths=sector==='agriculture'?[161,161,184,207,139]:[139,116,139,184,139];
      positions.forEach(([cx,cy],i)=>{
        const visual=document.createElement('div');visual.className='factory-visual'+(factory===i?' selected':factory>=0?' muted':'');
        visual.style.transformOrigin=`${cx/13.66}% ${(cy+110)/10.24}%`;
        const image=document.createElement('img');image.src=base+`${sector}-factory-${i}.svg`;image.alt='';visual.append(image);
        if(factory===i){const label=document.createElement('div');label.className='factory-selected-label';label.textContent=labels[i];point(label,cx-labelWidths[i]/2,cy-22,labelWidths[i],44);visual.append(label);}
        controls.append(visual);
        const b=button(labels[i],cx-100,cy-40,200,235,()=>{factory=i;render();});b.classList.add('factory-hit');b.setAttribute('aria-pressed',String(factory===i));
      });
      const footer=document.createElement('img');footer.className='factory-footer';footer.src=base+`${sector}-background.svg`;footer.alt='';controls.append(footer);
      if(factory>=0){
        const enabled=document.createElement('img');enabled.className='creation-enabled';enabled.src=base+`${sector}-1.svg`;enabled.alt='';controls.append(enabled);
        button('この工場で決定',460,870,445,110,()=>{SeaProfile.save(makeProfile());go('done');});
      }
      button('業種の選択に戻る',54,890,190,86,()=>go('sector'));
    }else if(stage==='done'){
      picture('last-personal.svg?v=1.0.378');
      const character=document.createElement('div');character.className='creation-character group-character completion-character';character.setAttribute('aria-label','完成した魚人のプレビュー');
      const height=400+(sizes[0]-1)/.2*60;point(character,30,940-height,310,height);
      if(api()?.ready()){api().body(sizes);character.innerHTML=api().snapshot();}controls.append(character);
      const profile=makeProfile();
      const gameURL=new URL('../index.html',location.href);gameURL.hash='fishman='+SeaProfile.encode(profile);
      const qr=qrcode(0,'M');qr.addData(gameURL.href,'Byte');qr.make();
      const qrBox=document.createElement('div');qrBox.className='transfer-qr';qrBox.setAttribute('role','img');qrBox.setAttribute('aria-label','この魚人でゲームを始めるQRコード');point(qrBox,473,384,420,420);qrBox.innerHTML=qr.createSvgTag({cellSize:4,margin:4,scalable:true});controls.append(qrBox);
      const start=document.createElement('a');start.className='creation-hit transfer-start';start.href=gameURL.href;start.setAttribute('aria-label','この端末でゲームを始める');point(start,865,872,453,102);controls.append(start);
      const copyLink=button('ゲームのリンクをコピー',30,936,310,65,async()=>{try{await navigator.clipboard.writeText(gameURL.href);copyLink.textContent='コピーしました';}catch{const field=document.createElement('input');field.value=gameURL.href;field.setAttribute('aria-label','ゲームのリンク');point(field,30,936,600,65);controls.append(field);field.select();}});copyLink.textContent='リンクをコピー';
    }
  }
  window.openCreation=()=>window.transitionScene(()=>{document.querySelector('.story').hidden=true;section.hidden=false;stage='name';render();});
})();
