import { ask } from "./dlg.js";
// 해외 판매·해외 매장, 광고, 브랜드 평판 리포트, 장기 재고 정리. 상태는 이 기기(localStorage)에만 저장한다.
import {db} from "./firebase.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {cash,notify} from "./ops.js";
const KB="object_biz_v1",D=864e5,MONTH=30*D,money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
let B;const sync=()=>{try{B={os:false,mk:{},ad:null,adHist:[],repAt:0,repScore:null,repHist:[],clr:[],clrAt:0,log:[],lastDay:Date.now(),...JSON.parse(localStorage.getItem(KB)||"{}")}}catch{B={os:false,mk:{},ad:null,adHist:[],repAt:0,repScore:null,repHist:[],clr:[],clrAt:0,log:[],lastDay:Date.now()}}};sync();
const save=()=>{try{localStorage.setItem(KB,JSON.stringify(B))}catch{}},say=t=>{B.log=[{at:Date.now(),t},...B.log].slice(0,30)};
const revenueOf=ctx=>(ctx.orders||[]).reduce((s,o)=>s+(/취소|환불|실패/.test(String(o.status||"")+String(o.paymentStatus||""))?0:Number(o.total||0)),0);
const staff=()=>{try{return JSON.parse(localStorage.getItem("object_staff_v1")||"{}").staff||[]}catch{return[]}};
const MK={일본:{flag:"",setup:1.5e6},미국:{flag:"",setup:2e6},대만:{flag:"",setup:1e6}};
const OS_UNLOCK=2e7,STORE_UNLOCK=3e7,OS={deposit:2e7,interior:1.5e7,rent:5e6,util:1e6,restore:3e6};
async function sell(ctx,n,markup,label){const pool=(ctx.products||[]).filter(p=>Number(p.stock)>0&&p.type!=="kuji"&&p.type!=="gacha").sort(()=>Math.random()-.5).slice(0,Math.max(3,Math.ceil(n/6)));let rev=0,units=0,left=n;
 for(const p of pool){if(left<=0)break;const k=Math.min(Number(p.stock),Math.max(1,Math.ceil(left/2)),ri(2,9)),unit=Number(p.salePrice)>0&&Number(p.salePrice)<Number(p.price)?Number(p.salePrice):Number(p.price);
  try{await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Number(p.stock)-k,sold:Number(p.sold||0)+k});p.stock=Number(p.stock)-k;p.sold=Number(p.sold||0)+k;rev+=Math.round(unit*markup)*k;units+=k;left-=k}catch{}}
 if(rev>0)cash("sale",rev,label+" ("+units+"개)");return{rev,units}}
// ── 해외 ──
async function osDay(ctx){for(const [code,m] of Object.entries(B.mk)){
  m.heat=Math.max(.2,Math.min(2.5,m.heat*rnd(.9,1.12)+(1-m.heat)*.03));if(Math.random()<.05){const up=Math.random()<.5;m.heat*=up?1.6:.5;say((up?"":"")+code+" "+(up?"현지 SNS에서 화제! 주문 증가":"통관·배송 문제로 주문 감소"))}
  const r=await sell(ctx,Math.round(ri(5,20)*m.heat),1.15,"해외 판매 · "+code);if(r.rev){const c=Math.round(r.rev*.18);cash("expense",-c,"해외 배송·관세 · "+code);m.rev+=r.rev;m.cost+=c;m.totalRev+=r.rev}
  const s=m.store;if(s){if(!(staff().some(e=>e.role==="매니저"))){s.noMgr=(s.noMgr||0)+1;if(s.noMgr>=7)storeClose(code,"매니저 부재 7일",true)}else{s.noMgr=0;const mg=staff().find(e=>e.role==="매니저"),q=await sell(ctx,Math.round(ri(25,60)*m.heat*(.6+mg.skill/250)),1.15,"해외 매장 판매 · "+code);m.rev+=q.rev;m.totalRev+=q.rev;s.rev+=q.rev}}}}
function osMonth(){const now=Date.now();for(const [code,m] of Object.entries(B.mk)){while(now-m.monthStart>=MONTH){m.monthStart+=MONTH;let cost=m.cost;
  if(m.store){const u=Math.round(OS.util*rnd(.8,1.3));cash("expense",-OS.rent,"해외 매장 월세 · "+code);cash("expense",-u,"해외 매장 공과금 · "+code);cost+=OS.rent+u}
  const net=m.rev-cost;say(code+" 월 정산 · 매출 "+money(m.rev)+" − 비용 "+money(cost)+" = "+(net>=0?"+":"")+money(net));m.deficit=net<0?m.deficit+1:0;m.rev=0;m.cost=0;
  if(m.deficit>=3){withdraw(code,"3개월 연속 적자");break}}}}
function storeClose(code,why,forced){const m=B.mk[code];if(!m?.store)return;const back=forced?Math.round(OS.deposit*.5):OS.deposit;cash("expense",-OS.restore,"해외 매장 철거·원상복구 · "+code);cash("sale",back,"해외 매장 보증금 반환 · "+code);m.store=null;m.sLast=Date.now();say("해외 매장 폐업 · "+code+" ("+why+")");if(forced)notify("해외 사업",code+" 매장이 폐업했어요 · "+why,"admin","biz")}
function withdraw(code,why){const m=B.mk[code];if(!m)return;if(m.store)storeClose(code,why,true);cash("expense",-500000,"해외 판매 철수 비용 · "+code);delete B.mk[code];say(""+code+" 온라인 판매 철수 ("+why+")");notify("해외 사업",code+" 판매에서 철수했어요 · "+why,"admin","biz")}
function osPropose(){for(const [code,m] of Object.entries(B.mk)){if(!m.store&&!m.sp&&m.totalRev>=STORE_UNLOCK&&m.heat>=1&&Date.now()-(m.sLast||0)>30*D&&Math.random()<.2){m.sp=true;say(code+" 현지 매장 제안 도착");notify("해외 사업",code+" 현지 매장 입점 제안이 도착했어요","admin","biz")}}}
// ── 광고 ──
const CH={SNS:{name:"SNS 인플루언서",p:[.5,.3,.15,.05]},검색:{name:"검색 광고",p:[.3,.6,.09,.01]},영상:{name:"영상 광고",p:[.55,.2,.15,.1]}},TIERS=[["flop",1.05,"반응이 거의 없어요"],["ok",1.35,"무난한 반응이에요"],["viral",2.6,"광고가 터졌어요!"],["mega",5,"대박! 광고가 폭발했어요!"]];
export function adStart(ch,budget){sync();budget=Math.round(Number(budget)||0);if(B.ad&&Date.now()<B.ad.endsAt)return"진행 중인 광고가 있어요.";if(budget<300000)return"광고비는 최소 30만원이에요.";if(!CH[ch])return"채널을 골라 주세요.";
 let r=Math.random(),i=0;for(;i<3&&(r-=CH[ch].p[i])>0;i++);const days=ri(5,10),scale=Math.min(2.5,Math.sqrt(budget/1e6)),mult=1+(TIERS[i][1]-1)*scale;
 cash("expense",-budget,"광고비 · "+CH[ch].name);B.ad={ch,budget,startedAt:Date.now(),endsAt:Date.now()+days*D,tier:i,mult,revealed:false};say("광고 시작 · "+CH[ch].name+" "+money(budget));save();return""}
export const adMult=()=>{try{const a=JSON.parse(localStorage.getItem(KB)||"{}").ad,n=Date.now();return a&&n<a.endsAt&&n>=a.startedAt+D?a.mult:1}catch{return 1}};
function adTick(){const a=B.ad;if(!a)return;const n=Date.now();
 if(!a.revealed&&n>=a.startedAt+D){a.revealed=true;say("광고 반응 · "+TIERS[a.tier][2]);notify("광고 성과",CH[a.ch].name+" · "+TIERS[a.tier][2],"admin","biz");if(a.tier===3){const k="shoppingmall_reputation";localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)+5))}}
 if(n>=a.endsAt){B.adHist=[{...a},...B.adHist].slice(0,8);B.ad=null;say("광고 종료 · 결과 "+TIERS[a.tier][2])}}
// ── 평판 ──
function repReport(ctx,force){const n=Date.now();if(!force&&n-B.repAt<7*D)return;const rs=(ctx.reviews||[]).filter(r=>r.type==="review"&&Number(r.rating)>0),avg=rs.length?rs.reduce((s,r)=>s+Number(r.rating),0)/rs.length:4,
  open=(ctx.reviews||[]).filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").length,os=ctx.orders||[],bad=os.filter(o=>/취소|환불/.test(String(o.status||"")+String(o.paymentStatus||""))).length,cr=os.length?bad/os.length:0,sim=Number(localStorage.getItem("shoppingmall_reputation")||0);
 const score=Math.round(Math.max(0,Math.min(100,50+(avg-3)*12+sim*2-open*1.5-cr*60)));const prev=B.repScore;
 B.repHist=[{at:n,score,avg:+avg.toFixed(2),open,cr:Math.round(cr*100),sim},...B.repHist].slice(0,8);B.repScore=score;B.repAt=n;
 notify("브랜드 평판 리포트",score+"점"+(prev!=null?(score>=prev?" (▲":" (▼")+Math.abs(score-prev)+")":"")+" · 평점 "+avg.toFixed(1)+" · 미답변 "+open+"건","admin","biz");}
// ── 장기 재고 ──
const slow=ctx=>(ctx.products||[]).filter(p=>p.type!=="kuji"&&p.type!=="gacha"&&Number(p.stock)>=10&&(Number(p.sold||0)/(Number(p.sold||0)+Number(p.stock))<.25||Number(p.stock)>=30));
async function clrTick(ctx){const n=Date.now();for(const c of [...B.clr]){if(n<c.endAt)continue;const p=(ctx.products||[]).find(x=>String(x.id)===c.pid);B.clr=B.clr.filter(x=>x!==c);if(!p)continue;
  const f=c.d===30?rnd(.15,.45):c.d===50?rnd(.4,.8):rnd(.7,1),k=Math.min(Number(p.stock),Math.round(Number(p.stock)*f)),unit=Math.round(c.price*(100-c.d)/100);
  try{await updateDoc(doc(db,"shoppingmall_products",c.pid),{stock:Number(p.stock)-k,sold:Number(p.sold||0)+k,salePrice:c.prevSale||0});p.stock=Number(p.stock)-k;p.salePrice=c.prevSale||0}catch{}
  if(k>0)cash("sale",unit*k,"재고 정리 할인 판매 · "+c.name+" "+k+"개 ("+c.d+"%↓)");
  say("재고 정리 종료 · "+c.name+" "+k+"개 판매"+(p.stock>0?", "+p.stock+"개 남음":" · 전량 소진"));if(p.stock>0)notify("재고 정리",c.name+" "+p.stock+"개가 남았어요. 폐기할지 정해 주세요","admin","biz")}
 if(n-B.clrAt>7*D){B.clrAt=n;const s=slow(ctx);if(s.length)notify("장기 재고 알림",s.length+"종의 재고가 오래 안 팔려요. 할인 정리나 폐기를 결정하세요","admin","biz")}}
export async function bizStep(ctx){sync();const now=Date.now(),rev=revenueOf(ctx);
 try{if(!B.os&&rev>=OS_UNLOCK){B.os=true;say("해외 판매 가능 (매출 규모 달성)");notify("해외 사업","해외 판매를 시작할 수 있어요","admin","biz")}
  const days=Math.min(3,Math.floor((now-B.lastDay)/D));if(days>=1){B.lastDay+=days*D;for(let i=0;i<days;i++)await osDay(ctx)}
  osMonth();osPropose();adTick();repReport(ctx,false);await clrTick(ctx)}finally{save()}}
// ── 화면 ──
const ago=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric"}),btn=(a,t,x="")=>'<button class="small-btn" '+a+x+'>'+t+'</button>';
export function bizPanel(ctx){sync();const crew=staff(),hasMgr=crew.some(e=>e.role==="매니저"),n=Date.now();
 const os=!B.os?'<p class="form-note">해외 판매는 누적 매출 2,000만원이 되면 시작할 수 있어요.</p>':Object.keys(MK).map(c=>{const m=B.mk[c];return'<div style="padding:8px 0;border-top:1px solid #eee"><b>'+MK[c].flag+' '+c+'</b> '+(m?'<small>인기도 ×'+m.heat.toFixed(2)+' · 이번 달 매출 '+money(m.rev)+' · 비용 '+money(m.cost)+' · 적자 '+m.deficit+'/3 · 누적 '+money(m.totalRev)+'</small>' +(m.store?'<br>현지 매장 운영 중 (누적 '+money(m.store.rev)+')'+(m.store.noMgr?' <b style="color:#d33">매니저 부재 '+m.store.noMgr+'/7일</b>':'')+'<br>'+btn('data-biz-sclose="'+c+'"','매장 철수'):m.sp?'<br>현지 매장 제안! 보증금 '+money(OS.deposit)+' + 인테리어 '+money(OS.interior)+' · 월세 '+money(OS.rent)+' + 공과금 약 '+money(OS.util)+'<br><small>'+(hasMgr?'매니저 있음':'매니저 필요')+'</small><br>'+btn('data-biz-sopen="'+c+'"','입점',hasMgr?'':' disabled')+' '+btn('data-biz-sno="'+c+'"','거절'):'')
   +'<br>'+btn('data-biz-out="'+c+'"','판매 철수'):'<br>'+btn('data-biz-start="'+c+'"','판매 시작 ('+money(MK[c].setup)+')'))+'</div>'}).join("");
 const a=B.ad,ad=(a?'<p><b>'+CH[a.ch].name+'</b> 진행 중 (~'+ago(a.endsAt)+') · 광고비 '+money(a.budget)+'<br>'+(a.revealed?TIERS[a.tier][2]+' · 수요 ×'+a.mult.toFixed(2):'반응을 살피는 중이에요…')+'</p>' :'<p class="form-note">광고비는 바로 전액 나가요. 터지면 수요가 몇 배가 되지만, 아무 반응이 없으면 돈만 날려요. 많이 쓸수록 효과 폭이 커져요.</p><div style="display:flex;gap:6px;flex-wrap:wrap"><select id="bzCh">'+Object.entries(CH).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join("")+'</select><input id="bzBudget" type="number" step="100000" value="1000000" style="width:130px"> '+btn('data-biz-ad','광고 집행')+'</div>')
  +(B.adHist.length?B.adHist.map(h=>'<p style="margin:3px 0;font-size:13px">'+ago(h.startedAt)+' '+CH[h.ch].name+' '+money(h.budget)+' → '+TIERS[h.tier][2]+'</p>').join(""):'');
 const r0=B.repHist[0],rep=(r0?'<p style="font-size:22px;margin:4px 0"><b>'+r0.score+'점</b> <small>('+ago(r0.at)+' 기준)</small></p><p class="form-note">평균 평점 '+r0.avg+' · 미답변 문의 '+r0.open+'건 · 취소·환불률 '+r0.cr+'% · 가상 고객 평판 '+r0.sim+'</p>':'<p class="form-note">아직 리포트가 없어요.</p>')+btn('data-biz-rep','지금 평판 확인')+(B.repHist.length>1?'<p class="form-note" style="margin-top:6px">'+B.repHist.slice(1,6).map(h=>h.score+'점').join(' · ')+' (이전)</p>':'');
 const cand=slow(ctx).slice(0,12),inClr=new Set(B.clr.map(c=>c.pid)),clr=(B.clr.length?B.clr.map(c=>'<p style="margin:3px 0;font-size:13px">'+esc(c.name)+' '+c.d+'% 할인 중 (~'+ago(c.endAt)+')</p>').join(""):'')
  +(cand.length?cand.map(p=>'<div style="padding:12px 0;border-top:1px solid #eee;display:flex;gap:10px;align-items:flex-start">'+(p.image?'<img src="'+esc(p.image)+'" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none">':'')+'<div style="flex:1;min-width:0"><b style="font-size:15px">'+esc(p.name)+'</b><p style="margin:4px 0 10px;font-size:13px;color:#777">재고 '+p.stock+'개 · 손실 위험 '+money((Number(p.cost)||0)*Number(p.stock))+'</p><div style="display:flex;gap:6px;flex-wrap:wrap">'+(inClr.has(String(p.id))?'정리 중':btn('data-biz-clr="'+p.id+'|30"','30% 할인')+btn('data-biz-clr="'+p.id+'|50"','50% 할인')+btn('data-biz-clr="'+p.id+'|70"','70% 할인')+btn('data-biz-dis="'+p.id+'"','폐기'))+'</div></div></div>').join(""):'<p class="form-note">지금 정리할 장기 재고는 없어요.</p>');
 return '<div class="panel"><h3>해외 판매</h3><p class="form-note">해외는 배송·관세로 매출의 약 18%가 나가요. 3개월 연속 적자면 온라인 판매에서도 철수해요. 잘 되면 현지 매장 제안이 와요.</p>'+os+'</div><div class="panel"><h3>광고</h3>'+ad+'</div><div class="panel"><h3>브랜드 평판</h3>'+rep+'</div><div class="panel"><h3>장기 재고 정리</h3><p class="form-note">할인으로 팔아도 다 안 팔릴 수 있어요. 남으면 폐기(원가만큼 손실)해야 해요. 할인율이 높을수록 많이 팔리지만 마진이 줄어요.</p>'+clr+'</div>' +'<div class="panel"><h3>소식</h3>'+(B.log.length?B.log.map(l=>'<p style="margin:4px 0;font-size:13px"><small style="color:#888">'+ago(l.at)+'</small> '+esc(l.t)+'</p>').join(""):'<p class="form-note">아직 소식이 없어요.</p>')+'</div>'}
export function bizBind(el,rerender,ctx){el.onclick=async e=>{const b=e.target.closest("[data-biz-start],[data-biz-out],[data-biz-sopen],[data-biz-sno],[data-biz-sclose],[data-biz-ad],[data-biz-rep],[data-biz-clr],[data-biz-dis]");if(!b)return;sync();const d=b.dataset;
 if(d.bizStart){const c=d.bizStart;if(!await ask(c+" 판매를 시작할까요? 등록·통관 준비비 "+money(MK[c].setup)+"이 나가요."))return;cash("expense",-MK[c].setup,"해외 판매 준비 · "+c);B.mk[c]={heat:rnd(.7,1.3),monthStart:Date.now(),rev:0,cost:0,deficit:0,totalRev:0,store:null};say(c+" 판매 시작")}
 else if(d.bizOut){if(!await ask("철수하면 철수 비용 50만원이 나가요. 진행할까요?"))return;withdraw(d.bizOut,"직접 철수")}
 else if(d.bizSopen){const c=d.bizSopen;if(!await ask("보증금+인테리어 "+money(OS.deposit+OS.interior)+"이 바로 나가고 매달 월세·공과금이 들어요. 입점할까요?"))return;cash("expense",-(OS.deposit+OS.interior),"해외 매장 보증금·인테리어 · "+c);B.mk[c].store={rev:0,noMgr:0};B.mk[c].sp=false;say(c+" 현지 매장 오픈")}
 else if(d.bizSno){B.mk[d.bizSno].sp=false;B.mk[d.bizSno].sLast=Date.now()}
 else if(d.bizSclose){if(!await ask("원상복구비 "+money(OS.restore)+"이 나가고 보증금은 돌려받아요."))return;storeClose(d.bizSclose,"직접 철수",false)}
 else if("bizAd" in d){const r=adStart(document.querySelector("#bzCh").value,document.querySelector("#bzBudget").value);if(r)return alert(r);sync()}
 else if("bizRep" in d)repReport(ctx,true);
 else if(d.bizClr){const [pid,pc]=d.bizClr.split("|"),p=(ctx.products||[]).find(x=>String(x.id)===pid);if(!p)return;const price=Number(p.price),sale=Math.round(price*(100-Number(pc))/100);
  try{await updateDoc(doc(db,"shoppingmall_products",pid),{salePrice:sale});}catch(x){return alert("실패: "+(x.code||x.message))}B.clr.push({pid,name:p.name,d:Number(pc),price,prevSale:Number(p.salePrice)||0,endAt:Date.now()+7*D});p.salePrice=sale;say("재고 정리 시작 · "+p.name+" "+pc+"% 할인 (7일)")}
 else if(d.bizDis){const p=(ctx.products||[]).find(x=>String(x.id)===d.bizDis);if(!p)return;const loss=(Number(p.cost)||0)*Number(p.stock);if(!await ask(p.name+" "+p.stock+"개를 폐기할까요? 원가 "+money(loss)+"이 손실로 잡혀요."))return;
  try{const vs=Object.fromEntries(Object.keys(p.variantStock||{}).map(k=>[k,0]));await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:0,variantStock:vs});}catch(x){return alert("실패: "+(x.code||x.message))}cash("loss",-loss,"장기 재고 폐기 · "+p.name+" "+p.stock+"개");say("재고 폐기 · "+p.name+" "+p.stock+"개 (손실 "+money(loss)+")");p.stock=0}
 save();rerender()}}
