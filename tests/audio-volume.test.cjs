const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('game.js','utf8');
function setup(saved={}){
 const storage=new Map(Object.entries(saved)),elements=new Map(),sounds=[];
 const $=id=>{if(!elements.has(id))elements.set(id,{value:'',textContent:'',parentElement:{style:{values:{},setProperty(k,v){this.values[k]=v}}},handlers:{},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},addEventListener(k,fn){this.handlers[k]=fn}});return elements.get(id)};
 const scope={$,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},Audio:class{constructor(src){this.src=src;this.paused=true;sounds.push(this)}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}},window:{addEventListener(){}},document:{hidden:false,addEventListener(){}},GameI18n:{language:'ja'}};
 vm.createContext(scope);
 vm.runInContext(source.slice(source.indexOf('// Audio preferences'),source.indexOf('let productionTap='))+source.slice(source.indexOf('function saveAudioVolume'),source.indexOf('function chooseSettingsLanguage')),scope);
 return {scope,storage,sounds,$,input:(id,value)=>$(id).handlers.input({target:{value}})};
}
test('audio volumes migrate old mute preferences and clamp invalid values',()=>{
 const app=setup({'sea-game-sfx':'off','sea-game-music-volume':'2'});
 assert.equal(app.sounds[0].volume,1);assert.ok(app.sounds.slice(1).every(a=>a.volume===0));
 const defaults=setup({'sea-game-music-volume':'bad'});assert.equal(defaults.sounds[0].volume,.21);
});
test('sliders independently apply and persist real media volume including zero',()=>{
 const app=setup();app.input('sfxVolume','35');assert.ok(app.sounds.slice(1).every(a=>a.volume===.35));assert.equal(app.sounds[0].volume,.21);
 app.input('musicVolume','65');assert.equal(app.sounds[0].volume,.65);assert.equal(app.$('musicVolumeValue').textContent,'65%');assert.equal(app.storage.get('sea-game-music-volume'),'0.65');
 app.input('sfxVolume','0');assert.ok(app.sounds.slice(1).every(a=>a.volume===0));assert.equal(app.storage.get('sea-game-sfx'),'off');
 const reloaded=setup(Object.fromEntries(app.storage));assert.equal(reloaded.sounds[0].volume,.65);assert.ok(reloaded.sounds.slice(1).every(a=>a.volume===0));
});

test('volume knobs use supplied muted and active vectors independently',()=>{
 const app=setup();
 for(const kind of ['sfx','music']){
  app.input(kind+'Volume','0');
  assert.match(app.$(kind+'Volume').parentElement.style.values['--volume-knob'],new RegExp('settings-'+kind+'-knob-off\\.svg'));
  app.input(kind+'Volume','25');
  assert.match(app.$(kind+'Volume').parentElement.style.values['--volume-knob'],new RegExp('settings-'+kind+'-knob-on\\.svg'));
 }
});
