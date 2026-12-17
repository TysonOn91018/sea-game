// Personal factory ownership and elapsed production. No per-second cloud writes.
(function(root){
 const KEY='sea-game-personal-factories-v1',PRICE=1000,OPEN=['apple','milk'];
 function valid(value){return !!value&&value.version===1&&OPEN.includes(value.active)&&Array.isArray(value.owned)&&value.owned.length>0&&value.owned.length<=2&&new Set(value.owned).size===value.owned.length&&value.owned.every(id=>OPEN.includes(id))&&value.owned.includes(value.active)&&Number.isFinite(value.coins)&&value.coins>=0}
 function purchase(book,id,coins){if(!OPEN.includes(id))return {error:'locked'};if(book.owned.includes(id))return {error:'owned'};if(!Number.isFinite(coins)||coins<PRICE)return {error:'funds'};return {book:{...book,coins:coins-PRICE,owned:[...book.owned,id]}}}
 function production(stock,seconds,rate,options={}){
  const dt=Math.max(0,Number.isFinite(seconds)?seconds:0),speed=Math.max(0,Number.isFinite(rate)?rate:0);
  if(!options.autoSell)return {stock:stock+dt*speed,coins:0,sold:0,clock:0};
  const interval=options.interval||120,clock=options.clock||0,ticks=Math.floor((clock+dt)/interval),remaining=(clock+dt)%interval;
  if(!ticks)return {stock:stock+dt*speed,coins:0,sold:0,clock:remaining};
  const before=stock+Math.max(0,dt-remaining)*speed,first=options.firstSize||options.crateSize||50,size=options.crateSize||50;
  const crates=before>=first?1+Math.floor((before-first)/size):0,sold=crates?first+(crates-1)*size:0;
  return {stock:before-sold+remaining*speed,coins:crates*(options.price||50),sold,clock:remaining};
 }
 const api={KEY,PRICE,OPEN,valid,purchase,production};if(typeof module==='object')module.exports=api;else root.FactoryOutingModel=api;
})(globalThis);
