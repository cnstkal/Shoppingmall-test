// CS 앱: 실시간 채팅 문의 · 상품 문의 · 판매 제안. 고객응대 직원이 있으면 직원이 대신 답한다.
import {watch} from "./live.js";
import {ic} from "./icons.js";
import {db} from "./firebase.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {csState,csChoices,csReply,csAuto,csTick,csStaff} from "./cslib.js";
import * as CL from "./cslib.js"; // 옛 캐시 파일과 섞여도 화면이 죽지 않게 요청함 함수는 따로 안전하게 호출
const csReqs=()=>CL.csReqs?CL.csReqs():[],csReqDone=(a,b)=>CL.csReqDone&&CL.csReqDone(a,b);
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)},hm=t=>new Date(t).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"});
let tab=localStorage.getItem("object_cs_tab")||"live",room=null,rows=[],err="",typing=false;
let prods=[];
const matchP=r=>{const t=(r.title||"")+" "+(r.text||"")+" "+(r.productName||"");return prods.find(p=>String(p.id)===String(r.productId||"~"))||prods.find(p=>p.name&&t.includes(p.name))};
// 자동응답: 배송 / 재입고(재고 있음·없음) / 제안검토 / 소재(상품별)
function ans(r,k,x){const pn=matchP(r)?.name;
 if(k==="ship")return "안녕하세요, 문의해 주셔서 감사합니다! 주문하신 상품은 영업일 기준 3일 이내에 안전하게 도착할 예정이에요. 출고가 완료되면 배송 현황을 바로 확인하실 수 있도록 안내해 드릴게요. 기다려 주셔서 감사합니다.";
 if(k==="rs1")return "문의 감사해요! "+(pn?"["+pn+"]은 ":"해당 상품은 ")+"현재 재고가 충분히 남아 있어서 따로 재입고 일정은 없어요. 지금 바로 구매하실 수 있으니 편하게 주문해 주세요. 관심 가져 주셔서 감사합니다!";
 if(k==="rs0")return "문의 감사해요! "+(pn?"["+pn+"]은 ":"해당 상품은 ")+"지금은 재고가 모두 소진되었어요. 기다려 주시는 분들이 많은지 수요를 확인한 뒤에 재입고를 진행할게요. 상품 페이지에서 알림을 신청해 두시면 입고되는 즉시 알려 드릴게요. 조금만 기다려 주세요.";
 if(k==="exch")return "불편을 드려 죄송합니다. 상품 사진을 찍어서 '교환·환불' 메뉴에 따로 등록해 주세요. 하자가 확인되는 대로 바로 환불해 드릴게요. 다만 단순 변심으로 인한 환불은 반품 배송비 3,000원이 추가로 들어요. 양해 부탁드립니다.";
 if(k==="cancel")return "주문 취소는 배송 전에만 가능해요. 마이페이지의 주문 내역에서 '주문취소' 버튼을 눌러 주시면 바로 처리됩니다. 이미 배송이 시작되었다면 상품을 받으신 뒤 교환·환불로 접수해 주세요. 감사합니다.";
 if(k==="sug")return "소중한 의견 정말 감사합니다! 제안해 주신 내용은 가능 여부와 수요를 꼼꼼히 살펴보고 신중하게 검토해 볼게요. 더 좋은 상품과 서비스로 보답할 수 있도록 노력하겠습니다.";
 if(k==="mat"){const ms=[...new Set(prods.filter(p=>p.category===x[0]&&p.material).map(p=>p.material))];return "소재가 궁금하셨군요, 문의해 주셔서 감사합니다! "+x[0]+" 카테고리 상품은 "+(ms.length?ms.join(", ")+" 소재로 만들어졌어요. 상품마다 조금씩 다를 수 있어서, 구매 전에 상세 페이지의 '소재' 항목도 함께 확인해 주시면 좋아요. 알레르기 등 걱정되는 점이 있으면 편하게 말씀해 주세요.":"상품마다 소재가 달라요. 상세 페이지의 '소재' 항목에서 정확한 소재를 확인하실 수 있어요. 특별히 궁금한 상품이 있으면 이름을 알려 주세요, 자세히 안내해 드릴게요.")}
 return ""}
function chatBtns(r){const o=openM["r"+r.id],b=(k,l,x,on)=>'<button'+(on?' class="on"':'')+' data-qa="'+k+(x!==undefined?'|'+esc(x):'')+'">'+l+'</button>',m=(k,l)=>'<button'+(o===k?' class="on"':'')+' data-qm="'+k+'">'+l+'</button>',cats=[...new Set(prods.map(p=>p.category).filter(Boolean))],ctx={text:r.msgs[0]?.t||""};
 let h='<div class="cs-chips cs-auto">'+b("ship","배송")+b("exch","교환환불")+b("cancel","주문취소")+m("rs","재입고")+m("mat","소재")+b("sug","제안검토")+'</div>';
 if(o==="rs")h+='<div class="cs-chips cs-sub2">'+b("rs1","재고 있음")+b("rs0","재고 없음")+'</div>';
 if(o==="mat")h+='<div class="cs-chips cs-sub2">'+(cats.length?cats.map(c=>b("mat","소재 · "+esc(c),c)).join(""):'<small>등록된 카테고리가 없어요</small>')+'</div>';
 return h}
const openM={}; // 카드별로 펼친 메뉴 (rs=재입고, mat=소재)
function btns(r){const id=esc(r.id),b=(k,l,x,on)=>'<button'+(on?' class="on"':'')+' data-iq="'+id+'|'+k+(x!==undefined?'|'+esc(x):'')+'">'+l+'</button>',o=openM[r.id];
 const cats=[...new Set(prods.map(p=>p.category).filter(Boolean))];
 let h=b("ship","배송")+b("menu","재입고",'rs',o==="rs")+b("menu","소재",'mat',o==="mat")+b("sug","제안검토");
 if(o==="rs")h+='<div class="cs-sub">'+b("rs1","재고 있음")+b("rs0","재고 없음")+'</div>';
 if(o==="mat")h+='<div class="cs-sub">'+(cats.length?cats.map(c=>b("mat","소재 · "+esc(c),c)).join(""):'<small>등록된 카테고리가 없어요</small>')+'</div>';
 return h}
function live(){const {rooms,stats}=csState(),st=csStaff();
 if(room){const r=rooms.find(x=>x.id===room);if(!r){room=null;return live()}
  return '<div class="cs-room"><div class="cs-rh"><button data-back>'+ic("back",24)+'</button><b>'+esc(r.name)+'</b><span class="cs-chip">'+esc(r.topic)+'</span><span class="cs-mood" title="호감도">'+ic(r.mood>=60?"smile":r.mood>=35?"meh":"frown",22)+'</span></div><div class="cs-fav"><span>호감도</span><i><u style="width:'+Math.max(2,Math.min(100,Math.round(r.mood)))+'%"></u></i><b>'+Math.max(0,Math.min(100,Math.round(r.mood)))+'</b></div>' +'<div class="cs-msgs">'+r.msgs.map(m=>'<div class="cs-b '+m.from+'">'+esc(m.t)+'<small>'+hm(m.at)+(m.by&&m.by!=="직접"?" · "+esc(m.by):"")+'</small></div>').join("")+(r.status==="open"&&!r.wait?'<div class="cs-b c cs-dots">…</div>':"")+(r.status==="done"?'<p class="cs-end">'+ic("check",14)+' 해결 완료</p>':r.status==="left"?'<p class="cs-end" style="color:#d33">고객이 떠났어요</p>':"")+'</div>' +(r.status==="open"&&r.wait?'<div class="cs-pick"><small>어떻게 답할까요?</small>'+csChoices(r.id).map(c=>'<button data-q="'+esc(c.l)+'"><b>'+esc(c.l)+'</b></button>').join("")+'</div><form class="cs-in" data-send><input id="csTxt" placeholder="직접 답변 입력" autocomplete="off"><button>전송</button></form>':"")+'</div>'}
 return '<div class="cs-top"><span>'+(st.length?ic("headset",16)+" 고객응대 직원 "+st.length+"명이 답변 중":"직원이 없어서 사장님이 직접 응대해요")+'</span><small>해결 '+stats.done+' · 이탈 '+stats.left+'</small></div>' +(rooms.length?rooms.map(r=>'<div class="cs-li" data-room="'+r.id+'"><i>'+ic(r.status==="open"?(r.wait?"bell":"chat"):r.status==="done"?"check":"exit",22)+'</i><span><b>'+esc(r.name)+'</b> <em>'+esc(r.topic)+'</em><small>'+esc(r.msgs[r.msgs.length-1].t.slice(0,34))+'</small></span><small>'+(r.status==="open"&&r.wait?(m=>m>=60?Math.ceil(m/60)+"시간 남음":m+"분 남음")(Math.max(0,240-Math.floor((Date.now()-r.lastAt)/6e4))):hm(r.lastAt))+'</small></div>').join(""):'<p class="jb-empty">아직 들어온 채팅이 없어요. 잠시 기다려 주세요!</p>')}
function inq(){const l=rows.filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0));
 return '<div class="cs-top"><span>'+(csStaff().length?"직원이 순서대로 답변 중이에요":"직접 답변해 주세요")+'</span><small>미답변 '+l.length+'</small></div>'+(l.map(r=>'<div class="jb-card"><b>'+esc(r.productName||r.title||"문의")+'</b><p style="margin:6px 0">'+esc(r.name)+' · '+esc(r.text)+'</p><div class="cs-chips">'+btns(r)+'</div><form class="cs-in" data-iform="'+esc(r.id)+'"><input placeholder="직접 답변" autocomplete="off"><button>전송</button></form></div>').join("")||'<p class="jb-empty">미답변 문의가 없어요</p>')}
function off(){const l=rows.filter(r=>r.type==="offer"&&(!r.status||["미답변","미확인"].includes(r.status)));
 return l.map(r=>'<div class="jb-card"><b>'+esc(r.title||"판매 제안")+' · '+esc(r.name||"")+'</b><p>'+esc(r.text)+'</p><div style="display:flex;gap:8px"><button class="jb-btn sm" data-of="'+esc(r.id)+'|좋아">좋아</button><button class="jb-btn sm gray" data-of="'+esc(r.id)+'|싫어">싫어</button></div></div>').join("")||'<p class="jb-empty">처리할 제안이 없어요</p>'}
let reqView=false;
function reqs(){const l=csReqs();return '<div class="cs-top"><span>손님들이 원하는 상품이에요. 입고했으면 체크하세요</span><small>미처리 '+l.filter(q=>!q.done).length+'</small></div>'+(l.length?l.map(q=>'<label class="cs-req'+(q.done?' on':'')+'"><input type="checkbox" data-rq="'+esc(q.id)+'"'+(q.done?' checked':'')+'><span><b>'+esc(q.text)+'</b><small>'+esc(q.name)+' · '+new Date(q.at).toLocaleDateString("ko-KR",{month:"numeric",day:"numeric"})+' '+hm(q.at)+(q.done?' · 입고 완료':'')+'</small></span></label>').join(""):'<p class="jb-empty">아직 들어온 상품 요청이 없어요.</p>')}
function draw(){if(typing)return;const n=rows.filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").length,o=rows.filter(r=>r.type==="offer"&&(!r.status||["미답변","미확인"].includes(r.status))).length,lv=csState().rooms.filter(r=>r.status==="open"&&r.wait).length;
 // 탭 없이 한 화면: 채팅 목록 → (있을 때만) 상품 문의·판매 제안 카드
 $("#jbBody").innerHTML=(err?'<p class="jb-empty" style="color:#d33">'+esc(err)+'</p>':"")+(reqView?reqs():live()); // 채팅만 표시 (게시판 문의·판매 제안 카드는 제거)
 const rb=$("#csReqBtn");if(rb){const c=csReqs().filter(q=>!q.done).length;rb.textContent=reqView?"채팅으로":"요청함"+(c?" "+c:"");rb.classList.toggle("on",reqView)}const m=$(".cs-msgs");if(m)m.scrollTop=m.scrollHeight}
async function upd(id,p){try{await updateDoc(doc(db,"shoppingmall_reviews",id),p);rows=rows.map(r=>String(r.id)===id?{...r,...p}:r);toast("처리했어요")}catch(e){toast("실패: "+(e.code||e.message))}draw()}
document.addEventListener("click",e=>{const t=e.target;let b;
 if(t.closest("#csReqBtn")){reqView=!reqView;room=null;draw();return}
 if(b=t.closest("[data-tab]")){tab=b.dataset.tab}else if(b=t.closest("[data-room]")){room=b.dataset.room}else if(t.closest("[data-back]")){room=null}
 else if(b=t.closest("[data-q]")){toast(csReply(room,b.dataset.q))}
 else if(b=t.closest("[data-qm]")){const k="r"+room;openM[k]=openM[k]===b.dataset.qm?"":b.dataset.qm}
 else if(b=t.closest("[data-qa]")){const [k,x]=b.dataset.qa.split("|"),r=csState().rooms.find(v=>v.id===room);toast(csAuto(room,k,ans({text:r?.msgs[0]?.t||""},k,[x||""])))}
 else if(b=t.closest("[data-iq]")){const [id,k,...x]=b.dataset.iq.split("|"),r=rows.find(v=>String(v.id)===id);if(!r)return;if(k==="menu"){openM[id]=openM[id]===x[0]?"":x[0];draw();return}return upd(id,{status:"답변 완료",reply:ans(r,k,x),repliedAt:Date.now(),repliedBy:"사장"})}
 else if(b=t.closest("[data-of]")){const [id,a]=b.dataset.of.split("|");return upd(id,{status:a,decidedAt:Date.now()})}else return;draw()});
document.addEventListener("change",e=>{const c=e.target.closest("[data-rq]");if(c){csReqDone(c.dataset.rq,c.checked);draw()}});
document.addEventListener("submit",e=>{e.preventDefault();const f=e.target,v=f.querySelector("input").value.trim();if(f.dataset.send!==undefined){toast(csReply(room,"",v))}else if(f.dataset.iform){if(!v)return toast("내용을 입력해 주세요");return upd(f.dataset.iform,{status:"답변 완료",reply:v,repliedAt:Date.now(),repliedBy:"사장"})}draw()});
document.addEventListener("focusin",e=>{if(e.target.matches("input:not([type=checkbox])"))typing=true});document.addEventListener("focusout",()=>{typing=false});
watch("shoppingmall_products",r=>{prods=r;draw()},()=>{});watch("shoppingmall_reviews",r=>{rows=r;draw()},e=>{err="문의 불러오기 오류: "+(e.code||e.message);draw()});
localStorage.removeItem("object_cs_tab");csTick();draw();setInterval(()=>{if(csTick()||true)draw()},4000);
