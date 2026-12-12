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
 const card=(l,v,c)=>'<div class="stat-card"><span>'+l+'</span><strong'+(c?' style="color:'+c+'"':'')+'>'+v+'</strong></div>';
 $("#adminContent").innerHTML=(err?'<div class="panel" style="color:#d33">'+esc(err)+'</div>':"")+'<div class="stat-grid">'+card("오늘 매출",money(rev))+card("오늘 순이익",money(net),net<0?"#d33":"")+card("오늘 주문",today.length+"건")+card("방문자 수",vis+"명")+card("구매 전환율 (7일)",pct(Math.min(wbuyers,wvis),wvis))+card("장바구니 이탈률 (7일)",wcart?Math.round((1-cartBuy/wcart)*100)+"%":"-")+'</div>'
 +'<p class="pm-hint" style="margin:0 0 12px">방문 '+wvis+'명 · 구매 '+wbuyers+'명 · 장바구니 담은 사람 '+wcart+'명 (최근 7일, 가상 고객 활동 기준)</p>'
 +'<div class="panel"><h3>상품별 매출 순위</h3>'+(top.length?'<div class="rk">'+top.map(([n,v],i)=>'<div class="rk-r"><b class="rk-n'+(i<3?' top':'')+'">'+(i+1)+'</b><span class="rk-t"><em>'+esc(n)+'</em><i style="width:'+Math.max(4,Math.round(v/top[0][1]*100))+'%"></i></span><strong>'+money(v)+'</strong></div>').join("")+'</div>':'<p class="empty-state">아직 판매가 없어요.</p>')+'</div>'
 +'<div class="panel"><h3>월별 매출</h3><div style="display:flex;align-items:flex-end;gap:8px;height:140px;margin-top:10px">'+months.map(([m,v])=>'<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;font-size:12px;color:#777"><small>'+(v?Math.round(v/1e4).toLocaleString("ko-KR")+"만":"")+'</small><i style="display:block;height:'+Math.max(2,Math.round(v/mm*80))+'%;background:#2740c9;border-radius:4px 4px 0 0"></i>'+m+'월</div>').join("")+'</div></div>'}
watch("shoppingmall_orders",r=>{orders=r;draw()},e=>{err="주문 불러오기 오류: "+(e.code||e.message);draw()});
watch("shoppingmall_ai_activity",r=>{acts=r;draw()},e=>{err="활동 불러오기 오류: "+(e.code||e.message);draw()});draw();
