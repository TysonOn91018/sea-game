/* Time-based native scrolling: user input always takes priority. */
(function(root){
 function create(story,control,{requestFrame=root.requestAnimationFrame.bind(root),cancelFrame=root.cancelAnimationFrame.bind(root)}={}){
  let frame=0,last=null,elapsed=0,position=0,playing=false,started=false,finished=false;
  function paint(){
   control.hidden=story.hidden||!started||finished;
   control.textContent=playing?'Ⅱ 一時停止':'▶ 続きから読む';
   control.setAttribute('aria-label',playing?'ストーリーの自動スクロールを一時停止':'ストーリーの自動スクロールを再開');
   control.setAttribute('aria-pressed',String(playing));
  }
  function pause(){playing=false;cancelFrame(frame);frame=0;last=null;paint();}
  function tick(now){
   frame=0;if(!playing)return;
   if(story.hidden){pause();return;}
   const dt=last===null?0:Math.max(0,Math.min(.1,(now-last)/1000));last=now;elapsed+=dt;
   const end=Math.max(0,story.scrollHeight-story.clientHeight);
   // About 23 seconds per viewport; ease into motion without jumping on resume.
   position=Math.min(end,position+story.clientHeight/23*dt*Math.min(1,elapsed/1.6));
   story.scrollTop=position;
   if(position>=end){finished=true;pause();return;}
   frame=requestFrame(tick);
  }
  function play(){
   if(playing)return;
   position=story.scrollTop;started=true;finished=false;elapsed=0;last=null;playing=true;paint();frame=requestFrame(tick);
  }
  function stop(){pause();started=false;paint();}
  control.onclick=()=>playing?pause():play();paint();
  return {play,pause,stop,refresh:paint,get playing(){return playing;}};
 }
 root.SeaStoryReader={create};
 if(typeof module!=='undefined')module.exports=root.SeaStoryReader;
})(typeof window!=='undefined'?window:globalThis);
