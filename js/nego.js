// 공급처 협상 로직 (화면 없음): 메신저 앱에서 쓴다.
const money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
export const NEGO_TRIES=3,NEGO_REST=30*60000,DEAL_TIME=3600000,EXCL_TIME=6*3600000,LOG_MAX=60;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const YES=/^(좋|네|응|수락|콜|오케이|ok|ㅇㅋ|그래요|그럼요|해요)/i,NO=/^(싫|아니|거절|안할|안 할|취소|패스)/;
const SMALLTALK=["네, 말씀하세요.","요즘 물량이 들쭉날쭉해서 정신없네요.","가격은 숫자로 제안 주시면 검토해 볼게요. 예: 7000원 / 15%","거래를 꾸준히 하시면 조건도 생각해 볼게요."];
const SCENES=[["기분 좋은 날",.2,"어서 오세요! 오늘 기분이 좋네요"],["월말 실적 마감",.25,"마침 잘 오셨어요. 이번 달 실적이 좀 모자라서요..."],["창고 정리 중",.2,"창고 비우는 중이라 정신이 없네요. 많이 가져가실래요?"],["평범한 날",0,"안녕하세요, 무엇을 도와드릴까요?"],["바쁜 시간",-.1,"지금 좀 바빠서요. 용건만 짧게 부탁드려요."],["까칠한 담당자",-.2,"네. 말씀하세요. 가격표는 보셨죠?"],["신입 담당자",.1,"안, 안녕하세요! 제가 들어온 지 얼마 안 돼서요..."],["원자재값 인상",-.25,"요즘 원가가 올라서 저희도 힘들어요."]];
export function sceneOf(r){let h=0;for(const c of String(r.id)+Math.floor(Date.now()/NEGO_REST))h=(h*31+c.charCodeAt(0))>>>0;return SCENES[h%SCENES.length]}
export const activeDeal=r=>r.nego?.deal&&r.nego.deal.until>Date.now()&&r.nego.deal.until-Date.now()<=EXCL_TIME?r.nego.deal:null;
export function negoOf(r){const n0=r.nego||{},now=Date.now(),n=n0.resetAt-now>NEGO_REST?{...n0,resetAt:1}:n0,cool=!!n.resetAt&&n.resetAt>now&&n.resetAt-now<=NEGO_REST;const left=cool?0:(n.resetAt&&n.resetAt<=now?NEGO_TRIES:(n.left??NEGO_TRIES));return{left,cool,resetAt:n.resetAt||0,deal:activeDeal(r),log:n.log||[],rel:Number(n.rel||0),deals:Number(n.deals||0),pending:n.pending||null}}
function parseOffer(text){const m=text.replace(/,/g,"").match(/(\d+(?:\.\d+)?)\s*(원|%|퍼)?/);if(!m)return null;const n=Number(m[1]);if(m[2]==="%"||m[2]==="퍼")return{pct:n};if(m[2]==="원"||n>=100)return{price:Math.round(n)};return{pct:n}}
export function negoStep(r,text){
 const n=negoOf(r),t=String(text||"").trim();if(!t)return{};
 if(n.pending?.type==="offer"&&!(t.length<=12&&(YES.test(t)||NO.test(t))))return{err:"오퍼에는 수락 또는 거절만 할 수 있어요."};
 if(n.cool&&!n.pending)return{err:"협상 기회를 모두 썼어요. 잠시 후 다시 얘기해 주세요."};
 {
  const cost=Number(r.currentCost||0),now=Date.now(),short=t.length<=12;
  const add=[{who:"me",text:t}],say=s=>add.push({who:"seller",text:s});
  let rowPatch,left=n.left,rel=n.rel,deal=n.deal,pending=n.pending,resetAt=n.resetAt;
  if(pending&&short&&YES.test(t)){
   if(pending.type==="offer"){deal={price:pending.price,min:pending.min||1,bonus:0,until:now+DEAL_TIME};rowPatch={status:"available",currentCost:pending.price,availableQty:pending.qty,minOrder:pending.min||1}}
   if(pending.type==="counter")deal={price:pending.price,min:1,bonus:0,until:now+DEAL_TIME};
   if(pending.type==="exclusive")deal={price:Math.round(cost*(1+pending.pct/100)),min:10,bonus:2,until:now+EXCL_TIME,exclusive:true};
   if(pending.type==="bonus")deal={price:cost,min:1,bonus:pending.bonus,until:now+DEAL_TIME};
   rel=Math.min(100,rel+3);pending=null;say(pick(["좋아요, 거래 확정이에요!","그럼 그렇게 해요. 주문 넣어 주세요."]));
  }else if(pending&&short&&NO.test(t)){pending=null;say(pick(["알겠어요. 없던 얘기로 해요.","그럼 다음 기회에요."]))}
  else{
   const offer=parseOffer(t)||(/깎|할인|싸게|인하|네고|저렴|비싸/.test(t)?{pct:5}:null),wantsStock=/재고|더 주|얹|덤|추가로|더 줘/.test(t),wantsExcl=/독점|전속|단독/.test(t);
   if(!offer&&!wantsStock&&!wantsExcl){say(pick(SMALLTALK))}
   else{
    if(n.cool)return{err:"협상 기회를 모두 썼어요. 잠시 후 다시 얘기해 주세요."};
    left--;add.push({who:"sys",text:"제안 기회 "+Math.max(0,left)+"번 남음"});
    const mood=sceneOf(r)[1],relBoost=rel/200;
    if(wantsExcl&&!offer&&!wantsStock){
     if(rel>=40&&Math.random()<rel/100){pending={type:"exclusive",pct:-8};say("독점으로 가시겠어요? 대신 최소 10개 이상, 개당 8% 싸게 드릴게요. 좋으면 '좋아요'라고 해주세요.")}
     else say(pick(["독점은 아직 거래가 더 쌓여야 가능해요.","지금 관계로는 어렵겠어요. 거래 먼저 해봐요."]));
    }else if(wantsStock&&!offer){
     if(Math.random()<.15+rel/120+mood){
      if(Math.random()<.5){const bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/20)));deal={price:deal?.price??cost,min:1,bonus,until:now+DEAL_TIME};say(pick(["재고 "+bonus+"개 얹어드릴게요!","창고에 남은 거 "+bonus+"개 챙겨드릴게요."]))}
      else{const pct=5+Math.floor(Math.random()*(rel/10+5)),base=deal?.until>now?Number(deal.price):cost,nextPrice=Math.max(1,Math.round(base*(1-pct/100)));deal={price:nextPrice,min:1,bonus:0,until:now+DEAL_TIME};say(pick(["기존 협상가 "+money(base)+"에서 추가로 "+pct+"% 빼드릴게요!","에이, 기분이다! 기존 가격에서 "+pct+"% 더 깎아 "+money(nextPrice)+"에 드릴게요."]))}
     }else say(pick(["재고는 지금 빠듯해요.","그건 조금 어렵겠어요."]));
    }else{
     const base=deal?.until>now?Number(deal.price):cost,offerPrice=offer.price??Math.round(base*(1-offer.pct/100)),ratio=cost?offerPrice/cost:1;
     if(offerPrice<Math.round(base*.9)){
      const counter=Math.max(1,Math.round(base*.9));
      pending={type:"counter",price:counter};
      say("에이, 너무 깎으셨네. 기분 나빠요 그냥 기존 협상가에서 10% 할인한 "+money(counter)+"원으로 하죠. 괜찮으면 '좋아요'라고 해주세요.");
     }else{
     const chance=Math.min(.95,Math.max(.03,.9-(1-ratio)*4+relBoost+mood+(Math.random()*.2-.1)));
     if(Math.random()<chance){
      let price=offerPrice,bonus=0;
      if(rel>=30&&Math.random()<rel/150)bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/25)));
      let big=false;if(Math.random()<rel/300){price=Math.round(price*.93);big=true}
      deal={price,min:1,bonus,until:now+DEAL_TIME};rel=Math.min(100,rel+2);
      say(pick(["좋아요, "+money(price)+"에 드릴게요!","그 가격 괜찮네요. 거래 가능해요."])+(bonus?" 덤 "+bonus+"개도 얹어드릴게요.":"")+(big?" 사장님이 7% 더 빼주셨어요!":""));
      if(rel>=70&&Math.random()<.25){pending={type:"exclusive",pct:-8};say("혹시 독점으로 거래해 볼 생각 있어요? 좋으면 '좋아요'라고 해주세요.")}
     }else if(ratio<.75&&Math.random()<.25){left=0;resetAt=now+NEGO_REST;deal=null;rel=Math.max(0,rel-5);say("그 가격이면 얘기 끝이에요.")}
     else if(Math.random()<.4){const counter=Math.round((offerPrice+cost)/2);pending={type:"counter",price:counter};say("그럼 "+money(counter)+"는 어때요? 좋으면 '좋아요'라고 해주세요.")}
     else say(pick(["그 가격으로는 어렵겠어요.","저희도 남는 게 없어요.","윗선이 허락 안 할 거예요.","조금만 더 현실적으로 봐 주세요."]));
     }
    }
    if(left<=0&&!(resetAt>now)){resetAt=now+NEGO_REST;say("협상 기회를 모두 썼어요. 30분 뒤 다시 얘기해요.")}
   }
  }
  const nego={left:Math.max(0,left),resetAt,rel,deals:n.deals,deal,pending,log:[...n.log,...add].slice(-LOG_MAX)};
  return{nego,rowPatch};
 }
}
