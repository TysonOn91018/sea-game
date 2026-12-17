const test=require('node:test'),assert=require('node:assert/strict'),M=require('../outing-model.js');
const book={version:1,owned:['apple'],active:'apple',coins:1500};
test('second factory costs 1000 and cannot duplicate or unlock unavailable types',()=>{
 assert.deepEqual(M.purchase(book,'milk',1500).book.owned,['apple','milk']);assert.equal(M.purchase(book,'milk',1500).book.coins,500);assert.equal(book.coins,1500);
 assert.equal(M.purchase(book,'milk',999).error,'funds');assert.equal(M.purchase(book,'apple',5000).error,'owned');assert.equal(M.purchase(book,'tea',5000).error,'locked');
 assert.equal(M.purchase(M.purchase(book,'milk',1500).book,'milk',5000).error,'owned');
});
test('ownership rejects invalid, duplicate or negative wallet saves',()=>{
 assert.ok(M.valid(book));for(const value of [{...book,coins:-1},{...book,active:'milk'},{...book,owned:['apple','apple']},{...book,owned:['tea']},null])assert.equal(M.valid(value),false);
});
test('inactive factory only produces at its unlocked permanent production rate',()=>{
 assert.equal(M.production(100,300,0).stock,100);const result=M.production(100,300,2);assert.equal(result.stock,700);assert.equal(result.coins,0);assert.equal(M.production(100,-60,2).stock,100);
});
test('auto-selling requires its separate ability and keeps products after the last sale tick',()=>{
 const result=M.production(0,130,1,{autoSell:true,firstSize:30,crateSize:50,interval:120,price:50});assert.equal(result.sold,80);assert.equal(result.coins,100);assert.equal(result.stock,50);assert.equal(result.clock,10);
 assert.equal(M.production(0,130,1).coins,0);
 const first=M.production(0,100,1,{autoSell:true,crateSize:50,interval:120,price:50}),next=M.production(first.stock,30,1,{autoSell:true,crateSize:50,interval:120,price:50,clock:first.clock});assert.equal(next.stock,30);assert.equal(next.coins,100);
});
