// 랜덤 이벤트(희귀): 선택지가 있는 사건. 상태는 이 기기(localStorage). 효과는 현금·평판·수요/비용 배수(evMult).
import {cash,notify,staffTalkApply} from "./ops.js";
const K="object_ev_v1",H=36e5,D=864e5,ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)],man=n=>Math.round(n/1e4).toLocaleString("ko-KR")+"만원";
const load=()=>{try{return{pending:null,mods:{},sched:[],last:{},at:0,...JSON.parse(localStorage.getItem(K)||"{}")}}catch{return{pending:null,mods:{},sched:[],last:{},at:0}}},save=S=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}};
const rep=d=>{try{localStorage.setItem("shoppingmall_reputation",String(Number(localStorage.getItem("shoppingmall_reputation")||0)+d))}catch{}};
const fol=d=>{try{const x=JSON.parse(localStorage.getItem("object_x_v1")||"{}");x.followers=Math.max(0,(x.followers||1200)+d);localStorage.setItem("object_x_v1",JSON.stringify(x))}catch{}};
const lowCash=()=>{try{const L=JSON.parse(localStorage.getItem("object_cash_ledger_v1")||"{}");return Object.values(L.entries||{}).reduce((s,e)=>s+(Number(e.amount)||0),0)<-5e6}catch{return false}};
export const evMult=k=>{try{const m=load().mods[k];return m&&Date.now()<m.until?m.m:1}catch{return 1}};
const mod=(S,k,m,h)=>{S.mods[k]={m,until:Date.now()+h*H}},later=(S,days,amt,note)=>S.sched.push({at:Date.now()+days*D,amt,note});
// 각 이벤트: init(S,v)로 값을 굴리고, opts[].run(S,v)가 결과 문장을 돌려준다
const EV={
 relic:{t:"창고에서 유물 발견",x:"오래된 재고 박스에서 단종된 초레어 굿즈가 나왔어요!",o:[
  {t:"경매에 올리기",d:"하루 뒤 낙찰 · 대박일지 쪽박일지 몰라요",run:S=>{later(S,1,ri(40,420)*1e4,"유물 경매 낙찰대금");rep(1);return"경매에 올렸어요. 하루 뒤 결과가 나와요."}},
  {t:"비밀리에 판매",d:"바로 입금 · 소문나면 평판이 떨어질 수 있어요",run:S=>{const m=ri(90,140)*1e4;cash("manual",m,"유물 비밀 판매");if(Math.random()<.2){rep(-3);return man(m)+" 입금! 그런데 소문이 나서 평판이 떨어졌어요."}return man(m)+"이 조용히 입금됐어요."}}]},
 tv:{tier:1,t:"갑자기 방송을 탔어요",x:"유명 인플루언서가 오브제 상품을 언급했어요. 접속자가 폭증하고 서버가 버거워해요!",o:[
  {t:"서버 긴급 증설",d:"30만원 · 주문 폭주를 안정적으로 받아요",run:S=>{cash("expense",-3e5,"서버 긴급 증설");mod(S,"demand",3,4);rep(1);return"서버를 늘렸어요. 4시간 동안 손님이 3배예요!"}},
  {t:"그냥 버티기",d:"비용 없음 · 서버가 다운되면 주문이 날아가요",run:S=>{const l=ri(40,120)*1e4;cash("expense",-l,"서버 다운 주문 취소 보상");mod(S,"demand",3,4);rep(-1);return"서버가 한 번 다운돼 보상 "+man(l)+"이 나갔어요. 그래도 4시간 동안 손님이 3배예요."}}]},
 hoard:{tier:1,t:"경쟁사 사재기",x:"경쟁 쇼핑몰이 특정 작품 굿즈를 전량 매입하기 시작했어요. 매입 가격이 급등해요! (3일간 새 시세 +30%)",o:[
  {t:"나도 사재기 편승",d:"100만원 · 품귀로 잘 팔릴 수도, 아닐 수도",run:S=>{cash("expense",-1e6,"사재기 편승 재고 확보");if(Math.random()<.6){mod(S,"demand",1.4,72);return"품귀 효과로 3일간 손님이 1.4배예요!"}return"기대만큼 반응이 없었어요. 100만원만 나갔어요."}},
  {t:"지켜보기",d:"비용 없음",run:()=>"가격이 가라앉길 기다려요."}],init:S=>mod(S,"cost",1.3,72)},
 fx:{t:"환율 폭등",x:"위안화가 갑자기 올랐어요. 중국 도매 매입 비용이 뛰고, 이미 발주한 상품에도 환차손이 생겨요. (5일간 해외 매입 +30%)",o:[
  {t:"선결제로 환율 고정",d:"60만원 · 올라도 +10%까지만",run:S=>{cash("expense",-6e5,"환율 고정 수수료");mod(S,"fx",1.1,120);return"환율을 묶었어요. 5일간 해외 매입은 +10%예요."}},
  {t:"그대로 두기",d:"환차손이 나가고 +30%를 다 맞아요",run:S=>{const l=ri(30,120)*1e4;cash("expense",-l,"환차손");mod(S,"fx",1.3,120);return"환차손 "+man(l)+"이 나갔고 5일간 해외 매입이 +30%예요."}}]},
 closeout:{t:"폐업 정리 세일",x:"망한 경쟁 쇼핑몰이 재고를 헐값에 넘기겠대요.",o:[
  {t:"통째로 매입",d:"비용이 먼저 나가고 며칠 뒤 되팔아요",run:(S,v)=>{cash("expense",-v.cost,"폐업 쇼핑몰 재고 매입");later(S,1.5,Math.round(v.cost*v.mult/1e4)*1e4,"폐업 재고 되팔기");return man(v.cost)+"에 사 왔어요. 하루 반 뒤 되팔 거예요."}},
  {t:"패스",d:"비용 없음",run:()=>"다른 가게가 가져갔어요."}],init:(S,v)=>{v.cost=ri(60,150)*1e4;v.mult=1.3+Math.random()*1.1}},
 vanish:{t:"잠적한 도매상",x:"선결제했는데 판매자가 사라졌어요. 연락이 안 돼요.",o:[
  {t:"추적 의뢰",d:"20만원 · 4일 뒤 결과 (절반 확률로 70% 회수)",run:(S,v)=>{cash("expense",-2e5,"사기 추적 의뢰");later(S,4,v.rec?Math.round(v.loss*.7/1e4)*1e4:0,v.rec?"잠적 도매상 추적 성공 회수금":"추적 실패");return"추적을 맡겼어요. 4일 뒤 결과가 나와요."}},
  {t:"포기하기",d:"그냥 잊어요",run:()=>"아쉽지만 포기했어요."}],init:(S,v)=>{v.loss=ri(80,250)*1e4;v.rec=Math.random()<.5;cash("expense",-v.loss,"선결제 사기 피해 (잠적한 도매상)")}},
 crisis:{t:"폐업 위기 세일",x:"자금난이 심해요. 재고를 급히 처분하거나 돈을 빌려야 해요.",o:[
  {t:"재고 급처분",d:"바로 입금 · 헐값이라 평판이 떨어져요",run:()=>{const m=ri(150,350)*1e4;cash("manual",m,"재고 급처분 대금");rep(-2);return man(m)+"을 급히 마련했어요. 평판이 조금 떨어졌어요."}},
  {t:"지인에게 빌리기",d:"200만원 바로 · 5일 뒤 230만원 갚아요",run:S=>{cash("manual",2e6,"지인 차입");later(S,5,-23e5,"지인 차입 상환");return"200만원을 빌렸어요. 5일 뒤 230만원을 갚아야 해요."}}],need:lowCash},
 gonggu:{tier:1,t:"인플루언서 공동구매 제안",x:"팔로워 많은 인플루언서가 오브제 상품으로 공동구매를 하자고 연락 왔어요. 수수료는 판매액의 20%래요.",o:[
  {t:"수수료 20%로 수락",d:"이틀간 손님 1.8배 · 수수료는 나중에 정산",run:S=>{mod(S,"demand",1.8,48);later(S,2,-ri(60,140)*1e4,"공동구매 수수료 정산");fol(ri(300,1200));return"공동구매 시작! 이틀간 손님이 1.8배예요."}},
  {t:"수수료 10%로 역제안",d:"절반 확률로 수락 · 거절당하면 없던 일",run:S=>{if(Math.random()<.5){mod(S,"demand",1.8,48);later(S,2,-ri(30,70)*1e4,"공동구매 수수료 정산 (역제안 성공)");return"역제안이 통했어요! 이틀간 손님 1.8배, 수수료는 절반이에요."}return"다른 곳이랑 하기로 했대요. 아쉽네요."}},
  {t:"거절하기",d:"비용 없음",run:()=>"정중히 거절했어요."}]},
 fest:{tier:1,t:"럭키백 페스티벌",x:"3만·5만·10만원 복주머니 행사 시즌이에요! 럭키백 탭에서 구성을 짜 두면 더 좋아요.",o:[
  {t:"페스티벌 열기",d:"50만원 · 하루 동안 손님 1.6배",run:S=>{cash("expense",-5e5,"럭키백 페스티벌 홍보비");mod(S,"demand",1.6,24);rep(1);fol(ri(200,900));return"페스티벌 시작! 하루 동안 손님이 1.6배예요."}},
  {t:"이번엔 쉬기",d:"비용 없음",run:()=>"다음 기회에!"}]}};
const staffs=()=>{try{return JSON.parse(localStorage.getItem("object_staff_v1")||"{}").staff||[]}catch{return[]}};
Object.assign(EV,{
 claim:{t:"악성 클레임",x:"손님이 \"상품이 마음에 안 든다\"며 환불에 보상까지 요구해요. 후기에 쓰겠다고 으름장이에요.",o:[
  {t:"전액 환불하고 사과한다",d:"손해 5~15만원 · 평판 +1",run:()=>{const m=ri(5,15)*1e4;cash("expense",-m,"클레임 환불");rep(1);return"깔끔하게 처리했어요. "+man(m)+" 나갔고 평판이 올랐어요."}},
  {t:"규정대로 거절한다",d:"비용 없음 · 소문이 날 수도 있어요",run:()=>{if(Math.random()<.5){rep(-3);return"결국 악성 후기가 달렸어요. 평판이 떨어졌어요."}return"손님이 조용히 물러났어요."}},
  {t:"교환 + 쿠폰으로 달랜다",d:"손해 2만원 · 60%는 만족해요",run:()=>{cash("expense",-2e4,"클레임 교환·쿠폰");if(Math.random()<.6){rep(1);return"손님이 만족했어요. 단골이 될지도요!"}rep(-1);return"그래도 불만이 남았나 봐요. 평판이 살짝 떨어졌어요."}}]},
 tax:{tier:1,t:"세무조사 예고",x:"세무서에서 장부를 확인하겠다고 연락이 왔어요.",o:[
  {t:"세무사에게 맡긴다",d:"50만원 · 안전해요",run:()=>{cash("expense",-5e5,"세무사 수임료");return"서류를 깔끔하게 정리했어요. 무사히 통과!"}},
  {t:"직접 대충 정리한다",d:"비용 없음 · 50% 확률로 가산세",run:()=>{if(Math.random()<.5){const m=ri(100,300)*1e4;cash("expense",-m,"세무조사 가산세");return"빠진 게 걸렸어요. 가산세 "+man(m)+"이 나갔어요."}return"운 좋게 넘어갔어요!"}}]},
 investor:{tier:1,t:"투자자 제안",x:"오브제가 마음에 든다는 투자자가 연락 왔어요. 돈을 먼저 주고 2주 뒤 이자를 붙여 받겠대요.",o:[
  {t:"크게 받는다",d:"+800만원 · 2주 뒤 1,040만원 상환",run:S=>{cash("manual",8e6,"투자금 유치");later(S,14,-104e5,"투자금 상환");return"800만원이 들어왔어요. 2주 뒤 1,040만원을 갚아야 해요."}},
  {t:"조금만 받는다",d:"+300만원 · 2주 뒤 380만원 상환",run:S=>{cash("manual",3e6,"투자금 유치");later(S,14,-38e5,"투자금 상환");return"300만원이 들어왔어요. 2주 뒤 380만원을 갚아야 해요."}},
  {t:"정중히 거절한다",d:"비용 없음",run:()=>"자기 힘으로 해보기로 했어요."}]},
 quit:{t:"직원의 퇴사 통보",x:"",need:()=>staffs().length>0,init:(S,v)=>{const e=pick(staffs());v.id=e.id;v.name=e.name;v.role=e.role},o:[
  {t:"월급을 올려 붙잡는다",d:"월급 +10% · 사기가 올라요",run:(S,v)=>{staffTalkApply(v.id,{m:15,raise:.1});return v.name+"님이 남기로 했어요. 월급이 10% 올랐어요."}},
  {t:"진지하게 면담한다",d:"비용 없음 · 반반이에요",run:(S,v)=>{if(Math.random()<.5){staffTalkApply(v.id,{m:12});return v.name+"님이 마음을 돌렸어요."}staffTalkApply(v.id,{m:-5,quit:true});return"설득에 실패했어요. "+v.name+"님이 떠났어요."}},
  {t:"웃으며 보내준다",d:"정산 후 퇴사 · 평판은 그대로",run:(S,v)=>{staffTalkApply(v.id,{quit:true});return v.name+"님과 좋게 헤어졌어요."}}]},
 preorder:{tier:1,t:"인기 신상 예약 오픈",x:"인기 작품 신상 굿즈 예약이 열렸어요. 얼마나 선점할까요?",o:[
  {t:"대량 선점",d:"200만원 · 대박 or 재고 처리",run:S=>{cash("expense",-2e6,"신상 대량 선점");if(Math.random()<.7){later(S,5,ri(300,600)*1e4,"신상 선점 판매 대금");return"반응이 뜨거워요! 5일 뒤 큰 수익이 들어와요."}later(S,5,ri(50,120)*1e4,"신상 재고 처분 대금");return"기대만큼 안 팔려요. 5일 뒤 일부만 건져요."}},
  {t:"소량만 선점",d:"50만원 · 안정적",run:S=>{cash("expense",-5e5,"신상 소량 선점");later(S,5,ri(70,110)*1e4,"신상 판매 대금");return"무난하게 5일 뒤 수익이 들어와요."}},
  {t:"패스",d:"비용 없음",run:()=>"이번엔 쉬었어요."}]},
 strike:{t:"택배사 파업",x:"주로 쓰던 택배사가 파업에 들어갔어요. 배송이 막혀요.",o:[
  {t:"다른 택배사와 긴급 계약",d:"30만원 · 안정적",run:()=>{cash("expense",-3e5,"긴급 택배 계약");return"배송이 이어져요."}},
  {t:"그냥 기다린다",d:"이틀간 손님 0.6배 · 평판 -1",run:S=>{mod(S,"demand",.6,48);rep(-1);return"배송 지연으로 이틀간 손님이 줄어요."}},
  {t:"직접 배송한다",d:"10만원 · 50%는 감동 후기",run:()=>{cash("expense",-1e5,"직접 배송 비용");if(Math.random()<.5){rep(2);return"직접 배송에 감동한 후기가 올라왔어요!"}return"힘들었지만 무사히 끝냈어요."}}]},
 review:{t:"후기 테러",x:"비슷한 내용의 악성 후기가 한꺼번에 올라왔어요. 경쟁사 짓 같아요.",o:[
  {t:"정중하게 해명한다",d:"비용 없음 · 반반이에요",run:()=>{if(Math.random()<.5){rep(1);return"해명이 통했어요. 오히려 신뢰가 올랐어요."}rep(-1);return"해명했지만 효과가 약했어요."}},
  {t:"맞받아친다",d:"60% 평판 -3 · 40% 평판 +2",run:()=>{if(Math.random()<.6){rep(-3);return"싸움이 커져서 평판이 떨어졌어요."}rep(2);return"사이다 대응이라며 응원이 쏟아졌어요!"}},
  {t:"무시한다",d:"평판 -1",run:()=>{rep(-1);return"시간이 지나니 조용해졌어요."}}]},
 meme:{t:"우리 상품이 밈이 됐어요",x:"오브제 상품 사진이 SNS에서 밈으로 돌아다녀요!",o:[
  {t:"밈에 올라탄다",d:"20만원 · 팔로워 크게 증가, 하루 손님 1.4배",run:S=>{cash("expense",-2e5,"밈 편승 이벤트");mod(S,"demand",1.4,24);fol(ri(1000,4000));return"밈 이벤트 대성공! 팔로워가 팍 늘었어요."}},
  {t:"가만히 지켜본다",d:"비용 없음 · 팔로워 약간 증가",run:()=>{fol(300);return"조용히 지켜봤어요. 팔로워가 조금 늘었어요."}}]},
 credit:{t:"단골의 외상 부탁",x:"오래된 단골이 이번 달만 외상으로 해달래요.",o:[
  {t:"외상 승낙",d:"먼저 손해 · 대부분 5일 뒤 갚아요",run:S=>{const m=ri(10,30)*1e4;cash("expense",-m,"단골 외상");if(Math.random()<.75){later(S,5,m*1.1,"단골 외상 회수");rep(1);return"단골이 고마워해요. 5일 뒤 갚기로 했어요."}return"그 뒤로 연락이 끊겼어요… "+man(m)+" 날렸어요."}},
  {t:"정중히 거절",d:"비용 없음 · 단골이 서운해해요",run:()=>"단골이 조금 서운해하며 돌아갔어요."}]},
 leak:{t:"창고 누수·해충",x:"창고에서 물이 새고 해충이 보여요.",o:[
  {t:"바로 업체 부른다",d:"15만원",run:()=>{cash("expense",-15e4,"창고 방제·수리");return"깔끔하게 해결했어요."}},
  {t:"일단 두고 본다",d:"50% 확률로 재고 손실",run:()=>{if(Math.random()<.5){const m=ri(40,120)*1e4;cash("expense",-m,"창고 재고 손상");return"결국 재고가 상했어요. "+man(m)+" 손해예요."}return"다행히 별일 없었어요."}}]}});
const tierI=()=>{try{return Number(JSON.parse(localStorage.getItem("object_shoptier_v1")||"{}").i)||0}catch{return 0}};
const IDS=Object.keys(EV);
export function eventTick(){try{const S=load(),now=Date.now();
 for(const s of S.sched.filter(s=>s.at<=now)){if(s.amt)cash(s.amt>0?"manual":"expense",s.amt,s.note);notify("랜덤 이벤트",s.note+(s.amt?" · "+(s.amt>0?"+":"")+man(s.amt):""),"admin","")}
 S.sched=S.sched.filter(s=>s.at>now);
 if(S.pending&&now-S.pending.at>12*H){const e=EV[S.pending.id],r=e.o[e.o.length-1].run(S,S.pending.v||{});notify("랜덤 이벤트",e.t+" — 응답이 없어 자동 처리: "+r,"admin","");S.pending=null}
 if(!S.pending&&now-S.at>=3*H){S.at=now;
  if(Math.random()<.18+.03*tierI()){const ok=IDS.filter(i=>now-(S.last[i]||0)>3*D&&(EV[i].tier||0)<=tierI()&&(!EV[i].need||EV[i].need()));if(ok.length){const id=pick(ok),v={};EV[id].init?.(S,v);S.pending={id,at:now,v};S.last[id]=now;notify("랜덤 이벤트",EV[id].t+" — 선택해 주세요","admin","")}}}
 save(S);show()}catch{}}
function show(){const S=load(),p=S.pending;if(!p||!document.getElementById("adminContent")||document.querySelector(".ev-b"))return;const e=EV[p.id],xt=p.id==="quit"?(p.v.name||"")+"님("+(p.v.role||"")+")이 퇴사하겠다고 해요. 월급이나 일이 마음에 안 드나 봐요.":e.x;
 if(!document.getElementById("evStyle")){const st=document.createElement("style");st.id="evStyle";st.textContent=".ev-b{position:fixed;inset:0;z-index:99998;display:grid;place-items:center;padding:24px;background:#17182b66;backdrop-filter:blur(4px);animation:evi .18s}.ev-p{width:min(360px,100%);background:#fff;border-radius:24px;padding:26px 22px 18px;box-shadow:0 24px 70px #17182b44;font-family:Pretendard,sans-serif;letter-spacing:-.02em;animation:evp .22s cubic-bezier(.2,.9,.3,1.2)}.ev-i{width:52px;height:52px;margin:0 auto 12px;border-radius:50%;background:#eef1ff;color:#3b4bd8;display:grid;place-items:center}.ev-p h3{margin:0 0 6px;text-align:center;font-size:19px;font-weight:800;color:#17182b}.ev-p p{margin:0 0 16px;text-align:center;font-size:14px;line-height:1.6;color:#5f6278}.ev-p button{display:block;width:100%;margin-top:8px;padding:12px 14px;border:0;border-radius:14px;background:#f1f2f8;color:#17182b;font:700 15px Pretendard,sans-serif;text-align:left;cursor:pointer}.ev-p button small{display:block;margin-top:2px;font-weight:500;font-size:12.5px;color:#7a7d92}.ev-p button:first-of-type{background:#3b4bd8;color:#fff}.ev-p button:first-of-type small{color:#dfe3ff}.ev-p .ev-ok{text-align:center}@keyframes evi{from{opacity:0}}@keyframes evp{from{opacity:0;transform:translateY(12px) scale(.96)}}";document.head.appendChild(st)}
 const b=document.createElement("div");b.className="ev-b";const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 b.innerHTML='<div class="ev-p" role="dialog"><div class="ev-i"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.6L20 9l-4.5 3.8L17 19l-5-3-5 3 1.5-6.2L4 9l5.8-.4z"/></svg></div><h3>'+esc(e.t)+'</h3><p>'+esc(xt)+'</p>'+e.o.map((o,i)=>'<button data-o="'+i+'">'+esc(o.t)+'<small>'+esc(o.d)+'</small></button>').join("")+'</div>';
 b.onclick=ev=>{const btn=ev.target.closest("[data-o]");if(btn){const S2=load();if(!S2.pending)return b.remove();const r=EV[S2.pending.id].o[+btn.dataset.o].run(S2,S2.pending.v||{});S2.pending=null;save(S2);b.querySelector(".ev-p").innerHTML='<div class="ev-i"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h3>'+esc(e.t)+'</h3><p>'+esc(r)+'</p><button class="ev-ok" data-c>확인</button>';return}
  if(ev.target.closest("[data-c]"))b.remove()};document.body.appendChild(b)}
