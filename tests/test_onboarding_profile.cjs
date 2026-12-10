const assert=require('node:assert/strict');
const profile=require('../onboarding-profile.js');
const outfit={skin:null,suit:'astronaut-suit',helmet:'space-helmet',outerwear:'space-shirt',pants:'space-trousers',shoes:'orange-shoes',gloves:'space-gloves'};
for(const factory of Object.keys(profile.factories)){
 const input={version:1,name:'海ちゃん 🐟',factory,outfit,sizes:[.8,1,1.2,.94,1.03]};
 const token=profile.encode(input);assert.deepEqual(profile.decode(token),profile.validate(input));assert(token.length<2500);assert(!token.includes('#'));assert.equal(profile.decode(token).outfit.skin,null);
}
const good={version:1,name:'小海',factory:'milk',outfit,sizes:[1,1,1,1,1]};
for(const change of [{name:''},{name:'x'.repeat(25)},{factory:'__proto__'},{sizes:[1]},{sizes:[1,1,1,1,5]},{outfit:{helmet:'<script>'}},{version:2}])assert.throws(()=>profile.validate({...good,...change}));
for(const token of ['', 'a'.repeat(2501),'not!base64',Buffer.from('{bad json').toString('base64url')])assert.throws(()=>profile.decode(token));
const memory=new Map();global.localStorage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)||null};
assert.equal(profile.load(),null);profile.save(good);assert.equal(profile.load().factory,'milk');assert.equal(memory.get('sea-game-world-name'),'小海');
console.log('PASS: all 10 factories, Unicode QR round trips, null skin, validation, persistent name/profile.');
assert.deepEqual(profile.bodyControls([1,1,1,1,1]),[100,100,100,100,100]);
assert.deepEqual(profile.bodyControls([.8,.8,.8,.8,.8]),[55,60,55,55,70]);
assert.deepEqual(profile.bodyControls([1.2,1.2,1.2,1.2,1.2]),[220,150,200,165,140]);
assert.deepEqual(profile.bodyControls([0,5,NaN,1,1]),[55,150,100,100,100]);
