const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('factory-outing.js','utf8');
test('dairy spending and income use the same wallet as apple without merging inventory',()=>{
 const context={state:{coins:4000,apples:100}},data={coins:0,stock:25};vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('function attach('),source.indexOf('window.FactoryOutingWallet=')),context);
 context.attach(data);data.coins-=50;assert.equal(context.state.coins,3950);context.state.coins+=100;assert.equal(data.coins,4050);context.attach(data);data.coins+=20;assert.equal(context.state.coins,4070);assert.equal(data.stock,25);assert.equal(context.state.apples,100);
});
test('inactive stock settles once and never consumes the other factory inventory',()=>{
 const M=require('../outing-model.js'),data={stock:10,total:0,sold:0,owned:[5,0,0,0,0],deliveries:{milk:0},earned:0};
 const context={M,Date,foreground:true,document:{hidden:false},clocks:{apple:0,milk:1000},rates:{milk:{rate:1,autoSell:false}},previewFarm:'apple',book:{owned:['apple','milk']},state:{coins:100,apples:50},MilkTutorial:{getProgress:()=>data},milkBuild:{phase:'complete',previewLevel:1},snapshotRate:()=>{}};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function settle('),source.indexOf('function persist(')),context);
 context.settle('milk',61000);assert.equal(data.stock,70);context.settle('milk',61000);assert.equal(data.stock,70);assert.equal(context.state.apples,50);assert.equal(context.state.coins,100);
});
test('boot adopts an existing session save before creating the private factory book',()=>{
 const values=new Map([['apple-works-demo-v1',JSON.stringify({version:1,state:{coins:2400,apples:350}})]]),ctx={FactoryOutingModel:require('../outing-model.js'),localStorage:{getItem:()=>null},sessionStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},window:{}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('outing-boot.js','utf8'),ctx);assert.equal(JSON.parse(values.get('sea-game-language-progress')).state.coins,2400);
});
