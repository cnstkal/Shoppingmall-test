const {chromium}=require('playwright');const fs=require('./fs-stub.js');const fsn=require('fs');
(async()=>{const b=await chromium.launch();const pages=fsn.readdirSync((process.env.REPO||'.')).filter(f=>f.endsWith('.html'));
for(const pg of pages){const ctx=await b.newContext({viewport:{width:430,height:900}});
await ctx.addInitScript(()=>{localStorage.setItem('object_local_session',JSON.stringify({uid:'u1',email:'a@b.c',displayName:'t'}));
 const D=window.__DB=window.__DB||{};D.shoppingmall_products={};for(let i=1;i<=8;i++)D.shoppingmall_products['p'+i]={name:'테스트상품'+i,price:8000+i*1000,cost:3000,stock:50,sold:i,category:'키링',genre:['로맨스','액션','일상'][i%3],desc:'설명',image:'',createdAt:Date.now()-i};
 D.shoppingmall_orders={o1:{userId:'u1',items:[{id:'p1',name:'테스트상품1',price:9000,qty:1,cost:3000}],total:9000,status:'배송 완료',createdAt:Date.now()-1e5,customer:{name:'t'}}};
 D.shoppingmall_reviews={r1:{type:'inquiry',name:'고객',text:'문의',status:'미답변',createdAt:Date.now()},r2:{type:'offer',title:'제안',name:'업체',text:'제안',createdAt:Date.now()}};});
await ctx.route('**/firebase-*.js',r=>r.fulfill({contentType:'text/javascript',body:fs}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));p.on('console',m=>{if(m.type()==='error'&&!/gstatic|jsdelivr|403|Failed to load|cloudinary|open-meteo/.test(m.text()))errs.push('C:'+m.text().slice(0,140))});
await p.goto('http://localhost:8778/'+pg+(pg==='product.html'?'?id=p1':''));await p.waitForTimeout(1800);console.log(pg,errs.length?errs.slice(0,3):'ok');await ctx.close()}
await b.close()})();
