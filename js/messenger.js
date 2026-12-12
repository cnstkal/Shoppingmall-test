// 메신저 앱: 매입 발주 협상은 여기서 한다. (예전 관리자 화면의 협상 창을 대신함)
import {db} from "./firebase.js";
import {watch} from "./live.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {negoOf,sceneOf,NEGO_TRIES,negoStep} from "./nego.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const COL="shoppingmall_procurement",COLORS=["#2740c9","#c93434","#1d8a5b","#8a4fd6","#d9822b","#0e8aa8"];
let rows=[],ids=null,cur=new URLSearchParams(location.search).get("room")||"",busy=false,typing=false,tmpLog=null;
const toast=m=>{const t=$("#mgToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)};
const color=s=>COLORS[[...String(s)].reduce((h,c)=>h+c.charCodeAt(0),0)%COLORS.length];
const room=()=>rows.find(r=>r.id===cur);
const toAdmin=()=>window.parent!==window?parent.postMessage({openApp:"admin",hash:"procurement"},"*"):(location.href="admin.html#procurement");
const bubbles=log=>log.map(m=>m.who==="sys"?'<p class="mg-sys">'+esc(m.text)+'</p>':'<div class="mg-b '+(m.who==="me"?"me":"")+'"><span>'+esc(m.text)+'</span></div>').join("");
function renderList(){
 const list=rows.slice().sort((a,b)=>negoOf(b).log.length-negoOf(a).log.length);
 $("#mgRooms").innerHTML=list.length?list.map(r=>{const n=negoOf(r),last=n.log.filter(m=>m.who!=="sys").at(-1),name=r.supplier||"공급처";return '<button type="button" class="mg-row" data-room="'+esc(r.id)+'"><i class="mg-av" style="background:'+color(name)+'">'+esc(name[0])+'</i><div class="mg-meta"><b>'+esc(name)+' · '+esc(r.productName)+'</b><span>'+esc(last?last.text:sceneOf(r)[2])+'</span></div>'+(n.deal?'<em class="mg-tag">협상 성사</em>':"")+'</button>'}).join(""):'<p class="mg-empty">대화할 공급처가 없어요.</p>';
}
function renderRoom(){
 const r=room(),el=$("#mgRoom");if(!r){cur="";return show()}
 const n=negoOf(r),cost=Number(r.currentCost||0),deal=n.deal,log=tmpLog||(n.log.length?n.log:[{who:"seller",text:sceneOf(r)[2]}]);
 const chips=n.pending?[["좋아요","좋아요 · 수락"],["싫어요","싫어요 · 거절"]]:[["5%","5% 인하"],["10%","10% 인하"],["15%","15% 인하"],[Math.round(cost)+"원","현재가로"],["재고 더 주세요","덤 요청"],["독점 거래 원해요","독점"]];
 el.innerHTML='<header class="mg-h"><button type="button" class="mg-back" data-back aria-label="뒤로">←</button><div class="mg-t"><b>'+esc(r.supplier||"공급처")+'</b><small>'+esc(r.productName)+' · 현재가 '+money(cost)+'</small></div></header>'
  +'<div class="mg-info"><span>호감도 '+n.rel+' · 거래 '+n.deals+'회</span><span class="mg-bar"><i style="width:'+n.rel+'%"></i></span><span>기회 '+"●".repeat(n.left)+"○".repeat(Math.max(0,NEGO_TRIES-n.left))+'</span></div>'
  +'<div class="mg-log" id="mgLog">'+bubbles(log)+(typing?'<div class="mg-b"><span class="mg-dots"><span></span><span></span><span></span></span></span></div>':"")+(n.pending&&!typing?'<p class="mg-sys">제안 대기 중 · 답변을 선택해 주세요</p>':"")+'</div>'
  +(deal?'<div class="mg-deal"><span>합의가 <b>'+money(deal.price)+'</b>'+(deal.bonus?' · 덤 '+deal.bonus+'개':"")+(deal.min>1?' · '+deal.min+'개 이상':"")+'</span><button type="button" data-order>관리자 앱에서 주문</button></div>':"")
  +(n.cool&&!n.pending?'<p class="mg-rest">협상 재개 '+new Date(n.resetAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+'</p>':'<div class="mg-chips">'+chips.map(c=>'<button type="button" data-send="'+esc(c[0])+'">'+esc(c[1])+'</button>').join("")+'</div>')
  +'<form class="mg-form" id="mgForm"><input id="mgIn" autocomplete="off" placeholder="메시지 입력 (예: 7000원, 10%)"><button>전송</button></form>';
 const lg=$("#mgLog");lg.scrollTop=lg.scrollHeight;
}
function show(){const inRoom=!!room();$("#mgList").hidden=inRoom;$("#mgRoom").hidden=!inRoom;inRoom?renderRoom():renderList()}
async function send(text){
 const r=room();if(!r||busy)return;const res=negoStep(r,text);if(res.err)return toast(res.err);if(!res.nego)return;
 busy=true;const before=negoOf(r).log.length;tmpLog=res.nego.log.slice(0,before+1);typing=true;renderRoom();
 const save=updateDoc(doc(db,COL,r.id),{nego:res.nego}).then(()=>Object.assign(r,{nego:res.nego}));
 try{await Promise.all([save,new Promise(ok=>setTimeout(ok,700))])}catch(e){toast("저장 실패: "+(e.code||e.message))}
 busy=false;typing=false;tmpLog=null;renderRoom();
}
document.addEventListener("click",e=>{
 const g=e.target.closest("[data-room]");if(g){cur=g.dataset.room;history.replaceState(null,"","?room="+encodeURIComponent(cur));return show()}
 if(e.target.closest("[data-back]")){cur="";history.replaceState(null,"","messenger.html");return show()}
 const s=e.target.closest("[data-send]");if(s)return send(s.dataset.send);
 if(e.target.closest("[data-order]"))toAdmin();
});
document.addEventListener("submit",e=>{if(e.target.id!=="mgForm")return;e.preventDefault();const i=$("#mgIn"),t=i.value.trim();if(t){i.value="";send(t)}});
const apply=()=>{if(ids&&rows.length&&!busy)show()};
let allRows=[];
watch(COL,rs=>{allRows=rs;rows=ids?allRows.filter(x=>ids.has(String(x.productId))):[];apply()},e=>{console.error(e);$("#mgRooms").innerHTML='<p class="mg-empty">불러오지 못했어요. ['+esc(e.code||e.message)+']</p>'});
watch("shoppingmall_products",ps=>{ids=new Set(ps.map(p=>String(p.id)));rows=allRows.filter(x=>ids.has(String(x.productId)));if(!rows.length)$("#mgRooms").innerHTML='<p class="mg-empty">대화할 공급처가 없어요.</p>';apply()},e=>console.error(e));
