// CS 앱: 실시간 채팅 문의 · 상품 문의 · 판매 제안. 고객응대 직원이 있으면 직원이 대신 답한다.
import {watch} from "./live.js";
import {ic} from "./icons.js";
import {db} from "./firebase.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {csState,csChoices,csReply,csTick,csStaff} from "./cslib.js";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)},hm=t=>new Date(t).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"});
let tab=localStorage.getItem("object_cs_tab")||"live",room=null,rows=[],err="",typing=false;
const Q=["배송은 출고 후 1~2일 내 도착해요.","재입고 일정은 확정되면 공지로 알려드릴게요.","확인 후 안내드릴게요. 감사합니다!"];
function live(){const {rooms,stats}=csState(),st=csStaff();
 if(room){const r=rooms.find(x=>x.id===room);if(!r){room=null;return live()}
  return '<div class="cs-room"><div class="cs-rh"><button data-back>'+ic("back",24)+'</button><b>'+esc(r.name)+'</b><span class="cs-chip">'+esc(r.topic)+'</span><span class="cs-mood" title="고객 기분">'+ic(r.mood>=60?"smile":r.mood>=35?"meh":"frown",22)+'</span></div>' +'<div class="cs-msgs">'+r.msgs.map(m=>'<div class="cs-b '+m.from+'">'+esc(m.t)+'<small>'+hm(m.at)+(m.by&&m.by!=="직접"?" · "+esc(m.by):"")+'</small></div>').join("")+(r.status==="open"&&!r.wait?'<div class="cs-b c cs-dots">…</div>':"")+(r.status==="done"?'<p class="cs-end">'+ic("check",14)+' 해결 완료</p>':r.status==="left"?'<p class="cs-end" style="color:#d33">고객이 떠났어요</p>':"")+'</div>' +(r.status==="open"&&r.wait?'<div class="cs-chips">'+csChoices(r.id).map(l=>'<button data-q="'+esc(l)+'">'+esc(l)+'</button>').join("")+'</div><form class="cs-in" data-send><input id="csTxt" placeholder="직접 답변 입력" autocomplete="off"><button>전송</button></form>':"")+'</div>'}
 return '<div class="cs-top"><span>'+(st.length?ic("headset",16)+" 고객응대 직원 "+st.length+"명이 답변 중":"직원이 없어서 사장님이 직접 응대해요")+'</span><small>해결 '+stats.done+' · 이탈 '+stats.left+'</small></div>' +(rooms.length?rooms.map(r=>'<div class="cs-li" data-room="'+r.id+'"><i>'+ic(r.status==="open"?(r.wait?"bell":"chat"):r.status==="done"?"check":"exit",22)+'</i><span><b>'+esc(r.name)+'</b> <em>'+esc(r.topic)+'</em><small>'+esc(r.msgs[r.msgs.length-1].t.slice(0,34))+'</small></span><small>'+(r.status==="open"&&r.wait?Math.max(0,30-Math.floor((Date.now()-r.lastAt)/6e4))+"분 남음":hm(r.lastAt))+'</small></div>').join(""):'<p class="jb-empty">아직 들어온 채팅이 없어요. 잠시 기다려 주세요!</p>')}
function inq(){const l=rows.filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0));
 return '<div class="cs-top"><span>'+(csStaff().length?"직원이 순서대로 답변 중이에요":"직접 답변해 주세요")+'</span><small>미답변 '+l.length+'</small></div>'+(l.map(r=>'<div class="jb-card"><b>'+esc(r.productName||r.title||"문의")+'</b><p style="margin:6px 0">'+esc(r.name)+' · '+esc(r.text)+'</p><div class="cs-chips">'+Q.map((q,i)=>'<button data-iq="'+esc(r.id)+'|'+i+'">'+esc(q.slice(0,10))+'…</button>').join("")+'</div><form class="cs-in" data-iform="'+esc(r.id)+'"><input placeholder="직접 답변" autocomplete="off"><button>전송</button></form></div>').join("")||'<p class="jb-empty">미답변 문의가 없어요</p>')}
function off(){const l=rows.filter(r=>r.type==="offer"&&(!r.status||["미답변","미확인"].includes(r.status)));
 return l.map(r=>'<div class="jb-card"><b>'+esc(r.title||"판매 제안")+' · '+esc(r.name||"")+'</b><p>'+esc(r.text)+'</p><div style="display:flex;gap:8px"><button class="jb-btn sm" data-of="'+esc(r.id)+'|좋아">좋아</button><button class="jb-btn sm gray" data-of="'+esc(r.id)+'|싫어">싫어</button></div></div>').join("")||'<p class="jb-empty">처리할 제안이 없어요</p>'}
function draw(){if(typing)return;const n=rows.filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").length,o=rows.filter(r=>r.type==="offer"&&(!r.status||["미답변","미확인"].includes(r.status))).length,lv=csState().rooms.filter(r=>r.status==="open"&&r.wait).length;
 $("#jbBody").innerHTML=(err?'<p class="jb-empty" style="color:#d33">'+esc(err)+'</p>':"")+(room?"":'<div class="pp-tabs">'+[["live","실시간 "+lv],["inq","문의 "+n],["off","제안 "+o]].map(([k,l])=>'<button data-tab="'+k+'" class="'+(tab===k?"on":"")+'">'+l+'</button>').join("")+'</div>')+(tab==="live"?live():tab==="inq"?inq():off());
 const m=$(".cs-msgs");if(m)m.scrollTop=m.scrollHeight}
async function upd(id,p){try{await updateDoc(doc(db,"shoppingmall_reviews",id),p);rows=rows.map(r=>String(r.id)===id?{...r,...p}:r);toast("처리했어요")}catch(e){toast("실패: "+(e.code||e.message))}draw()}
document.addEventListener("click",e=>{const t=e.target;let b;
 if(b=t.closest("[data-tab]")){tab=b.dataset.tab}else if(b=t.closest("[data-room]")){room=b.dataset.room}else if(t.closest("[data-back]")){room=null}
 else if(b=t.closest("[data-q]")){toast(csReply(room,b.dataset.q))}
 else if(b=t.closest("[data-iq]")){const [id,i]=b.dataset.iq.split("|");return upd(id,{status:"답변 완료",reply:Q[+i],repliedAt:Date.now(),repliedBy:"사장"})}
 else if(b=t.closest("[data-of]")){const [id,a]=b.dataset.of.split("|");return upd(id,{status:a,decidedAt:Date.now()})}else return;draw()});
document.addEventListener("submit",e=>{e.preventDefault();const f=e.target,v=f.querySelector("input").value.trim();if(f.dataset.send!==undefined){toast(csReply(room,"",v))}else if(f.dataset.iform){if(!v)return toast("내용을 입력해 주세요");return upd(f.dataset.iform,{status:"답변 완료",reply:v,repliedAt:Date.now(),repliedBy:"사장"})}draw()});
document.addEventListener("focusin",e=>{if(e.target.matches("input"))typing=true});document.addEventListener("focusout",()=>{typing=false});
watch("shoppingmall_reviews",r=>{rows=r;draw()},e=>{err="문의 불러오기 오류: "+(e.code||e.message);draw()});
localStorage.removeItem("object_cs_tab");csTick();draw();setInterval(()=>{if(csTick()||true)draw()},4000);
