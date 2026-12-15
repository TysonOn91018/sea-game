(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let animations=[];
  window.transitionScene=change=>{
    animations.forEach(animation=>animation.cancel());animations=[];
    change();
    window.SeaLoading?.refresh();
    if(reduced.matches)return;
    const frame=document.querySelector('#creation:not([hidden]) .creation-frame, .story:not([hidden]) .story-frame');
    const backdrop=document.querySelector('#creation:not([hidden]) .creation-backdrop, .story:not([hidden]) .story-backdrop');
    if(frame)animations.push(frame.animate([
      {opacity:0,transform:'translateY(10px)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'}));
    if(backdrop)animations.push(backdrop.animate([{opacity:.4},{opacity:1}],{duration:300,easing:'ease-out'}));
  };
})();
