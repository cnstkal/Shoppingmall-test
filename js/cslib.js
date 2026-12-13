// CS 실시간 채팅 시뮬레이션: 가상 고객이 문의를 걸고, 답변 품질에 따라 해결/이탈. 고객응대 직원이 있으면 직원이 대신 답한다. 상태는 이 기기(localStorage).
import {staffView,notify} from "./ops.js";
import {csOpen,csFollow} from "./textgen.js";
import {WORKS} from "./works.js";
import {catalog} from "./pool.js";
catalog();
const WAIT=4*60*6e4,K="object_cs_v1",REP="shoppingmall_reputation",pick=a=>a[Math.floor(Math.random()*a.length)],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),MIN=6e4;
const NAMES=["민지","서준","하은","도윤","지우","예린","시우","나연","현우","수아","지호","유나"];
const TOPICS=[
 {t:"배송 문의",o:["주문한 지 3일째인데 배송이 아직이에요. 언제 오나요?","택배가 어디쯤인지 알 수 있을까요?"],m:[45,55],r:[["배송 안내",35,"문의 주셔서 감사합니다! 주문하신 상품은 영업일 기준 3일 이내에 도착할 예정이에요. 출고가 완료되면 운송장 번호를 바로 안내해 드릴게요. 기다리시게 해서 죄송하고, 조금만 더 기다려 주시면 감사하겠습니다."],["사과",14,"배송이 늦어져서 정말 죄송합니다. 지금 바로 배송 상황을 확인해서 안내해 드릴게요. 조금만 기다려 주세요."],["모르겠다",-28,"저는 잘 몰라요."]]},
 {t:"취소·환불",o:["단순 변심인데 주문 취소하고 싶어요.","받은 상품 환불 가능한가요?"],m:[35,50],r:[["절차 안내",34,"문의해 주셔서 감사합니다! 마이페이지의 주문 내역에서 '취소 요청'을 눌러 주시면 확인 후 바로 처리해 드려요. 결제 수단에 따라 환불은 영업일 기준 3~5일 정도 걸릴 수 있어요. 불편하신 점이 있으면 언제든 말씀해 주세요."],["규정 안내",12,"환불은 수령 후 7일 이내, 사용하지 않은 상품이라면 가능해요. 자세한 접수 방법은 마이페이지에서 확인하실 수 있고, 어려우시면 도와드릴게요."],["불가",-30,"안 돼요."]]},
 {t:"상품 불량",o:["받았는데 상품에 흠집이 있어요 ㅠㅠ","포장이 찌그러져서 왔어요. 이거 교환되나요?"],m:[20,35],r:[["사과+교환",45,"상품에 문제가 있어서 정말 죄송합니다. 불편을 드려 마음이 무겁네요. 흠집이나 파손 부분이 보이는 사진을 보내 주시면 확인 후 새 상품으로 교환해 드릴게요. 교환 배송비는 저희가 부담하겠습니다."],["확인 약속",16,"불편을 드려 죄송합니다. 확인한 뒤에 빠르게 연락드릴게요."],["책임 회피",-35,"택배사 문제 같아요."]]},
 {t:"재입고",o:["품절된 상품 재입고 언제 되나요?","그 피규어 다시 들어오나요?"],m:[50,60],r:[["알림 안내",30,"관심 가져 주셔서 감사합니다! 상품 페이지에서 재입고 알림을 신청해 두시면 입고되는 즉시 알려 드릴게요. 인기 있는 상품이라 빠르게 준비할 수 있도록 노력하겠습니다."],["미정",10,"입고 일정은 아직 정해지지 않았어요. 확정되면 공지로 꼭 알려 드릴게요."],["무관심",-22,"모르겠어요."]]},
 {t:"쿠폰·포인트",o:["쿠폰이 적용이 안 돼요. 왜 그래요?","적립금이 안 들어왔어요."],m:[40,55],r:[["조건 확인",32,"불편을 드려 죄송합니다! 쿠폰은 최소 주문 금액과 사용 기간 조건이 있어서, 해당 조건을 먼저 확인해 드릴게요. 주문번호나 쿠폰 이름을 알려 주시면 더 빠르고 정확하게 도와드릴 수 있어요."],["재시도 안내",12,"한 번 더 시도해 보시고, 그래도 안 되면 다시 말씀해 주세요. 바로 확인해 드릴게요."],["거절",-26,"원래 그래요."]]},
 {t:"진상 고객",o:["이거 왜 이렇게 비싸요? 깎아줘요.","빨리 답장 안 해요? 제정신이에요?"],m:[15,30],r:[["공손 대응",38,"불편을 드려 진심으로 죄송합니다. 말씀해 주신 부분은 충분히 이해해요. 가격은 정책상 바로 조정하기 어렵지만, 사용하실 수 있는 쿠폰과 혜택을 안내해 드릴게요. 더 도와드릴 부분이 있으면 말씀해 주세요."],["단호",8,"죄송하지만 가격 조정은 어려워요. 다른 방법으로 도와드릴 수 있는지 살펴볼게요."],["맞받아치기",-40,"그럼 사지 마세요."]]},
 {t:"상품 요청",o:["이 작품 굿즈 좀 더 들여와 주세요!","이런 상품도 팔아 주시면 안 되나요?"],m:[45,60],r:[["제안검토",30,"소중한 의견 정말 감사합니다! 말씀해 주신 상품은 입고 가능 여부와 수요를 꼼꼼히 확인해서 검토해 볼게요. 좋은 소식을 전해 드릴 수 있도록 노력하겠습니다."],["재입고 안내",12,"의견 감사합니다. 수요가 확인되면 입고를 적극 검토할게요."],["거절",-24,"그런 건 안 팔아요."]]},
 {t:"소재 문의",o:["이거 소재가 뭔가요? 알레르기가 있어서요.","재질이 어떤 건지 알 수 있을까요?"],m:[45,58],r:[["소재 안내",32,"문의 감사합니다! 소재는 상품 상세 페이지의 '소재' 항목에서 확인하실 수 있어요. 아크릴, 면, 금속 등 상품마다 달라서, 궁금하신 상품명을 알려 주시면 더 자세히 안내해 드릴게요. 알레르기가 걱정되시면 그 점도 함께 확인해 드릴게요."],["확인 약속",14,"확인해서 정확하게 알려 드릴게요. 잠시만 기다려 주세요."],["모름",-25,"저도 잘 몰라요."]]}];

const JERK=["사장 나오라고 해요. 제대로 된 답을 달라고요.","후기에 다 적을 거예요. 가만 안 둬요.","무조건 환불해 주세요. 안 되면 신고해요.","다른 데는 더 싸고 빠르던데 여기는 왜 이래요?","지금 장난하세요? 똑바로 답하세요.","덤이라도 주셔야죠. 단골인데."],NUDGE=["답장 안 해요?","여보세요? 사람 무시해요?","빨리 좀 답해 주세요!!"];
const GEN=WORKS,GOODS=["아크릴 스탠드","아크릴 키링","캔뱃지","포토카드","인형","피규어","스티커","클리어파일","파우치","머그컵","쿠션","태피스트리"];
// 상품 요청은 구체적인 작품·굿즈 이름을 말한다
const catN=()=>{try{return JSON.parse(localStorage.getItem("object_catalog")||"[]")}catch{return[]}};
const reqText=()=>{const cn=catN();if(cn.length&&Math.random()<.5){const n="「"+pick(cn)+"」";return pick([n+" 입고해 주실 수 있나요?","혹시 "+n+" 들여올 계획 있어요?",n+" 나오면 바로 살게요!"])}const g=pick(GEN),o=pick(GOODS);return pick([g+" "+o+" 입고해 주실 수 있나요?",g+" "+o+" 종류 좀 늘려 주세요!","혹시 "+g+" "+o+" 들여올 계획 있어요?","요즘 "+g+" 푹 빠졌는데 "+o+" 나오면 바로 살게요","제가 찾는 게 "+g+" "+o+"인데 여기서는 안 파나요?"])};
let lastProd="";
const prodName=()=>{try{const rs=JSON.parse(localStorage.getItem("live_shoppingmall_products")||"{}").rows||[];const n=rs.filter(x=>x.name&&x.category!=="희귀매물").map(x=>x.name);if(n.length&&Math.random()<.7)return pick(n)}catch{}return pick(GEN)+" "+pick(GOODS)};
// 소재·재입고·배송·불량 문의는 구체적인 상품명을 말한다 (상점이 "어떤 상품이세요?" 하고 물으면 그 상품명으로 답함)
const PT={"소재 문의":p=>pick(["「"+p+"」 소재가 뭔가요? 알레르기가 있어서요.","「"+p+"」 재질이 어떤 건지 알 수 있을까요?"]),"재입고":p=>pick(["「"+p+"」 품절됐던데 재입고 언제 되나요?","「"+p+"」 다시 들어오나요?"]),"배송 문의":p=>"「"+p+"」 주문한 지 3일째인데 배송이 아직이에요. 언제 오나요?","상품 불량":p=>pick(["「"+p+"」 받았는데 흠집이 있어요 ㅠㅠ","「"+p+"」 포장이 찌그러져서 왔어요. 교환되나요?"])};
const opener=tp=>{if(tp.t==="상품 요청"){lastProd="";return reqText()}if(PT[tp.t]){lastProd=prodName();return PT[tp.t](lastProd)}lastProd="";return csOpen(tp.t,pick(tp.o))};
const ASKP=/(어떤|무슨|어느|무엇).{0,8}(상품|제품|굿즈|거|건|작품)|상품명|제품명|이름이/;
const FOLLOW=["그래서 해결은 되는 건가요?","좀 더 자세히 알려주세요.","아직 잘 모르겠어요."];
let S;const sync=()=>{try{S={rooms:[],lastSpawn:Date.now(),next:ri(60,120)*MIN,seq:0,stats:{done:0,left:0},...JSON.parse(localStorage.getItem(K)||"{}")}}catch{S={rooms:[],lastSpawn:Date.now(),next:5*MIN,seq:0,stats:{done:0,left:0}}}};sync();
const save=()=>{try{S.rooms=S.rooms.slice(-40);localStorage.setItem(K,JSON.stringify(S))}catch{}},rep=d=>localStorage.setItem(REP,String(Number(localStorage.getItem(REP)||0)+d));
export function csSpawn({name,topic,text,persona}){sync();const tp=TOPICS.find(x=>x.t===topic)||TOPICS[0],now=Date.now();if(S.rooms.filter(r=>r.status==="open").length>=2)return false;S.rooms.push({id:"c"+now+(S.seq++),name:(name||pick(NAMES))+" 고객님",topic:tp.t,msgs:[{from:"c",t:text||opener(tp),at:now}],mood:ri(...tp.m),round:0,wait:true,react:0,status:"open",lastAt:now,at:now,persona:persona||"normal",qleft:persona==="chatty"?ri(2,4):0});save();csStaff().length||notify("CS","새 실시간 문의 1건이 도착했어요","cs","");return true}
const topicOf=r=>TOPICS.find(x=>x.t===r.topic)||TOPICS[0];
export const csStaff=()=>staffView().filter(e=>e.role==="고객응대");
export const csState=()=>{sync();return{rooms:[...S.rooms].sort((a,b)=>(b.status==="open")-(a.status==="open")||b.lastAt-a.lastAt),stats:S.stats}};
// 후속 질문(2턴 이후)에 쓰는 선택지
const FU=[["더 도와드릴게요",22,"혹시 더 궁금한 점이 있으면 편하게 말씀해 주세요. 끝까지 도와드릴게요!"],["쉽게 다시 설명",15,"조금 더 쉽게 다시 설명드릴게요. 말씀해 주신 내용은 확인했고, 문제없이 처리될 예정이에요."],["귀찮은 티",-26,"아까 말씀드렸잖아요."]];
// 미연시처럼 "이게 호감도가 오른다고?" 싶은 그럴듯한 선택지들(함정 포함)
const EX={"배송 문의":[["일단 기다리세요",-12,"택배는 원래 좀 걸려요. 조금만 더 기다려 보세요."],["송장 먼저 확인",26,"지금 바로 송장 확인해서 현재 위치를 알려 드릴게요! 늦어져서 죄송해요."],["쿠폰 드릴게요",18,"늦어서 죄송해요. 다음 주문에 쓰실 수 있는 쿠폰을 챙겨 드릴게요. 배송도 최대한 서둘러 볼게요!"]],
"취소·환불":[["수수료 강조",-14,"환불하시면 수수료가 있어요. 정말 하실 거예요?"],["이유 먼저 공감",28,"아쉬우셨겠어요. 환불도 교환도 편하신 쪽으로 도와드릴게요."],["다른 혜택 제안",6,"환불 대신 다른 상품에 쓸 수 있는 쿠폰으로 드릴 수도 있어요. 어떠세요?"]],
"상품 불량":[["사진부터 요청",26,"불편 드려 죄송해요. 사진 한 장만 보내 주시면 바로 교환 진행할게요."],["고객 부주의 의심",-38,"혹시 받으신 뒤에 생긴 건 아닐까요?"],["보상 먼저",20,"정말 죄송해요. 교환 외에 소정의 적립금도 챙겨 드릴게요!"]],
"재입고":[["무조건 들어와요",-8,"다음 주에 무조건 들어와요! 걱정 마세요."],["입고 요청 올릴게요",27,"담당자에게 입고 요청을 올려 둘게요. 소식 생기면 가장 먼저 알려 드릴게요!"],["비슷한 상품 추천",14,"그 상품은 일정이 미정이에요. 대신 분위기가 비슷한 상품을 추천해 드려도 될까요?"]],
"쿠폰·포인트":[["약관 읽어보세요",-18,"쿠폰 사용 조건은 약관에 있어요. 한번 읽어 보세요."],["직접 확인해 드려요",28,"제가 직접 확인해 볼게요. 쿠폰 이름만 알려 주시면 바로 찾아 드릴게요!"],["수동 지급",16,"확인이 어렵다면 제가 적립금으로 바로 보상해 드릴게요."]],
"진상 고객":[["감정 먼저 공감",32,"많이 불편하셨죠. 그 마음 충분히 이해해요. 제가 할 수 있는 선에서 최선을 다해 볼게요."],["똑같이 화내기",-45,"저한테 그렇게 말씀하시면 곤란해요."],["작은 서비스",14,"가격은 어렵지만 작은 사은품 하나 챙겨 드릴게요. 오늘만 특별히요!"]],
"상품 요청":[["담당자 전달",28,"좋은 제안 감사해요! 담당자에게 정확한 상품명으로 전달해 두겠습니다. 입고되면 알려 드릴게요."],["수요 부족이라 어려움",-10,"그건 수요가 적어서 어려울 것 같아요."],["설문 올릴게요",18,"다른 분들 의견도 궁금하니 설문을 올려 볼게요. 투표가 많으면 입고 검토할게요!"]],
"소재 문의":[["성분 확인 약속",30,"알레르기가 있으시다니 꼼꼼히 확인할게요. 소재 표기와 성분을 바로 찾아서 알려 드릴게요."],["대충 안전해요",-30,"아마 괜찮을 거예요. 보통 문제없어요."],["제조사 문의",20,"제조사에 정확한 소재를 한 번 더 확인해서 알려 드릴게요. 잠시만요!"]]};
const GP=[["공감 먼저",24,"그러셨군요, 얼마나 답답하셨을지 이해해요. 제가 끝까지 챙겨 드릴게요."],["이름 불러 인사",14,"안녕하세요 고객님! 문의 주셔서 정말 감사해요. 천천히 하나씩 도와드릴게요."],["바로 확인할게요",22,"지금 바로 확인해 보고 결과를 알려 드릴게요. 잠깐만 기다려 주세요!"],["제 담당 아니에요",-32,"그건 제 담당이 아니라서 잘 모르겠어요."],["읽고 잠수",-24,"네 확인했습니다."],["ㅎㅎ 괜찮죠?",-16,"그 정도는 괜찮지 않을까요 ㅎㅎ"],["감사 인사만",8,"소중한 문의 감사합니다. 좋은 하루 보내세요!"]];
// 질문 주제 + 대화 진행(턴)에 따라 선택지가 달라짐: 큰 풀에서 6개를 섞어 뽑고, 좋은 답이 하나는 꼭 들어감
// 손님이 방금 한 말의 키워드에 맞는 답변(상품명 {p} 포함)을 우선 보여 줌
const KW=[[/알레르기/,[["알레르기 걱정 공감",32,"알레르기가 있으시다니 걱정되셨겠어요. {p}의 소재와 성분을 확인해서 정확히 알려 드릴게요."],["성분표 확인",26,"상세 페이지의 소재 항목과 제조사 성분표를 같이 확인해서 안심하고 쓰실 수 있는지 말씀드릴게요."]]],
[/재질|소재/,[["소재 바로 안내",28,"{p}의 소재는 상품 상세의 소재 항목에서 볼 수 있어요. 지금 확인해서 정확히 말씀드릴게요!"]]],
[/3일째|배송|택배|언제 오/,[["기다린 시간 공감",30,"벌써 기다리신 시간이 길었네요, 정말 죄송해요. {p} 배송 상태를 바로 확인해 드릴게요."],["송장 번호 안내",26,"{p} 송장 번호를 찾아서 지금 위치를 알려 드릴게요!"]]],
[/흠집|긁|파손/,[["흠집 사진 요청",32,"{p}에 흠집이 있었다니 속상하셨겠어요. 흠집 부분 사진 한 장만 보내 주시면 새 상품으로 교환해 드릴게요."]]],
[/찌그러|포장/,[["포장 파손 사과",32,"포장이 찌그러져 도착했다니 죄송해요. {p} 상태를 사진으로 확인하고 바로 교환해 드릴게요."]]],
[/단순 변심|주문 취소|취소하고/,[["취소 절차 안내",30,"주문내역에서 '주문취소'를 눌러 주시면 돼요. 배송 전이라면 바로 처리돼요."],["변심 환불 비용 안내",22,"단순 변심 환불은 배송비 3천원이 들어요. 그래도 도와드릴게요."]]],
[/사이즈|커서|작아/,[["사이즈 교환 제안",30,"사이즈가 안 맞으셨군요. 환불 말고 원하는 걸로 교환도 가능해요."]]],
[/품절|재입고|다시 들어/,[["재입고 알림 신청",30,"{p}는 상품 페이지에서 재입고 알림을 신청해 두시면 입고되자마자 알려 드려요!"],["입고 요청 전달",24,"{p} 재입고 요청이 있다고 담당자에게 전달해 둘게요."]]],
[/쿠폰/,[["쿠폰 조건 확인",30,"쿠폰은 최소 주문 금액과 기간 조건이 있어요. 어떤 쿠폰인지 이름 알려 주시면 확인해 드릴게요."]]],
[/적립금|포인트/,[["적립 시점 안내",30,"적립금은 배송 완료 후 며칠 뒤에 들어와요. 주문번호 알려 주시면 확인해 드릴게요."]]],
[/깎아|비싸/,[["가격 이유 설명",26,"부담되셨군요. 정품이라 이 가격이에요. 대신 쓰실 수 있는 쿠폰과 혜택은 안내해 드릴게요."]]],
[/입고|들여|파나요|굿즈/,[["입고 검토 약속",30,"말씀해 주신 상품 입고를 검토해 볼게요. 결과 나오면 꼭 알려 드릴게요!"],["수요 확인 후 연락",22,"다른 고객님들 수요도 확인해 보고 입고되면 가장 먼저 알려 드릴게요."]]]];
const choiceSet=r=>{const lastC=[...(r.msgs||[])].reverse().find(m=>m.from==="c")?.t||"",fx=r.prod?[["상품명 확인",20,"{p} 맞으실까요? 확인하고 바로 도와드릴게요."]]:[],ctx=[...KW.filter(k=>k[0].test(lastC)).flatMap(k=>k[1]),...fx],pool=[...topicOf(r).r,...(EX[r.topic]||[]),...GP,...(r.round>=1?FU:[])].filter(x=>!ctx.some(c=>c[0]===x[0]));let h=[...String(r.id)].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7)+(r.round||0)*977+(r.msgs?.length||0)*131;const rnd=()=>(h=(h*1103515245+12345)>>>0)/4294967296,sh=l=>l.map(x=>[rnd(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]),a=[...sh(ctx).slice(0,3),...sh(pool)].slice(0,6);if(!a.some(x=>x[1]>=26)){a[5]=[...pool,...ctx].sort((x,y)=>y[1]-x[1])[0]}const pn=r.prod||"해당 상품";return sh(a).map(x=>[x[0],x[1],x[2].replace(/\{p\}/g,"「"+pn+"」")])};
// 미연시처럼 고르는 답변 선택지: 이름 + 답변 앞부분 미리보기, 순서는 방마다 섞임
export const csChoices=id=>{sync();const r=S.rooms.find(x=>x.id===id);return r?choiceSet(r).map(x=>({l:x[0],p:""})):[]};
function reply(r,label,text,by){const tp=topicOf(r),q=choiceSet(r).find(x=>x[0]===label)||(label&&tp.r.find(x=>x[0]===label));let d=q?q[1]:(text.trim().length>=12?12:-10);
 r.msgs.push({from:"me",t:q?q[2]:text.trim(),at:Date.now(),by});if(!q&&r.prod&&ASKP.test(text)){r.askProd=1;d=8}r.mood+=d;r.wait=false;r.react=Date.now()+ri(2,5)*1e3;r.lastAt=Date.now()}
export function csReply(id,label,text){sync();const r=S.rooms.find(x=>x.id===id);if(!r||r.status!=="open"||!r.wait)return"";if(!label&&!(text||"").trim())return"내용을 입력해 주세요";reply(r,label,text||"",label?"":"직접");save();return"보냈어요"}
// 자동응답 버튼(배송/재입고/소재/제안검토)으로 답하기: 주제와 맞으면 크게 +, 엉뚱하면 -
const REL={exch:["상품 불량","취소·환불"],cancel:["취소·환불"],ship:["배송 문의"],rs1:["재입고"],rs0:["재입고"],mat:["소재 문의"],sug:["상품 요청"]};
export function csAuto(id,key,text){sync();const r=S.rooms.find(x=>x.id===id);if(!r||r.status!=="open"||!r.wait||!text)return"";
 const d=(REL[key]||[]).includes(r.topic)?34:r.topic==="진상 고객"?8:-8;
 r.msgs.push({from:"me",t:text,at:Date.now(),by:"직접"});r.mood+=d;r.wait=false;r.nudge=0;r.react=Date.now()+ri(2,5)*1e3;r.lastAt=Date.now();save();return d>0?"보냈어요":"보냈어요 (질문과 조금 달라요)"}
// 손님 말: Gemini 키가 있으면 대화 흐름에 맞춰 AI가 쓰고, 없거나 실패하면 준비된 문장을 씀
const THANKS=["감사합니다! 덕분에 해결됐어요!","친절하게 답해주셔서 고마워요 :)","오 이해됐어요! 자세히 알려주셔서 감사해요.","넵 알겠습니다~ 도움 많이 됐어요!","이렇게 꼼꼼히 답해주시다니 감동이에요 ㅠㅠ 고마워요!","아하 그렇군요. 궁금한 게 다 풀렸어요, 감사합니다.","답변 빨라서 좋네요. 앞으로도 여기서 살게요!","알겠어요, 설명 감사합니다. 좋은 하루 되세요!"],
 LEAVE=["됐어요. 다신 안 올게요.","이 가게 별로네요 ㅡㅡ","답이 너무 성의 없네요… 다른 데서 살게요.","실망이에요. 후기에도 남길게요.","하… 그냥 나갈게요."];
async function aiLine(r,kind){let ks=[];try{ks=JSON.parse(localStorage.getItem("shoppingmall_gemini_api_keys"))||[]}catch{}if(!ks.length)return null;
 const talk=r.msgs.slice(-8).map(m=>(m.from==="me"?"[상점] ":"[고객] ")+m.t).join("\n"),goal={thanks:"상점의 답변에 만족해 감사 인사를 하며 대화를 마무리한다. 어떤 점이 좋았는지 구체적으로 한 가지 언급한다.",follow:"상점의 답변을 읽고도 궁금한 게 남아 같은 주제로 자연스럽게 한 가지를 더 묻는다.",leave:"답변이 성의 없거나 도움이 안 돼 실망해서 대화를 끝낸다. 이유를 구체적으로 말한다.",jerk:"진상 손님이라 답변에 만족하지 않고 더 따지거나 무리한 요구를 한다. 욕설은 쓰지 않는다."}[kind];
 const prompt="너는 굿즈 쇼핑몰 고객센터 채팅의 손님이야. 주제: "+r.topic+" / 손님 성격: "+(r.persona==="jerk"?"까다로운 진상":r.persona==="chatty"?"질문이 많은 수다쟁이":"평범한 손님")+"\n지금까지 대화:\n"+talk+"\n\n할 일: "+goal+"\n말투는 매번 다르게(존댓말/반말 섞기, 이모티콘이나 ㅎㅎ·ㅠㅠ 가끔), 1~2문장 90자 이내. JSON만 반환: {\"text\":\"...\"}";
 try{const c=new AbortController(),t=setTimeout(()=>c.abort(),7000),res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",signal:c.signal,headers:{"Content-Type":"application/json","x-goog-api-key":ks[0]},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:.9,maxOutputTokens:120}})});clearTimeout(t);if(!res.ok)return null;
  const o=JSON.parse((await res.json()).candidates?.[0]?.content?.parts?.[0]?.text||"{}");return String(o.text||"").trim().slice(0,160)||null}catch{return null}}
// 손님 메시지를 붙임(AI 문장 대기 중에는 "…" 표시). 대기 중 상태가 바뀌어도 방 id로 다시 찾아서 안전하게 추가
const isBusy=r=>r.busy&&Date.now()-r.busy<10000;
function custSay(r,kind,fb,after){const id=r.id,add=t=>{sync();const q=S.rooms.find(x=>x.id===id);if(!q)return;q.msgs.push({from:"c",t,at:Date.now()});q.busy=0;q.lastAt=Date.now();after&&after(q);save()};
 r.busy=Date.now();aiLine(r,kind).then(t=>add(t||fb)).catch(()=>add(fb))}
// 상품 요청함: "이 제품 있었으면 좋겠어요" 채팅을 모아 두고, 입고했으면 사장이 체크한다
function reqSync(){let ch=false;S.reqs=S.reqs||[];for(const r of S.rooms)if(r.topic==="상품 요청"&&!S.reqs.some(q=>q.id===r.id)){S.reqs.push({id:r.id,name:r.name,text:r.msgs[0]?.t||"",at:r.at||Date.now(),done:false});ch=true}if(ch){S.reqs=S.reqs.slice(-200);save()}}
export const csReqs=()=>{sync();reqSync();return S.reqs.slice().reverse()};
export function csReqDone(id,v){sync();reqSync();const q=S.reqs.find(x=>x.id===id);if(q){q.done=!!v;save()}}
export function csTick(){sync();reqSync();const now=Date.now();let ch=false,fresh=0,fol=0;
 let n=0;while(now-S.lastSpawn>=S.next&&n++<1&&S.rooms.filter(r=>r.status==="open").length<2){S.lastSpawn=Math.min(now,S.lastSpawn+S.next);S.next=ri(60,120)*MIN;const pr=Math.random(),persona=pr<.12?"jerk":pr<.3?"chatty":"normal",tp=persona==="jerk"?TOPICS.find(x=>x.t==="진상 고객"):pick(TOPICS.filter(x=>x.t!=="진상 고객"));const op=opener(tp);S.rooms.push({id:"c"+Date.now()+(S.seq++),name:pick(NAMES)+" 고객님",topic:tp.t,prod:lastProd,msgs:[{from:"c",t:op,at:now}],mood:ri(...tp.m),round:0,wait:true,react:0,status:"open",lastAt:now,at:now,persona,qleft:persona==="chatty"?ri(2,4):0});ch=true;fresh++}
 const staff=csStaff();let cap=staff.reduce((s,e)=>s+1+Math.floor(e.skill/50),0);
 for(const r of S.rooms){if(r.status!=="open"||isBusy(r))continue;
  if(r.wait){if(now-r.lastAt>WAIT){r.status="left";r.msgs.push({from:"c",t:"계속 답이 없어서 나갈게요. 다른 데서 살게요.",at:now});S.stats.left++;rep(-1);ch=true}
   else if(r.persona==="jerk"&&cap<=0&&(r.nudge||0)<3&&now-(r.nudgeAt||r.lastAt)>3*MIN){r.msgs.push({from:"c",t:pick(NUDGE),at:now});r.nudge=(r.nudge||0)+1;r.nudgeAt=now;r.mood-=6;fol++;ch=true}
   else if(cap>0&&now-r.lastAt>90e3){const e=pick(staff),good=Math.random()<.1+e.skill/100*.88,rs=[...topicOf(r).r].sort((a,b)=>b[1]-a[1]),q=good?rs[0]:rs[rs.length-1];reply(r,q[0],"",e.name);cap--;ch=true}}
  else if(now>=r.react){r.round++;r.nudge=0;r.nudgeAt=0;
   if(r.askProd){r.askProd=0;r.round--;custSay(r,"follow",pick(["아 「"+r.prod+"」이요!","「"+r.prod+"」 얘기예요~","「"+r.prod+"」 말하는 거예요! 이거요."]),q=>{q.wait=true});fol++;r.lastAt=now;ch=true;continue}
   if(r.persona==="jerk"&&r.mood<70){if(r.round>=4){r.msgs.push({from:"c",t:pick(["됐고, 후기 테러할 테니까 알아서 하세요.","이 가게 신고할 거예요. 두고 보세요."]),at:now});r.status="left";S.stats.left++;rep(-2)}else{r.mood-=8;r.topic="진상 고객";custSay(r,"jerk",pick(JERK),q=>{q.wait=true});fol++}r.lastAt=now;ch=true;continue}
   if(r.persona==="chatty"&&r.qleft>0&&r.mood>=45){r.qleft--;const t2=pick(TOPICS.filter(x=>x.t!=="진상 고객"&&x.t!==r.topic));r.topic=t2.t;r.mood=ri(...t2.m);const op2=opener(t2);r.prod=lastProd;custSay(r,"follow",pick(["아 감사해요! 그리고 하나만 더 물어볼게요.","네네, 근데 궁금한 게 또 있어요!","아 그리고요, 이것도요."])+" "+op2,q=>{q.wait=true});fol++;r.lastAt=now;ch=true;continue}
   if(r.mood>=70||(r.round>=2&&r.mood>=55)){custSay(r,"thanks",pick(THANKS));r.status="done";S.stats.done++;rep(.5)}
   else if(r.round>=2){custSay(r,"leave",pick(LEAVE));r.status="left";S.stats.left++;rep(-1)}
   else{custSay(r,"follow",csFollow(),q=>{q.wait=true});fol++}r.lastAt=now;ch=true}}
 if(!staff.length){if(fresh)notify("CS","새 실시간 문의 "+fresh+"건이 도착했어요","cs","");if(fol)notify("CS","고객이 답변을 기다리고 있어요 ("+fol+"건)","cs","");}if(ch)save();return ch}

// 게시판 문의/판매 제안이 새로 오면 알림 (처음 한 번은 기존 것을 기록만 해서 알림이 쏟아지지 않게)
export function csInbox(rows){return; /* 문의는 채팅으로 통합되어 게시판 알림 중단 */try{const K2="object_cs_seen",un=(rows||[]).filter(r=>r.type==="offer"?(!r.status||["미답변","미확인"].includes(r.status)):r.type!=="review"&&r.status!=="답변 완료"),seen=JSON.parse(localStorage.getItem(K2)||"null"),ids=un.map(r=>String(r.id));
 if(seen){const q=un.filter(r=>!seen.includes(String(r.id))),o=q.filter(r=>r.type==="offer").length,n=q.length-o;if(o||n)localStorage.setItem("object_cs_tab",n?"inq":"off");if(n)notify("CS","새 문의 "+n+"건이 도착했어요","cs","");if(o)notify("CS","새 판매 제안 "+o+"건이 도착했어요","cs","")}
 localStorage.setItem(K2,JSON.stringify(ids.slice(-300)))}catch{}}
