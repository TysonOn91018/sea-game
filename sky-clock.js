// Local device time drives a stylized 06:00–18:00 day, without location services.
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SeaSkyClock=api})(typeof window==='undefined'?globalThis:window,()=>{
 const keys=[
  [0,'#111d3d','#3a507a',0],[5,'#343453','#94788d',0],
  [6,'#f5b29e','#ffe3bb',.45],[8,'#b6e5f5','#fff5d8',1],
  [12,'#8fd5f0','#e0f7ee',1],[16,'#b6dfee','#fff0cf',1],
  [18,'#df8c9d','#ffd3ac',.4],[19,'#494772','#ad829c',0],
  [21,'#1b294b','#465c83',0],[24,'#111d3d','#3a507a',0]
 ];
 function color(a,b,t){
  const parts=[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0'));
  return '#'+parts.join('');
 }
 function sample(date=new Date()){
  const hour=date.getHours()+date.getMinutes()/60+date.getSeconds()/3600;
  const right=keys.findIndex(k=>k[0]>hour),a=keys[right-1],b=keys[right],t=(hour-a[0])/(b[0]-a[0]);
  const day=hour>=6&&hour<18,progress=day?(hour-6)/12:((hour+6)%24)/12;
  const x=90+1260*progress;
  const horizon=77+90*Math.sin(Math.PI*x/1440);
  const y=horizon-14-110*Math.sin(Math.PI*progress);
  const daylight=a[3]+(b[3]-a[3])*t;
  return {hour,day,x,y,top:color(a[1],b[1],t),horizon:color(a[2],b[2],t),daylight,night:1-daylight};
 }
 function apply(model,doc){
  doc.getElementById('clockSkyTop').setAttribute('stop-color',model.top);
  doc.getElementById('clockSkyHorizon').setAttribute('stop-color',model.horizon);
  for(const [id,visible] of [['clockSun',model.day],['clockMoon',!model.day]]){
   const body=doc.getElementById(id);body.setAttribute('transform',`translate(${model.x.toFixed(3)} ${model.y.toFixed(3)})`);body.style.opacity=visible?'1':'0';
  }
  doc.getElementById('clockStars').style.opacity=String(model.night*.85);
  doc.getElementById('clockSkyArt').style.opacity=String(.55+model.daylight*.45);
  doc.documentElement.style.setProperty('--sea-daylight',String(model.daylight));
  doc.documentElement.style.setProperty('--sea-night',String(model.night));
 }
 function mount(doc=document,win=window,now=()=>new Date()){
  let timer=0;
  function stop(){win.clearInterval(timer);timer=0}
  function refresh(){stop();apply(sample(now()),doc);if(!doc.hidden)timer=win.setInterval(()=>apply(sample(now()),doc),30000)}
  doc.addEventListener('visibilitychange',refresh);win.addEventListener('pageshow',refresh);win.addEventListener('pagehide',stop);refresh();
  return ()=>{stop();doc.removeEventListener('visibilitychange',refresh);win.removeEventListener('pageshow',refresh);win.removeEventListener('pagehide',stop)};
 }
 return {sample,apply,mount};
});
