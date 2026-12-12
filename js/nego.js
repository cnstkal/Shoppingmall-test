// 공급처 협상 로직 (화면 없음): 메신저 앱에서 쓴다.
const money=n=>Number(n||0).toLocaleString("ko-KR")+"원";
export const NEGO_TRIES=3,NEGO_REST=30*60000,DEAL_TIME=3600000,EXCL_TIME=6*3600000,LOG_MAX=60;
import {sup} from "./talkpool.js";
const pick=a=>a[Math.floor(Math.random()*a.length)],HINT="수락하려면 '좋아요', 거절은 '싫어요'라고 답하세요",INTER=["(전화벨이 울린다) 잠시만요… 네, 네. 아, 죄송해요 계속해요.","(옆에서 누가 부른다) 잠깐만요! …네, 말씀하세요.","(키보드 소리) 아 잠깐 재고 확인 좀 하고요.","(한숨) 오늘 정말 정신없네요.","(커피를 마시며) 네, 계속하세요.","(종이 넘기는 소리) 음, 장부 좀 볼게요.","(멀리서 택배 소리) 아 출고 중이라 시끄럽네요."];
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
  if(Math.random()<.1)add.push({who:"seller",text:pick(INTER)});
  let rowPatch,left=n.left,rel=n.rel,deal=n.deal,pending=n.pending,resetAt=n.resetAt;
  if(pending&&short&&YES.test(t)){
   if(pending.type==="offer"){deal={price:pending.price,min:pending.min||1,bonus:0,until:now+DEAL_TIME};rowPatch={status:"available",currentCost:pending.price,availableQty:pending.qty,minOrder:pending.min||1}}
   if(pending.type==="counter")deal={price:pending.price,min:1,bonus:0,until:now+DEAL_TIME};
   if(pending.type==="exclusive")deal={price:Math.round(cost*(1+pending.pct/100)),min:10,bonus:2,until:now+EXCL_TIME,exclusive:true};
   if(pending.type==="bonus")deal={price:cost,min:1,bonus:pending.bonus,until:now+DEAL_TIME};
   rel=Math.min(100,rel+3);pending=null;say(sup("yes",r));
  }else if(pending&&short&&NO.test(t)){pending=null;say(sup("nop",r))}
  else{
   const offer=parseOffer(t)||(/깎|할인|싸게|인하|네고|저렴|비싸/.test(t)?{pct:5}:null),wantsStock=/재고|더 주|얹|덤|추가로|더 줘/.test(t),wantsExcl=/독점|전속|단독/.test(t);
   if(!offer&&!wantsStock&&!wantsExcl){say(sup("st",r))}
   else{
    if(n.cool)return{err:"협상 기회를 모두 썼어요. 잠시 후 다시 얘기해 주세요."};
    left--;add.push({who:"sys",text:"제안 기회 "+Math.max(0,left)+"번 남음"});
    const mood=sceneOf(r)[1],relBoost=rel/200;
    if(wantsExcl&&!offer&&!wantsStock){
     if(rel>=40&&Math.random()<rel/100){pending={type:"exclusive",pct:-8};say(sup("ex1",r));add.push({who:"sys",text:HINT})}
     else say(sup("ex0",r));
    }else if(wantsStock&&!offer){
     if(Math.random()<.15+rel/120+mood){
      if(Math.random()<.5){const bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/20)));deal={price:deal?.price??cost,min:1,bonus,until:now+DEAL_TIME};say(sup("bon",r,{b:bonus}))}
      else{const pct=5+Math.floor(Math.random()*(rel/10+5)),base=deal?.until>now?Number(deal.price):cost,nextPrice=Math.max(1,Math.round(base*(1-pct/100)));deal={price:nextPrice,min:1,bonus:0,until:now+DEAL_TIME};say(sup("dis",r,{base:money(base),pct,p:money(nextPrice)}))}
     }else say(sup("stk",r));
    }else{
     const base=deal?.until>now?Number(deal.price):cost,offerPrice=offer.price??Math.round(base*(1-offer.pct/100)),ratio=cost?offerPrice/cost:1;
     if(offerPrice<Math.round(base*.9)){
      const counter=Math.max(1,Math.round(base*.9));
      pending={type:"counter",price:counter};
      say(sup("ctr",r,{p:money(counter)}));add.push({who:"sys",text:HINT});
     }else{
     const chance=Math.min(.95,Math.max(.03,.9-(1-ratio)*4+relBoost+mood+(Math.random()*.2-.1)));
     if(Math.random()<chance){
      let price=offerPrice,bonus=0;
      if(rel>=30&&Math.random()<rel/150)bonus=1+Math.floor(Math.random()*(2+Math.floor(rel/25)));
      let big=false;if(Math.random()<rel/300){price=Math.round(price*.93);big=true}
      if(!big&&Math.random()<.07){price=Math.round(price*.96);say(sup("mood",r,{p:money(price)}))}deal={price,min:1,bonus,until:now+DEAL_TIME};rel=Math.min(100,rel+2);
      say(sup("ok",r,{p:money(price)})+(bonus?" 덤 "+bonus+"개도 얹어드릴게요.":"")+(big?" 사장님이 7% 더 빼주셨어요!":""));
      if(rel>=70&&Math.random()<.25){pending={type:"exclusive",pct:-8};say(sup("ex1",r));add.push({who:"sys",text:HINT})}
     }else if(ratio<.75&&Math.random()<.25){left=0;resetAt=now+NEGO_REST;deal=null;rel=Math.max(0,rel-5);say(sup("end",r))}
     else if(Math.random()<.4){const counter=Math.round((offerPrice+cost)/2);pending={type:"counter",price:counter};say(sup("ctr",r,{p:money(counter)}));add.push({who:"sys",text:HINT})}
     else say(sup("no",r));
     }
    }
    if(left<=0&&!(resetAt>now)){resetAt=now+NEGO_REST;say(sup("rest",r))}
   }
  }
  const nego={left:Math.max(0,left),resetAt:resetAt>now?resetAt:0,rel,deals:n.deals,deal,pending,log:[...n.log,...add].slice(-LOG_MAX)};
  return{nego,rowPatch};
 }
}
