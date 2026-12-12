// 창고관리 상태·규칙: 임대 창고(평수=보관 용량), 월세·초과 보관료, 확장, 이전(운송비), 월세 인상·재개발 이벤트. 이 기기(localStorage)에 저장.
import {cash,notify} from "./ops.js";
const K="object_wh_v1",D=864e5,MONTH=30*D,PER=35,money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",pick=a=>a[Math.floor(Math.random()*a.length)],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const def=()=>({loc:{name:"경기 광주 물류창고",pyeong:30,rate:40000,km:0},deposit:12e6,lastRent:Date.now(),lastDay:Date.now(),notice:null,log:[]});
let W;const sync=()=>{try{W={...def(),...JSON.parse(localStorage.getItem(K)||"{}")}}catch{W=def()}};sync();
const save=()=>{try{localStorage.setItem(K,JSON.stringify(W))}catch{}},say=t=>{W.log=[{at:Date.now(),t},...W.log].slice(0,30)};
export const cap=()=>W.loc.pyeong*PER,rent=()=>W.loc.pyeong*W.loc.rate;
export const usage=ps=>(ps||[]).reduce((s,p)=>s+(p.variantStock&&typeof p.variantStock==="object"?Object.values(p.variantStock).reduce((a,b)=>a+Number(b||0),0):Math.max(0,Number(p.stock)||0)),0);
export const whState=()=>{sync();return W};
export const EXPAND={py:10,build:1.5e6,dep:4e6};
export function whExpand(){sync();cash("expense",-(EXPAND.build+EXPAND.dep),"창고 확장 공사 "+money(EXPAND.build)+" + 추가 보증금 "+money(EXPAND.dep));W.loc.pyeong+=EXPAND.py;W.deposit+=EXPAND.dep;say("창고 +"+EXPAND.py+"평 확장 (월세 "+money(rent())+")");save();return"확장 완료! 이제 "+W.loc.pyeong+"평"}
export function whCands(){const N=["성남 하이테크 물류","인천 항만 창고","용인 첨단 물류센터","김포 신도시 창고","안성 대형 물류단지","부천 소형 풀필먼트"];return N.sort(()=>Math.random()-.5).slice(0,3).map(name=>({name,pyeong:Math.max(20,W.loc.pyeong+ri(-10,10)),rate:ri(28,55)*1000,km:ri(5,120)}))}
export const moveCost=(c,ps)=>Math.round(usage(ps)*(300+c.km*25)+5e5);
export function whMove(c,ps,forced){sync();const tc=Math.round(moveCost(c,ps)*(forced?1.5:1)),dep=c.pyeong*4e5;cash("expense",-tc,"창고 이전 운송비 · "+c.name+" ("+c.km+"km)");cash("manual",W.deposit,"기존 창고 보증금 반환");cash("expense",-dep,"새 창고 보증금 · "+c.name);
 if(forced){const loss=Math.round((ps||[]).reduce((s,p)=>s+Math.max(0,Number(p.stock)||0)*Number(p.cost||0),0)*.03);if(loss>0)cash("loss",-loss,"강제 이전 중 재고 파손 (3%)")}
 W.loc={name:c.name,pyeong:c.pyeong,rate:c.rate,km:c.km};W.deposit=dep;W.lastRent=Date.now();W.notice=null;say("창고 이전 → "+c.name+" · 운송비 "+money(tc));save();return c.name+"으로 이전했어요 (운송비 "+money(tc)+")"}
export function whAcceptHike(){sync();const n=W.notice;if(!n||n.type!=="hike")return"";W.loc.rate=n.rate;W.notice=null;say("월세 인상 수락 → "+money(rent()));save();return"월세 인상을 받아들였어요"}
export function whTick(ps){sync();const now=Date.now();let ch=false;
 let n=0;while(now-W.lastRent>=MONTH&&n++<3){W.lastRent+=MONTH;const over=Math.max(0,usage(ps)-cap()),fee=over*1500;cash("expense",-(rent()+fee),"창고 월세 "+money(rent())+(fee?" + 초과 보관료 "+money(fee)+" ("+over+"개 초과)":""));ch=true}
 const days=Math.min(3,Math.floor((now-W.lastDay)/D));
 if(days>=1){W.lastDay+=days*D;ch=true;for(let i=0;i<days;i++)if(!W.notice){const r=Math.random();
  if(r<.004){W.notice={type:"redev",why:"재개발 구역 지정으로 건물 철거 예정",until:now+30*D};notify("창고관리","⚠ 재개발로 30일 안에 창고를 옮겨야 해요","wh","")}
  else if(r<.03){W.notice={type:"hike",rate:Math.round(W.loc.rate*(1.08+Math.random()*.12)/100)*100,why:pick(["건물주 임대료 인상 통보","주변 시세 상승","건물 매각 후 새 건물주 조건 변경"]),until:now+7*D};notify("창고관리","월세 인상 통보가 왔어요","wh","")}}}
 const nt=W.notice;if(nt&&now>nt.until){if(nt.type==="hike"){W.loc.rate=nt.rate;W.notice=null;say("월세 인상 자동 적용 → "+money(rent()));ch=true}else{const c=whCands().sort((a,b)=>a.rate*a.pyeong-b.rate*b.pyeong)[0];whMove(c,ps,true);notify("창고관리","재개발 기한 초과로 강제 이전됐어요","wh","");ch=true}}
 if(ch)save();return ch}
