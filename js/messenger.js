// WeChat 스타일 메신저: 매입 발주 협상은 여기서 한다.
import {db} from "./firebase.js";
import {watch} from "./live.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {negoOf,sceneOf,NEGO_TRIES,negoStep} from "./nego.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
const COL="shoppingmall_procurement",COLORS=["#576b95","#e0715d","#3aa86a","#8a6fd1","#d99a2b","#2b9ab8"],CHO="ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ";
let rows=[],ids=null,allRows=[],cur=new URLSearchParams(location.search).get("room")||"",tab="chat",q="",busy=false,typing=false,tmpLog=null;
const toast=m=>{const t=$("#mgToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)};
const name=r=>r.supplier||"공급처",color=s=>COLORS[[...String(s)].reduce((h,c)=>h+c.charCodeAt(0),0)%COLORS.length];
const room=()=>rows.find(r=>r.id===cur);
const av=(s,extra="")=>'<i class="wc-av" style="background:'+color(s)+'">'+esc([...s][0]||"?")+extra+'</i>';
const toAdmin=()=>window.parent!==window?parent.postMessage({openApp:"admin",hash:"procurement"},"*"):(location.href="admin.html#procurement");
const grp=s=>{const c=[...s][0]||"#",k=c.charCodeAt(0);return k>=0xAC00&&k<=0xD7A3?CHO[Math.floor((k-0xAC00)/588)]:/[a-z]/i.test(c)?c.toUpperCase():"#"};
const pending=()=>rows.filter(r=>negoOf(r).pending).length;
const bubbles=log=>log.map(m=>m.who==="sys"?'<p class="wc-sys">'+esc(m.text)+'</p>':'<div class="wc-m '+(m.who==="me"?"me":"")+'">'+(m.who==="me"?'<i class="wc-av" style="background:#9aa5b8">나</i>':av(curName()))+'<span>'+esc(m.text)+'</span></div>').join("");
const curName=()=>{const r=room();return r?name(r):""};
const searchBox='<div class="wc-search"><label><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="mgQ" placeholder="검색" value="'+"\0"+'"></label></div>';
function chatList(){
 const list=rows.filter(r=>!q||(name(r)+r.productName+(negoOf(r).log.at(-1)?.text||"")).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>negoOf(b).log.length-negoOf(a).log.length);
 return list.length?list.map(r=>{const n=negoOf(r),last=n.log.filter(m=>m.who!=="sys").at(-1);return '<button type="button" class="wc-row" data-room="'+esc(r.id)+'">'+av(name(r),n.pending?'<u>1</u>':"")+'<div class="wc-meta"><b>'+esc(name(r))+' · '+esc(r.productName)+'</b><span>'+esc(last?last.text:sceneOf(r)[2])+'</span></div>'+(n.deal?'<em class="wc-date ok">성사</em>':"")+'</button>'}).join(""):'<p class="wc-empty">대화할 공급처가 없어요.</p>';
}
function contacts(){
 const by={};rows.forEach(r=>(by[name(r)]??=[]).push(r));
 const secs={};Object.keys(by).sort((a,b)=>a.localeCompare(b,"ko")).forEach(n=>(secs[grp(n)]??=[]).push(n));
 const keys=Object.keys(secs).sort((a,b)=>a==="#"?1:b==="#"?-1:a.localeCompare(b,"ko"));
 return keys.length?keys.map(k=>'<div class="wc-sec">'+esc(k)+'</div>'+secs[k].map(n=>'<button type="button" class="wc-row" data-room="'+esc(by[n][0].id)+'">'+av(n)+'<div class="wc-meta"><b>'+esc(n)+'</b><span>'+by[n].length+'개 상품 공급</span></div></button>').join("")).join("")+'<div class="wc-idx">'+keys.map(esc).join("<br>")+'</div>':'<p class="wc-empty">대화할 공급처가 없어요.</p>';
}
function renderMain(){
 $("#mgRoom").hidden=true;$("#mgMain").hidden=false;
 const T={chat:"채팅",contacts:"대화 상대",find:"검색",me:"나"};$("#mgTitle").textContent=T[tab];
 document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
 const p=pending(),bd=$("#mgBadge");bd.hidden=!p;bd.textContent=p;
 const body=$("#mgBody");
 if(tab==="chat"){body.innerHTML=searchBox.replace("\0","")+'<div id="mgList">'+chatList()+'</div>';const i=$("#mgQ");i.value=q}
 else if(tab==="contacts")body.innerHTML=searchBox.replace("\0","")+contacts();
 else body.innerHTML='<p class="wc-me">'+(tab==="me"?"내 프로필은 준비 중이에요.":"검색은 준비 중이에요.")+'</p>';
}
function renderRoom(){
 const r=room();if(!r){cur="";return render()}
 $("#mgMain").hidden=true;const el=$("#mgRoom");el.hidden=false;
 const n=negoOf(r),cost=Number(r.currentCost||0),deal=n.deal,log=tmpLog||(n.log.length?n.log:[{who:"seller",text:sceneOf(r)[2]}]);
 const chips=n.pending?[["좋아요","좋아요 · 수락"],["싫어요","싫어요 · 거절"]]:[["5%","5% 인하"],["10%","10% 인하"],["15%","15% 인하"],[Math.round(cost)+"원","현재가로"],["재고 더 주세요","덤 요청"],["독점 거래 원해요","독점"]];
 const keep=el.querySelector("#mgIn")?.value||"";
 el.innerHTML='<header class="wc-h"><button type="button" class="wc-back" data-back aria-label="뒤로">‹'+(pending()?'<i>'+pending()+'</i>':"")+'</button><b>'+esc(name(r))+'</b></header>'
  +'<div class="wc-info"><span>'+esc(r.productName)+' · '+money(cost)+'</span><span class="wc-bar"><i style="width:'+n.rel+'%"></i></span><span>호감 '+n.rel+' · 기회 '+"●".repeat(n.left)+"○".repeat(Math.max(0,NEGO_TRIES-n.left))+'</span></div>'
  +'<div class="wc-log" id="mgLog">'+bubbles(log)+(typing?'<div class="wc-m">'+av(name(r))+'<span class="wc-dots"><span></span><span></span><span></span></span></div>':"")+(n.pending&&!typing?'<p class="wc-sys">제안 대기 중 · 답변을 선택해 주세요</p>':"")+'</div>'
  +(deal?'<div class="wc-deal"><span>합의가 <b>'+money(deal.price)+'</b>'+(deal.bonus?' · 덤 '+deal.bonus+'개':"")+(deal.min>1?' · '+deal.min+'개 이상':"")+'</span><button type="button" data-order>관리자 앱에서 주문</button></div>':"")
  +(n.cool&&!n.pending?'<p class="wc-rest">협상 재개 '+new Date(n.resetAt).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+'</p>':'<div class="wc-chips">'+chips.map(c=>'<button type="button" data-send="'+esc(c[0])+'">'+esc(c[1])+'</button>').join("")+'</div>')
  +'<form class="wc-form" id="mgForm"><svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="12"/><path d="M12 11q4 4 0 8M16 9q6 6 0 12"/></svg><input id="mgIn" autocomplete="off" placeholder="메시지 입력 (예: 7000원, 10%)"><button>전송</button></form>';
 el.querySelector("#mgIn").value=keep;const lg=$("#mgLog");lg.scrollTop=lg.scrollHeight;
}
function render(){room()?renderRoom():renderMain()}
async function send(text){
 const r=room();if(!r||busy)return;const res=negoStep(r,text);if(res.err)return toast(res.err);if(!res.nego)return;
 busy=true;const before=negoOf(r).log.length;tmpLog=res.nego.log.slice(0,before+1);typing=true;renderRoom();
 const save=updateDoc(doc(db,COL,r.id),{nego:res.nego}).then(()=>Object.assign(r,{nego:res.nego}));
 try{await Promise.all([save,new Promise(ok=>setTimeout(ok,700))])}catch(e){toast("저장 실패: "+(e.code||e.message))}
 busy=false;typing=false;tmpLog=null;renderRoom();
}
document.addEventListener("click",e=>{
 const g=e.target.closest("[data-room]");if(g){cur=g.dataset.room;history.replaceState(null,"","?room="+encodeURIComponent(cur));return render()}
 if(e.target.closest("[data-back]")){cur="";history.replaceState(null,"","messenger.html");return render()}
 const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;q="";return render()}
 const s=e.target.closest("[data-send]");if(s)return send(s.dataset.send);
 if(e.target.closest("[data-order]"))toAdmin();
});
document.addEventListener("input",e=>{if(e.target.id!=="mgQ"||tab!=="chat")return;q=e.target.value.trim();$("#mgList").innerHTML=chatList()});
document.addEventListener("submit",e=>{if(e.target.id!=="mgForm")return;e.preventDefault();const i=$("#mgIn"),t=i.value.trim();if(t){i.value="";send(t)}});
const apply=()=>{if(ids&&!busy&&!document.activeElement?.matches("#mgQ,#mgIn"))render()};
watch(COL,rs=>{allRows=rs;rows=ids?allRows.filter(x=>ids.has(String(x.productId))):[];apply()},e=>{console.error(e);$("#mgBody").innerHTML='<p class="wc-empty">불러오지 못했어요. ['+esc(e.code||e.message)+']</p>'});
watch("shoppingmall_products",ps=>{ids=new Set(ps.map(p=>String(p.id)));rows=allRows.filter(x=>ids.has(String(x.productId)));apply()},e=>console.error(e));
