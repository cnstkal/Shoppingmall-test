// CS 실시간 채팅 시뮬레이션: 가상 고객이 문의를 걸고, 답변 품질에 따라 해결/이탈. 고객응대 직원이 있으면 직원이 대신 답한다. 상태는 이 기기(localStorage).
import {staffView,notify} from "./ops.js";
import {csOpen,csFollow} from "./textgen.js";
const K="object_cs_v1",REP="shoppingmall_reputation",pick=a=>a[Math.floor(Math.random()*a.length)],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),MIN=6e4;
const NAMES=["민지","서준","하은","도윤","지우","예린","시우","나연","현우","수아","지호","유나"];
const TOPICS=[
 {t:"배송 문의",o:["주문한 지 3일째인데 배송이 아직이에요. 언제 오나요?","택배가 어디쯤인지 알 수 있을까요?"],m:[45,55],r:[["배송 안내",35,"출고 완료되어 곧 도착해요! 운송장 확인해서 안내드릴게요!"],["사과",14,"늦어져서 죄송해요. 확인해 볼게요."],["모르겠다",-28,"저는 잘 몰라요."]]},
 {t:"취소·환불",o:["단순 변심인데 주문 취소하고 싶어요.","받은 상품 환불 가능한가요?"],m:[35,50],r:[["절차 안내",34,"네, 가능해요! 마이페이지에서 취소 요청 주시면 바로 처리해 드릴게요."],["규정 안내",12,"수령 후 7일 이내 미사용 상품만 환불돼요."],["불가",-30,"안 돼요."]]},
 {t:"상품 불량",o:["받았는데 상품에 흠집이 있어요 ㅠㅠ","포장이 찌그러져서 왔어요. 이거 교환되나요?"],m:[20,35],r:[["사과+교환",45,"불편드려 정말 죄송해요. 사진 보내주시면 새 상품으로 교환해 드릴게요."],["확인 약속",16,"확인 후 연락드릴게요."],["책임 회피",-35,"택배사 문제 같아요."]]},
 {t:"재입고",o:["품절된 상품 재입고 언제 되나요?","그 피규어 다시 들어오나요?"],m:[50,60],r:[["알림 안내",30,"재입고 알림 신청해 두시면 입고 즉시 알려드릴게요!"],["미정",10,"입고 일정은 아직 미정이에요."],["무관심",-22,"모르겠어요."]]},
 {t:"쿠폰·포인트",o:["쿠폰이 적용이 안 돼요. 왜 그래요?","적립금이 안 들어왔어요."],m:[40,55],r:[["조건 확인",32,"쿠폰 사용 조건(최소 금액·기간)을 확인해 드릴게요. 주문번호 알려주세요!"],["재시도 안내",12,"다시 한번 시도해 주세요."],["거절",-26,"원래 그래요."]]},
 {t:"진상 고객",o:["이거 왜 이렇게 비싸요? 깎아줘요.","빨리 답장 안 해요? 제정신이에요?"],m:[15,30],r:[["공손 대응",38,"불편을 드려 죄송합니다. 가격은 정책상 조정이 어렵지만 쿠폰을 안내해 드릴게요."],["단호",8,"가격 조정은 어려워요."],["맞받아치기",-40,"그럼 사지 마세요."]]}];
const FOLLOW=["그래서 해결은 되는 건가요?","좀 더 자세히 알려주세요.","아직 잘 모르겠어요."];
let S;const sync=()=>{try{S={rooms:[],lastSpawn:Date.now(),next:ri(3,8)*MIN,seq:0,stats:{done:0,left:0},...JSON.parse(localStorage.getItem(K)||"{}")}}catch{S={rooms:[],lastSpawn:Date.now(),next:5*MIN,seq:0,stats:{done:0,left:0}}}};sync();
const save=()=>{try{S.rooms=S.rooms.slice(-40);localStorage.setItem(K,JSON.stringify(S))}catch{}},rep=d=>localStorage.setItem(REP,String(Number(localStorage.getItem(REP)||0)+d));
const topicOf=r=>TOPICS.find(x=>x.t===r.topic)||TOPICS[0];
export const csStaff=()=>staffView().filter(e=>e.role==="고객응대");
export const csState=()=>{sync();return{rooms:[...S.rooms].sort((a,b)=>(b.status==="open")-(a.status==="open")||b.lastAt-a.lastAt),stats:S.stats}};
export const csChoices=id=>{sync();const r=S.rooms.find(x=>x.id===id);return r?[...topicOf(r).r].sort((a,b)=>a[0].length-b[0].length).map(x=>x[0]):[]};
function reply(r,label,text,by){const tp=topicOf(r),q=tp.r.find(x=>x[0]===label),d=q?q[1]:(text.trim().length>=12?12:-10);
 r.msgs.push({from:"me",t:q?q[2]:text.trim(),at:Date.now(),by});r.mood+=d;r.wait=false;r.react=Date.now()+ri(2,5)*1e3;r.lastAt=Date.now()}
export function csReply(id,label,text){sync();const r=S.rooms.find(x=>x.id===id);if(!r||r.status!=="open"||!r.wait)return"";if(!label&&!(text||"").trim())return"내용을 입력해 주세요";reply(r,label,text||"",label?"":"직접");save();return"보냈어요"}
export function csTick(){sync();const now=Date.now();let ch=false,fresh=0,fol=0;
 let n=0;while(now-S.lastSpawn>=S.next&&n++<3&&S.rooms.filter(r=>r.status==="open").length<8){S.lastSpawn=Math.min(now,S.lastSpawn+S.next);S.next=ri(3,8)*MIN;const tp=pick(TOPICS);S.rooms.push({id:"c"+Date.now()+(S.seq++),name:pick(NAMES)+" 고객님",topic:tp.t,msgs:[{from:"c",t:csOpen(tp.t,pick(tp.o)),at:now}],mood:ri(...tp.m),round:0,wait:true,react:0,status:"open",lastAt:now,at:now});ch=true;fresh++}
 const staff=csStaff();let cap=staff.reduce((s,e)=>s+1+Math.floor(e.skill/50),0);
 for(const r of S.rooms){if(r.status!=="open")continue;
  if(r.wait){if(now-r.lastAt>30*MIN){r.status="left";r.msgs.push({from:"c",t:"계속 답이 없어서 나갈게요. 다른 데서 살게요.",at:now});S.stats.left++;rep(-1);ch=true}
   else if(cap>0&&now-r.lastAt>90e3){const e=pick(staff),good=Math.random()<.1+e.skill/100*.88,rs=[...topicOf(r).r].sort((a,b)=>b[1]-a[1]),q=good?rs[0]:rs[rs.length-1];reply(r,q[0],"",e.name);cap--;ch=true}}
  else if(now>=r.react){r.round++;if(r.mood>=70||(r.round>=2&&r.mood>=55)){r.msgs.push({from:"c",t:pick(["감사합니다! 덕분에 해결됐어요!","친절하게 답해주셔서 고마워요!"]),at:now});r.status="done";S.stats.done++;rep(.5)}
   else if(r.round>=2){r.msgs.push({from:"c",t:pick(["됐어요. 다신 안 올게요.","이 가게 별로네요 ㅡㅡ"]),at:now});r.status="left";S.stats.left++;rep(-1)}
   else{r.msgs.push({from:"c",t:csFollow(),at:now});r.wait=true;fol++}r.lastAt=now;ch=true}}
 if(fresh)notify("CS","새 실시간 문의 "+fresh+"건이 도착했어요","cs","");if(fol)notify("CS","고객이 답변을 기다리고 있어요 ("+fol+"건)","cs","");if(ch)save();return ch}

// 게시판 문의/판매 제안이 새로 오면 알림 (처음 한 번은 기존 것을 기록만 해서 알림이 쏟아지지 않게)
export function csInbox(rows){try{const K2="object_cs_seen",un=(rows||[]).filter(r=>r.type==="offer"?(!r.status||["미답변","미확인"].includes(r.status)):r.type!=="review"&&r.status!=="답변 완료"),seen=JSON.parse(localStorage.getItem(K2)||"null"),ids=un.map(r=>String(r.id));
 if(seen){const q=un.filter(r=>!seen.includes(String(r.id))),o=q.filter(r=>r.type==="offer").length,n=q.length-o;if(o||n)localStorage.setItem("object_cs_tab",n?"inq":"off");if(n)notify("CS","새 문의 "+n+"건이 도착했어요","cs","");if(o)notify("CS","새 판매 제안 "+o+"건이 도착했어요","cs","")}
 localStorage.setItem(K2,JSON.stringify(ids.slice(-300)))}catch{}}
