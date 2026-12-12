// 세금·회계: 분기 부가세와 연간 종합소득세를 계산하고, 직접 신고하거나 세무사에게 맡긴다. 상태는 이 기기(localStorage)에 저장한다.
import {cash,notify} from "./ops.js";
const K="object_tax_v1",D=864e5,MONTH=30*D,money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
let T;const sync=()=>{try{T={since:Date.now(),acct:null,paid:{},log:[],feeAt:0,...JSON.parse(localStorage.getItem(K)||"{}")}}catch{T={since:Date.now(),acct:null,paid:{},log:[],feeAt:0}}};sync();
const save=()=>{try{localStorage.setItem(K,JSON.stringify(T))}catch{}},say=t=>{T.log=[{at:Date.now(),t},...T.log].slice(0,30)};
export const taxInstalled=()=>localStorage.getItem("object_app_tax")==="1";
const ledger=()=>{try{return Object.values(JSON.parse(localStorage.getItem("object_cash_ledger_v1")||"{}").entries||{})}catch{return[]}};
const ts=o=>Number(o.createdAt)||Date.parse(o.createdAt)||0;
const okOrder=o=>!/취소|환불|실패/.test(String(o.status||"")+String(o.paymentStatus||""));
const sumIn=(orders,a,b)=>{const L=ledger();return{
 sales:orders.filter(o=>okOrder(o)&&ts(o)>=a&&ts(o)<b).reduce((s,o)=>s+Number(o.total||0),0)+L.filter(e=>e.type==="sale"&&e.at>=a&&e.at<b).reduce((s,e)=>s+Number(e.amount||0),0),
 purchases:L.filter(e=>e.type==="purchase"&&e.at>=a&&e.at<b).reduce((s,e)=>s-Number(e.amount||0),0),
 expenses:L.filter(e=>["expense","loss","accident","overhead","penalty","interest"].includes(e.type)&&e.at>=a&&e.at<b).reduce((s,e)=>s-Number(e.amount||0),0)}};
const qStart=(y,q)=>new Date(y,q*3,1).getTime();
const incomeTax=x=>{const B=[[14e6,.06],[50e6,.15],[88e6,.24],[150e6,.35],[300e6,.38],[500e6,.4],[1e9,.42],[Infinity,.45]];let t=0,p=0;for(const [m,r] of B){if(x>p)t+=(Math.min(x,m)-p)*r;p=m}return Math.round(Math.max(0,t))};
// 신고 대상 목록 (설치 이후 끝난 기간만)
export function taxItems(orders){sync();const now=Date.now(),out=[],y0=new Date(T.since).getFullYear(),y1=new Date().getFullYear();
 for(let y=y0-1;y<=y1;y++)for(let q=0;q<4;q++){const a=qStart(y,q),b=qStart(y,q+1);if(b<=T.since||a>now)continue;const due=b+25*D,id="vat-"+y+"Q"+(q+1),c=sumIn(orders,a,b),raw=Math.max(0,Math.round((c.sales-c.purchases)/11));
  out.push({id,kind:"부가세",label:y+"년 "+(q+1)+"분기",period:[a,b],due,raw,open:now<b,sales:c.sales,purchases:c.purchases})}
 for(let y=y0;y<=y1;y++){const a=new Date(y,0,1).getTime(),b=new Date(y+1,0,1).getTime();if(a>now)continue;const c=sumIn(orders,a,b),inc=c.sales-c.purchases-c.expenses;
  out.push({id:"inc-"+y,kind:"종합소득세",label:y+"년 소득",period:[a,b],due:new Date(y+1,4,31).getTime(),raw:incomeTax(inc),open:now<b,sales:c.sales,purchases:c.purchases,expenses:c.expenses,income:inc})}
 return out.map(i=>({...i,paid:T.paid[i.id]||null,late:!T.paid[i.id]&&!i.open&&now>i.due}))}
const saveRate=()=>T.acct?T.acct.skill/100*.08:0;
export const taxDue=i=>Math.round(i.raw*(1-saveRate()));
export function taxPay(id,orders){sync();const i=taxItems(orders).find(x=>x.id===id);if(!i||i.paid)return"";if(i.open)return"아직 기간이 끝나지 않았어요.";
 const base=taxDue(i),pen=Date.now()>i.due?Math.round(base*.2):0;cash("expense",-(base+pen),i.kind+" "+i.label+" 납부"+(pen?" (가산세 "+money(pen)+" 포함)":""));T.paid[id]={at:Date.now(),amount:base,pen};say(i.kind+" "+i.label+" 납부 "+money(base+pen));save();return i.kind+" "+money(base+pen)+" 납부 완료"+(pen?" (기한 경과 가산세 포함)":"")}
// 세무사는 기한 1주일 전에 알아서 신고·납부한다 (실력이 낮으면 가끔 실수해서 가산세)
export function taxTick(orders){sync();const now=Date.now();let ch=false;
 if(T.acct&&now-T.feeAt>=MONTH){T.feeAt=now;cash("expense",-T.acct.fee,"세무사 수수료 · "+T.acct.name);ch=true}
 if(T.acct)for(const i of taxItems(orders)){if(i.paid||i.open||now<i.due-7*D)continue;const base=taxDue(i),slip=Math.random()<(100-T.acct.skill)/500,pen=slip?Math.round(base*.1):0;
  cash("expense",-(base+pen),i.kind+" "+i.label+" 세무사 납부"+(pen?" (신고 실수로 가산세 "+money(pen)+")":""));T.paid[i.id]={at:now,amount:base,pen,by:T.acct.name};say(T.acct.name+" · "+i.kind+" "+i.label+" 신고·납부 "+money(base+pen));notify("세무회계",i.kind+" "+i.label+" 신고가 끝났어요"+(pen?" (실수로 가산세)":""),"tax","");ch=true}
 else for(const i of taxItems(orders)){if(i.paid||T.paid["n-"+i.id]||i.open||now<i.due-7*D)continue;T.paid["n-"+i.id]=1;notify("세무회계",i.kind+" "+i.label+" 신고 기한이 다가와요 ("+new Date(i.due).toLocaleDateString("ko-KR")+")","tax","");ch=true}
 if(ch)save();return ch}
export const acctState=()=>{sync();return{acct:T.acct,log:T.log}};
export function acctCands(){const n=["박세진 세무사","김도현 세무사","이수아 세무사","정하윤 세무사"];return n.sort(()=>Math.random()-.5).slice(0,3).map(name=>{const skill=20+Math.floor(Math.random()*75);return{name,skill,fee:Math.round((200000+skill*7000)/1e4)*1e4,tier:skill>=75?"경력 풍부":skill>=50?"보통":"신입"}})}
export function acctHire(c){sync();if(T.acct)return"이미 세무사가 있어요.";T.acct={name:c.name,skill:c.skill,fee:c.fee,since:Date.now()};T.feeAt=Date.now();say(c.name+" 선임 (월 "+money(c.fee)+")");save();return c.name+"님을 선임했어요"}
export function acctFire(){sync();if(!T.acct)return"";const n=T.acct.name;T.acct=null;say(n+" 해임");save();return n+"님을 해임했어요"}
export const taxSince=()=>{sync();return T.since};
export function taxInstall(){sync();localStorage.setItem("object_app_tax","1");T.since=T.since||Date.now();save()}

export function taxUnlock(rev){sync();if(!T.unlocked&&rev>=1e7){T.unlocked=true;save();notify("세무회계","세금·회계 앱 '세무회계'를 설치할 수 있어요","tax","")}}
