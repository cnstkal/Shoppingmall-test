const {chromium}=require('playwright');const fs=require('./fs-stub.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:430,height:900}});await ctx.route('**/firebase-*.js',r=>r.fulfill({contentType:'text/javascript',body:fs}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8778/cs.html');await p.waitForTimeout(800);
const r=await p.evaluate(async()=>{const m=await import('/js/cslib.js');const out={};
 for(const persona of ['jerk','chatty']){localStorage.removeItem('object_cs_v1');
  m.csSpawn({name:'테스트',topic:persona==='jerk'?'진상 고객':'배송 문의',persona});const log=[];
  for(let i=0;i<8;i++){const rm=m.csState().rooms[0];if(rm.status!=='open'){break}
   if(rm.wait){const ch=m.csChoices(rm.id);m.csReply(rm.id,ch[0]);}
   const raw=JSON.parse(localStorage.getItem('object_cs_v1'));raw.rooms[0].react=0;localStorage.setItem('object_cs_v1',JSON.stringify(raw));
   m.csTick();log.push(m.csState().rooms[0].msgs.slice(-1)[0].t.slice(0,40)+' |'+m.csState().rooms[0].status+'|'+m.csState().rooms[0].topic)}
  out[persona]=log}return out});
console.log(JSON.stringify(r,null,1));console.log(errs);await b.close()})();
