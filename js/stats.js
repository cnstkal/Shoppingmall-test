// 통계분석: 오늘 매출·순이익·방문·전환율·이탈률·상품 순위·월별 매출. 방문/장바구니는 AI 고객 활동 기록 기준.
import {watch} from "./live.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DAY=864e5,ok=o=>o.status!=="결제 실패"&&o.paymentStatus!=="가상 결제 실패"&&!/취소|환불/.test(String(o.status||"")+String(o.paymentStatus||"")),ts=o=>Number(o.createdAt)||Date.parse(o.createdAt)||0;
const margin=o=>{const rev=Math.max(0,Number(o.subtotal||0)-Number(o.discount||0));let c=0;for(const it of o.items||[])if(it.kind!=="gachaPrize")c+=Number(it.cost||0)*Number(it.qty||1);return Math.round(rev-c-Math.max(0,Number(o.total||0))*.034-3100)};
let orders=[],acts=[],err="";
const pct=(a,b)=>b>0?Math.round(a/b*100)+"%":"-";
function draw(){const sod=new Date().setHours(0,0,0,0),eod=sod+DAY,wk=Date.now()-7*DAY,od=orders.filter(ok),today=od.filter(o=>ts(o)>=sod&&ts(o)<eod);
 const rev=today.reduce((s,o)=>s+Number(o.total||0),0),net=today.reduce((s,o)=>s+margin(o),0);
 const ta=acts.filter(a=>Number(a.createdAt)>=sod),wa=acts.filter(a=>Number(a.createdAt)>=wk),uniq=(l,f)=>new Set(l.filter(f).map(a=>a.customerId)).size;
 const vis=uniq(ta,a=>a.action==="visit"||a.action==="view_product"),wvis=uniq(wa,a=>true),wbuyers=new Set(od.filter(o=>ts(o)>=wk).map(o=>o.userId||o.customerId||o.id)).size,wcart=uniq(wa,a=>a.action==="add_to_cart"),
  cartBuy=[...new Set(wa.filter(a=>a.action==="add_to_cart").map(a=>a.customerId))].filter(id=>od.some(o=>ts(o)>=wk&&(o.userId===id||o.customerId===id))).length;
 const rank={};for(const o of od)for(const it of o.items||[]){const n=it.name||it.title||"상품";rank[n]=(rank[n]||0)+Number(it.price||0)*Number(it.qty||1)}
 const top=Object.entries(rank).sort((a,b)=>b[1]-a[1]).slice(0,5),tmax=top[0]?.[1]||1;
 const months=[];for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const a=new Date(d.getFullYear(),d.getMonth(),1).getTime(),b=new Date(d.getFullYear(),d.getMonth()+1,1).getTime();months.push([d.getMonth()+1,od.filter(o=>ts(o)>=a&&ts(o)<b).reduce((s,o)=>s+Number(o.total||0),0)])}const mm=Math.max(1,...months.map(m=>m[1]));
 $("#jbBody").innerHTML=(err?'<p class="jb-empty" style="color:#d33">'+esc(err)+'</p>':"")+'<section class="jb-card"><h3>오늘</h3><div class="pp-grid"><div><small>오늘 매출</small><b>'+money(rev)+'</b></div><div><small>오늘 순이익</small><b style="color:'+(net<0?"#d33":"#3a2273")+'">'+money(net)+'</b></div><div><small>오늘 주문</small><b>'+today.length+'건</b></div><div><small>방문자 수</small><b>'+vis+'명</b></div></div></section>'
 +'<section class="jb-card"><h3>최근 7일 지표</h3><div class="pp-grid"><div><small>구매 전환율</small><b>'+pct(Math.min(wbuyers,wvis),wvis)+'</b></div><div><small>장바구니 이탈률</small><b>'+(wcart?Math.round((1-cartBuy/wcart)*100)+"%":"-")+'</b></div></div><small style="color:#888">방문 '+wvis+'명 · 구매 '+wbuyers+'명 · 담은 사람 '+wcart+'명</small></section>'
 +'<section class="jb-card"><h3>상품별 매출 순위</h3>'+(top.map(([n,v],i)=>'<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>'+(i+1)+'. '+esc(n)+'</span><b>'+money(v)+'</b></div><div class="pp-bar"><i style="width:'+Math.round(v/tmax*100)+'%"></i></div></div>').join("")||'<p class="jb-empty">아직 판매가 없어요</p>')+'</section>'
 +'<section class="jb-card"><h3>월별 매출</h3><div class="pp-chart">'+months.map(([m,v])=>'<div><i style="height:'+Math.round(v/mm*90)+'%"></i>'+m+'월</div>').join("")+'</div><small style="color:#888">이번 달 '+money(months[5][1])+'</small></section>'}
watch("shoppingmall_orders",r=>{orders=r;draw()},e=>{err="주문 불러오기 오류: "+(e.code||e.message);draw()});
watch("shoppingmall_ai_activity",r=>{acts=r;draw()},e=>{err="활동 불러오기 오류: "+(e.code||e.message);draw()});draw();
