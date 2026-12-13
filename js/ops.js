import { ask } from "./dlg.js";
// 직원(고객응대·구매담당) + 팝업스토어. 상태는 이 기기(localStorage)에 저장한다. 관리자 화면에서만 돌아간다.
import {db} from "./firebase.js";
import {doc,updateDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const KS="object_staff_v1",KP="object_popup_v1",KQ="object_notif_queue",D=864e5,MONTH=30*D;
const MIN_WAGE=800000; // 게임용 기본 월급 (실제 최저임금 215만원보다 낮춰 부담을 줄임)
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const load=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k)||"{}")}}catch{return d}};
let ST,PO;
const sync=()=>{ST=load(KS,{staff:[],cands:[],log:[],lastDay:Date.now(),paid:0,jobs:[],unlocked:true,cases:[],taxNotified:false});ST.unlocked=true;PO=load(KP,{proposal:null,active:null,history:[],last:0,sales:0,store:null,sProposal:null,sLast:0})};
sync();
const perk=r=>ST.staff.filter(e=>e.role===r&&(e.morale??70)>=30).reduce((m,e)=>Math.max(m,Math.min(1.2,e.skill/100*(1+(e.rank||0)*.1)*(e.scoldUntil>Date.now()?1.15:1))),0);
const save=()=>{try{localStorage.setItem("object_perk_v1",JSON.stringify({mkt:perk("마케팅")}));localStorage.setItem(KS,JSON.stringify(ST));localStorage.setItem(KP,JSON.stringify(PO))}catch{}};
export const say=t=>{ST.log=[{at:Date.now(),t},...ST.log].slice(0,30)};
export const notify=(title,text,app="admin",hash="ops")=>{try{const q=JSON.parse(localStorage.getItem(KQ)||"[]");q.push({title,text,app,hash,at:Date.now()});localStorage.setItem(KQ,JSON.stringify(q.slice(-10)))}catch{}};
export const cash=(type,amount,note)=>{try{const K="object_cash_ledger_v1",L=JSON.parse(localStorage.getItem(K)||"null")||{settings:null,entries:{}};L.entries={...L.entries,["e_"+Date.now()+"_"+Math.random().toString(36).slice(2,6)]:{type,amount,note,at:Date.now()}};localStorage.setItem(K,JSON.stringify(L));localStorage.removeItem("object_cash_cache")}catch{}};
// 4대보험 사업주 부담분(근사): 국민연금 4.5 + 건강 3.545 + 장기요양 0.459 + 고용 1.15 + 산재 0.7
const INS=[["국민연금",4.5],["건강보험",3.545],["장기요양",.459],["고용보험",1.15],["산재보험",.7]],insRate=INS.reduce((a,x)=>a+x[1],0)/100;
const monthlyCost=e=>Math.round(e.salary*(1+insRate)+e.salary/12); // 급여 + 4대보험 + 퇴직금 충당
// ── 채용 ──
const NAMES=["김하늘","이도윤","박서연","최민준","정유진","한지후","오세린","강태오","윤아름","서진우","문채원","임도현"],ROLES=["고객응대","구매담당","매니저","MD","물류","마케팅"],RANKS=["사원","대리","팀장"],BASE={고객응대:MIN_WAGE,구매담당:Math.round(MIN_WAGE*1.1/1e4)*1e4,매니저:Math.round(MIN_WAGE*1.5/1e4)*1e4,MD:Math.round(MIN_WAGE*1.25/1e4)*1e4,물류:Math.round(MIN_WAGE*1.05/1e4)*1e4,마케팅:Math.round(MIN_WAGE*1.2/1e4)*1e4};
const UNLOCK_JOBS=0,UNLOCK_POPUP=5e6,UNLOCK_STORE=15e6;
const revenueOf=ctx=>(ctx.orders||[]).reduce((s,o)=>s+(/취소|환불|실패/.test(String(o.status||"")+String(o.paymentStatus||""))?0:Number(o.total||0)),0);
const impress=c=>{const j=Math.max(0,Math.min(3,(c.skill>=75?0:c.skill>=55?1:c.skill>=35?2:3)+pick([-1,0,0,1])));return["유능해 보여요","무난해요","경험이 부족해 보여요","불안해 보여요"][j]};
// ── 알바모아(구인구직 앱) ──
export const jobsInstalled=()=>{localStorage.setItem("object_app_jobs","1");return true};
export const jobsBase=BASE;
function jobsRefresh(){sync();const now=Date.now();let ch=false;
 ST.jobs=ST.jobs.filter(j=>j.until>now||(ch=true,false));
 for(const j of ST.jobs){const hrs=Math.min(48,Math.floor((now-j.last)/3600000));if(hrs<1)continue;j.last+=hrs*3600000;ch=true;
  const ratio=j.wage/BASE[j.role],lam=Math.max(.05,(.5+(j.scale||1)*.4)*Math.max(.3,Math.min(2.2,Math.pow(ratio,2))));
  for(let h=0;h<hrs;h++)if(ST.cands.filter(c=>c.job===j.id).length<12&&Math.random()<Math.min(.9,lam/4)){const skill=Math.round(Math.max(15,Math.min(98,rnd(15,55)+(ratio-1)*150+rnd(-8,8))));
   ST.cands.push({id:"c"+now+Math.random().toString(36).slice(2,6),job:j.id,name:pick(NAMES),role:j.role,skill,months:Math.max(0,Math.round(skill/3+rnd(-8,8))),ask:j.wage,at:j.last})}}
 if(ch)save();return ST}
export function jobsState(){const s=jobsRefresh();return{jobs:s.jobs,cands:s.cands,staff:s.staff,base:BASE,unlocked:s.unlocked}}
export function jobsPost(role,wage){jobsRefresh();wage=Math.round(Number(wage)||0);if(wage<BASE[role])return"최저 시급 기준보다 낮은 월급은 올릴 수 없어요 ("+money(BASE[role])+" 이상)";
 if(ST.jobs.some(j=>j.role===role))return"같은 직무 공고가 이미 올라가 있어요.";
 ST.jobs.push({id:"j"+Date.now(),role,wage,until:Date.now()+7*D,last:Date.now()-6*36e5,scale:ST.scale||1});save();return""}
export function jobsEdit(id,wage){jobsRefresh();const j=ST.jobs.find(x=>x.id===id);wage=Math.round(Number(wage)||0);if(!j)return"공고를 찾을 수 없어요.";if(wage<BASE[j.role])return"월급은 "+money(BASE[j.role])+" 이상이어야 해요.";j.wage=wage;save();return""}
export function jobsDel(id){jobsRefresh();ST.jobs=ST.jobs.filter(x=>x.id!==id);ST.cands=ST.cands.filter(c=>c.job!==id);save()}
export function jobsHire(id){jobsRefresh();const c=ST.cands.find(x=>x.id===id);if(!c)return"이미 사라진 지원자예요.";if(ST.staff.length>=8)return"직원은 최대 8명까지예요.";
 ST.staff.push({id:c.id,name:c.name,role:c.role,skill:c.skill,salary:c.ask,hiredAt:Date.now(),paidAt:Date.now(),accrued:0,morale:70,st:{answered:0,bad:0,orders:0,saved:0,paid:0,days:0,loadSum:0}});ST.cands=ST.cands.filter(x=>x.id!==id);say(c.name+" 입사 ("+c.role+")");save();return""}
export function jobsPass(id){jobsRefresh();ST.cands=ST.cands.filter(x=>x.id!==id);save()}
export const jobsImpress=impress;
// ── 일과 ──
const capOf=e=>e.role==="고객응대"?2+Math.floor(e.skill/25):1+Math.floor(e.skill/50);
const track=(e,items)=>{const load=Math.min(2,items/capOf(e));e.st.days=(e.st.days||0)+1;e.st.loadSum=(e.st.loadSum||0)+load;e.load=load;return load};
async function csWork(e,ctx){
 const all=(ctx.reviews||[]).filter(r=>r.type!=="offer"&&r.type!=="review"&&r.status!=="답변 완료").sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0)),load=track(e,all.length),open=all.slice(0,capOf(e));
 for(const r of open){const good=Math.random()<.1+e.skill/100*.88-Math.max(0,load-1)*.3+(e.scoldUntil>Date.now()?.2:0);
  const text=good?"안녕하세요! 문의 주셔서 감사합니다. 확인 후 안내드려요. 더 궁금한 점은 언제든 문의해 주세요":pick(["네.","확인해 보겠습니다.","몰라요 ㅠ"]);
  try{await updateDoc(doc(db,"shoppingmall_reviews",r.id),{status:"답변 완료",reply:text,repliedAt:Date.now(),repliedBy:e.name});r.status="답변 완료";r.reply=text;
   e.st.answered++;if(!good){e.st.bad++;const k="shoppingmall_reputation";localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)-1));say(e.name+" · 부실 답변으로 평판 하락 ("+(r.productName||"문의")+")")}}catch(x){break}}
}
// 마케팅 직원: 하루에 한두 번 재고 있는 상품을 골라 홍보글을 올리고, 한 일을 기록한다 (직원 카드에 표시)
const MK=["{p} 신상 입고! 지금 확인해 보세요","{p} 인증샷 이벤트 진행 중이에요","오늘의 추천템: {p}","{p} 재고 얼마 안 남았어요, 놓치지 마세요","{p} 상세 사진 새로 찍어 올렸어요"],MKA=["X 공식 계정에 홍보글 게시","상세 사진 촬영·정리 후 게시","후기 이벤트 안내글 게시","추천 상품 소개글 게시"];
async function mktWork(e,ctx){e.load=0;const ps=(ctx.products||[]).filter(p=>Number(p.stock)>=8&&p.type!=="kuji"&&p.category!=="희귀매물");e.log=e.log||[];
 if(!ps.length){e.log.push({t:Date.now(),m:"홍보할 재고가 부족해서 쉬었어요"});e.log=e.log.slice(-8);return}
 try{const xl=await import("./xlib.js");for(let i=0;i<1+(e.skill>=60?1:0);i++){const p=pick(ps),t=pick(MK).replace("{p}",p.name);xl.xStaffPost(p,e.name,e.skill,t);e.st.posts=(e.st.posts||0)+1;e.log.push({t:Date.now(),m:p.name+" · "+pick(MKA)});say(e.name+" · 마케팅 홍보 · "+p.name)}}catch{}
 e.log=e.log.slice(-8)}
// 폰/관리자 어디서든 12시간마다 마케팅 직원이 일함 (첫 근무는 채용 직후)
export async function mktStep(products){sync();const now=Date.now();let ch=false;for(const e of ST.staff){if(e.role!=="마케팅")continue;const at=e.mkAt||e.hiredAt-12*36e5;if(now-at<12*36e5)continue;e.mkAt=now;ch=true;if(absent(e))continue;await mktWork(e,{products})}if(ch)save()}
async function buyWork(e,ctx){
 const out=(ctx.products||[]).filter(p=>Number(p.stock)<=2&&!Object.keys(p.variantStock||{}).length),load=track(e,out.length);
 for(const p of out.slice(0,capOf(e))){const r=(ctx.procurementRows||[]).find(x=>String(x.productId)===String(p.id)&&(x.status==="available"||x.status==="limited")&&Number(x.availableQty)>=Number(x.minOrder||1));if(!r)continue;
  const d=Math.max(-5,Math.min(16,Math.round((e.skill-35)/6+rnd(-2,2)+4*perk("MD")))),cost=Number(r.currentCost||0),price=Math.round(cost*(1-d/100));
  let qty=Math.min(Number(r.availableQty),Math.max(Number(r.minOrder||1),10));
  if(Math.random()<((100-e.skill)/400+Math.max(0,load-1)*.15)*(1-.6*perk("물류"))){qty=Math.min(Number(r.availableQty),qty*2);e.st.bad++;say(e.name+" · 수량을 잘못 잡아 "+p.name+" "+qty+"개를 과발주")}
  try{const have=Math.max(0,Number(p.stock)||0),old=Number(p.cost)||price;
   await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:have+qty,cost:Math.round((old*have+price*qty)/(have+qty))});
   await updateDoc(doc(db,"shoppingmall_procurement",r.id),{availableQty:Math.max(0,Number(r.availableQty)-qty),lastEvent:"직원 발주 · "+e.name});
   p.stock=have+qty;r.availableQty=Number(r.availableQty)-qty;
   cash("purchase",-price*qty,p.name+" "+qty+"개 (직원 "+e.name+" 발주, 협상 "+(d>=0?d+"% 인하":(-d)+"% 인상")+")");
   const o=JSON.parse(localStorage.getItem("object_ops")||"null");if(o){o.purchases=[...(o.purchases||[]),{at:Date.now(),amount:price*qty}];localStorage.setItem("object_ops",JSON.stringify(o))}
   e.st.orders++;e.st.saved+=Math.round((cost-price)*qty);say(e.name+" · "+p.name+" "+qty+"개 발주 ("+money(price)+"/개, "+(d>=0?d+"% 인하":(-d)+"% 비싸게")+")")}catch(x){break}}
}
// ── 노무 이슈: 무단 퇴사, 노동청 진정 ──
const CASE_DAYS=14;
function newCase(name,role,reason,amount){ST.cases.push({id:"k"+Date.now()+Math.random().toString(36).slice(2,5),name,role,reason,amount:Math.round(amount/1e4)*1e4,at:Date.now(),deadline:Date.now()+CASE_DAYS*D,status:"open"});
 say("노동청 진정 접수 · "+name+" ("+reason+")");notify("노동청",name+"님이 진정을 제기했어요 · "+reason+" ("+CASE_DAYS+"일 내 대응)","jobs","")}
function laborRisk(e){if(!ST.staff.includes(e))return;const m=e.morale??70;
 if(Math.random()<.003+(m<40?.01:0)){const i=ST.staff.indexOf(e),days=(Date.now()-e.hiredAt)/D,sev=days>=365?Math.round(e.salary*days/365):0,part=Math.round(e.salary*(Date.now()-e.paidAt)/MONTH);
  cash("expense",-(part+sev),"퇴사 정산 · "+e.name+" (무단 퇴사)");ST.staff.splice(i,1);say(e.name+" 연락 두절 · 갑작스런 퇴사 (정산 "+money(part+sev)+")");notify("알바모아",e.name+"님이 말없이 그만뒀어요","jobs","");return}
 if(Math.random()<.0015*(m<30?5:1)*((e.load||0)>1.2?3:1)*(e.salary<BASE[e.role]*1.05?2:1)){
  const over=(e.load||0)>1.2,low=m<30,reason=over?"연장근로수당 미지급":low?"직장 내 괴롭힘":"임금 체불";newCase(e.name,e.role,reason,reason==="직장 내 괴롭힘"?rnd(1.5e6,5e6):e.salary*rnd(.3,1))}}
export function caseState(){sync();return ST.cases.filter(c=>c.status!=="closed")}
export function caseAct(id,mode){sync();const c=ST.cases.find(x=>x.id===id);if(!c||c.status!=="open")return"";
 if(mode==="settle"){cash("expense",-c.amount,"노동청 진정 합의금 · "+c.name+" ("+c.reason+")");c.status="closed";say("진정 합의 · "+c.name+" "+money(c.amount));save();return"합의로 마무리했어요. "+money(c.amount)+" 지급"}
 if(mode==="lawyer"){cash("expense",-600000,"노무사 선임비 · "+c.name+" 진정 건");c.status="pending";c.resolveAt=Date.now()+3*D;say("노무사 선임 · "+c.name+" 건 (결과 3일 후)");save();return"노무사를 선임했어요. 결과는 3일 뒤에 나와요 (비용 60만원)"}
 return""}
function caseTick(){const n=Date.now();for(const c of ST.cases){
  if(c.status==="open"){if(!c._d||n-c._d>=D){c._d=n;const k="shoppingmall_reputation";localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)-.5))}
   if(n>=c.deadline){const pay=Math.round(c.amount*1.5),fine=Math.round(c.amount*.3);cash("expense",-(pay+fine),"노동청 진정 미대응 · 지급 "+money(pay)+" + 과태료 "+money(fine));c.status="closed";const k="shoppingmall_reputation";localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)-3));say("진정 방치 · "+c.name+" 건에서 "+money(pay+fine)+" 지급 (평판 하락)");notify("노동청","대응 기한이 지나 "+money(pay+fine)+"이 부과됐어요","jobs","")}}
  else if(c.status==="pending"&&n>=c.resolveAt){const win=Math.random()<.55;if(win){say("노무사 대응 성공 · "+c.name+" 진정 기각");notify("노동청",c.name+" 진정이 기각됐어요 (비용 없음)","jobs","")}else{const pay=Math.round(c.amount*1.2);cash("expense",-pay,"노동청 진정 인용 · "+c.name+" ("+c.reason+")");say("진정 인용 · "+c.name+" "+money(pay)+" 지급");notify("노동청",c.name+" 진정이 일부 인용돼 "+money(pay)+"을 지급했어요","jobs","")}c.status="closed"}}
 ST.cases=ST.cases.filter(c=>c.status!=="closed"||n-(c.deadline||0)<30*D).slice(-20)}
// 근태: 사기가 낮을수록 결근이 잦다. 결근한 날은 일을 안 한다
function absent(e){const m=e.morale??70;if(Math.random()<(m<40?.12:m<60?.04:.01)){e.st.abs=(e.st.abs||0)+1;e.absRun=(e.absRun||0)+1;e.morale=Math.max(0,m-(e.absRun>=2?4:1));say(e.name+" 결근 ("+e.role+")");if(e.absRun===3)notify("알바모아",e.name+"님이 3일째 결근 중이에요","jobs","");return true}e.absRun=0;return false}
// 사기: 월급이 시세보다 낮거나 일이 넘치면 떨어지고, 바닥이면 스스로 퇴사한다
function moraleStep(e){const fair=BASE[e.role]*1.15;e.morale=Math.max(0,Math.min(100,(e.morale??70)+(e.salary>=fair?1:-1)-Math.max(0,(e.load||0)-1)*5));
 if(e.morale<15){const i=ST.staff.indexOf(e);if(i<0)return;const days=(Date.now()-e.hiredAt)/D,sev=days>=365?Math.round(e.salary*days/365):0,part=Math.round(e.salary*(Date.now()-e.paidAt)/MONTH);
  cash("expense",-(part+sev),"퇴사 정산 · "+e.name+" (자진 퇴사"+(sev?" · 퇴직금 포함":"")+")");ST.staff.splice(i,1);say(e.name+" 자진 퇴사 · 정산 "+money(part+sev));notify("알바모아",e.name+"님이 퇴사를 통보했어요 (사기 저하)","jobs","")}}
export function staffFire(id){sync();const i=ST.staff.findIndex(x=>x.id===id);if(i<0)return"";const s=ST.staff[i],days=(Date.now()-s.hiredAt)/D,sev=days>=365?Math.round(s.salary*days/365):0,part=Math.round(s.salary*(Date.now()-s.paidAt)/MONTH);
 cash("expense",-(part+sev+s.salary),"퇴사 정산 · "+s.name+" (일할급여·"+(sev?"퇴직금·":"")+"해고예고수당)");ST.staff.splice(i,1);say(s.name+" 해고 · 정산 "+money(part+sev+s.salary));if(Math.random()<(days<365?.12:.06)){newCase(s.name,s.role,"부당해고 구제신청",s.salary*rnd(1,3))}save();return s.name+"님 정산 "+money(part+sev+s.salary)}
export const fireQuote=id=>{sync();const s=ST.staff.find(x=>x.id===id);if(!s)return null;const days=(Date.now()-s.hiredAt)/D;return{name:s.name,part:Math.round(s.salary*(Date.now()-s.paidAt)/MONTH),sev:days>=365?Math.round(s.salary*days/365):0,notice:s.salary}};
export function staffRaise(id,salary){sync();const s=ST.staff.find(x=>x.id===id);salary=Math.round(Number(salary)||0);if(!s)return"직원을 찾을 수 없어요.";if(salary<BASE[s.role])return"최저 "+money(BASE[s.role])+" 이상이어야 해요.";
 const up=salary>s.salary;s.morale=Math.max(0,Math.min(100,(s.morale??70)+(up?15:-20)));s.salary=salary;save();return s.name+"님 월급 "+money(salary)+"으로 "+(up?"인상":"조정")}
export function staffPromote(id){sync();const e=ST.staff.find(x=>x.id===id);if(!e)return"직원을 찾을 수 없어요.";const r=e.rank||0;if(r>=2)return"이미 최고 직급이에요.";
 e.rank=r+1;e.salary=Math.ceil(e.salary*1.15/1e4)*1e4;e.skill=Math.min(98,e.skill+8);e.morale=Math.min(100,(e.morale??70)+15);say(e.name+" "+RANKS[e.rank]+" 승진 (월급 "+money(e.salary)+", 능력치 +8)");save();return e.name+"님이 승진했어요 ("+RANKS[e.rank]+")! 월급 "+money(e.salary)}
// 면담: 화면은 talk.js, 결과 반영만 여기서 한다
export function staffTalkInfo(id){sync();const e=ST.staff.find(x=>x.id===id);if(!e)return null;const ld=e.st.days?e.st.loadSum/e.st.days:0,left=3*D-(Date.now()-(e.talkAt||0));
 return{name:e.name,role:e.role,morale:Math.round(e.morale??70),cause:e.salary<BASE[e.role]*1.15?"pay":ld>1?"load":"low",wait:left>0?Math.ceil(left/D):0}}
export function staffTalkApply(id,{m=0,cost=0,raise=0,quit=false}){sync();const i=ST.staff.findIndex(x=>x.id===id);if(i<0)return;const e=ST.staff[i];e.talkAt=Date.now();
 if(cost)cash("expense",-cost,"면담 · "+e.name);if(raise)e.salary=Math.ceil(e.salary*(1+raise)/1e4)*1e4;e.morale=Math.max(0,Math.min(100,(e.morale??70)+m));
 if(quit){const days=(Date.now()-e.hiredAt)/D,sev=days>=365?Math.round(e.salary*days/365):0,part=Math.round(e.salary*(Date.now()-e.paidAt)/MONTH);cash("expense",-(part+sev),"퇴사 정산 · "+e.name+" (면담 후 퇴사)");ST.staff.splice(i,1);say(e.name+" 면담 후 퇴사 · 정산 "+money(part+sev))}
 else say(e.name+" 면담 (사기 "+(m>=0?"+":"")+m+")");save()}
// 꾸짖기: 응대 태만을 혼내는 것. 사기가 10 떨어지고, 하루에 한 번만 할 수 있다
export function staffScold(id){sync();const e=ST.staff.find(x=>x.id===id);if(!e)return"직원을 찾을 수 없어요";if(Date.now()-(e.scoldAt||0)<D)return"꾸짖기는 하루에 한 번만 할 수 있어요";e.scoldAt=Date.now();e.scoldUntil=Date.now()+D;e.morale=Math.max(0,(e.morale??70)-10);say(e.name+" 꾸짖음 (사기 -10, 하루 동안 응대·업무 향상)");save();return e.name+"님을 꾸짖었어요. 사기가 떨어졌어요"}
export const staffView=()=>{sync();return ST.staff.map(e=>({...e,rankName:RANKS[e.rank||0],cost:monthlyCost(e),cap:capOf(e),avgLoad:e.st.days?e.st.loadSum/e.st.days:0,market:Math.round(BASE[e.role]*1.15),tasks:(e.st.answered||0)+(e.st.orders||0)}))};
async function payroll(){const now=Date.now();
 for(const e of ST.staff){while(now-e.paidAt>=MONTH){e.paidAt+=MONTH;const ins=Math.round(e.salary*insRate);cash("expense",-(e.salary+ins),"급여 · "+e.name+" (월급 "+money(e.salary)+" + 4대보험 사업주분 "+money(ins)+")");e.accrued+=e.salary/12;e.st.paid+=e.salary+ins}}}
// 가게 등급: 누적 매출이 쌓이면 오른다 (올라가기만 함). 폰 홈 화면 문구와 랜덤 이벤트 종류가 달라진다
const SHOPT=[["동네 가게",0,"오늘도 문 열었어요"],["인기 가게",3e7,"단골이 늘고 있어요"],["유명 쇼핑몰",1e8,"이제 모르는 사람이 없어요"]];
function shopTier(rev){try{const K="object_shoptier_v1",old=Number(JSON.parse(localStorage.getItem(K)||"{}").i||0),i=SHOPT.reduce((n,t,k)=>rev>=t[1]?k:n,0);if(i>old){localStorage.setItem(K,JSON.stringify({i,name:SHOPT[i][0],line:SHOPT[i][2]}));const k2="shoppingmall_reputation";localStorage.setItem(k2,String(Number(localStorage.getItem(k2)||0)+3));say("가게 등급 상승 · "+SHOPT[i][0]);notify("가게 등급 상승","오브제가 "+SHOPT[i][0]+"가 됐어요! 새 이벤트가 찾아와요","admin","")}}catch{}}
export async function opsStep(ctx){
 sync();const now=Date.now(),rev=revenueOf(ctx);shopTier(rev);ST.scale=Math.max(1,Math.min(6,rev/5e6));let changed=false;
 try{
  if(!ST.unlocked&&rev>=UNLOCK_JOBS){ST.unlocked=true;notify("알바모아","구인구직 앱 '알바모아'를 설치할 수 있어요","jobs","");say("알바모아 설치 가능 (매출 규모 달성)")}
  const days=Math.min(3,Math.floor((now-ST.lastDay)/D));
  if(days>=1){ST.lastDay+=days*D;for(let i=0;i<days;i++){for(const e of [...ST.staff]){if(absent(e)){e.load=0;moraleStep(e);continue}if(e.role==="고객응대")await csWork(e,ctx);else if(e.role==="구매담당")await buyWork(e,ctx);else e.load=0;moraleStep(e);laborRisk(e)}await popupDay(ctx);await storeDay(ctx)}changed=true}
  caseTick();await payroll();storeMonth();popupPropose(rev);storePropose(rev);if(PO.active&&now>=PO.active.endsAt)popupEnd();
 }finally{save()}
 return changed;
}
// ── 팝업스토어 ──
const ORG=["오브제 기획","별빛 이벤트","모노크롬 팝업","하루 굿즈페어"],VENUE=["홍대 팝업 공간","성수 팝업 스튜디오","코엑스 이벤트홀","더현대 팝업존"];
function popupPropose(rev){const now=Date.now();if(PO.proposal||PO.active||now-PO.last<14*D||rev<UNLOCK_POPUP||Math.random()>.35)return;
 const days=ri(3,14),fee=Math.round((250000+days*60000)/10000)*10000;
 PO.proposal={org:pick(ORG),venue:pick(VENUE),days,fee,at:now};save();notify(PO.proposal.org,"팝업스토어 제안이 도착했어요 · "+PO.proposal.venue)}
async function sellFromStock(ctx,n,label){const pool=(ctx.products||[]).filter(p=>Number(p.stock)>0&&p.type!=="kuji"&&p.type!=="gacha").sort(()=>Math.random()-.5).slice(0,Math.max(3,Math.ceil(n/6)));let rev=0,units=0,left=n;
 for(const p of pool){if(left<=0)break;const k=Math.min(Number(p.stock),Math.max(1,Math.ceil(left/2)),ri(2,9)),unit=Number(p.salePrice)>0&&Number(p.salePrice)<Number(p.price)?Number(p.salePrice):Number(p.price);
  try{await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Number(p.stock)-k,sold:Number(p.sold||0)+k});p.stock=Number(p.stock)-k;p.sold=Number(p.sold||0)+k;rev+=unit*k;units+=k;left-=k}catch{}}
 if(rev>0)cash("sale",rev,label+" ("+units+"개)");return{rev,units}}
const dispOf=(ctx,a)=>Math.min(100,new Set((ctx.products||[]).filter(p=>Number(p.stock)>0&&p.type!=="kuji"&&p.type!=="gacha").map(p=>p.id)).size*3+(a.deco||0)*15),staffF=()=>1+.12*Math.min(5,ST.staff.length);
// 방문객 × 전환율(진열 점수) × 직원 배수 = 판매 개수
async function popupDay(ctx){const a=PO.active;if(!a)return;const disp=dispOf(ctx,a),vis=Math.round(ri(60,160)*(1+.4*perk("마케팅"))),r=await sellFromStock(ctx,Math.round(vis*(.04+disp/1e3)*staffF()*1.4),"팝업스토어 현장 판매 · "+a.venue);a.visitors=(a.visitors||0)+vis;a.disp=disp;a.rev+=r.rev;a.units+=r.units}
function popupEnd(){const a=PO.active;if(!a)return;const net=a.rev-a.fee;PO.history=[{...a,net,endedAt:Date.now()},...PO.history].slice(0,10);PO.active=null;PO.last=Date.now();
 if(net>0){const k="shoppingmall_reputation";localStorage.setItem(k,String(Number(localStorage.getItem(k)||0)+3))}
 say("팝업스토어 종료 · "+a.venue+" 매출 "+money(a.rev)+" − 참가비 "+money(a.fee)+" = "+(net>=0?"+":"")+money(net));save()}
// ── 오프라인 매장 ──
const SP={deposit:10e6,interior:8e6,rent:2.5e6,restore:2e6,need:{managers:1,staff:2,stock:150}};
const VENUES2=["성수동 1층 매장","홍대 로드샵","강남 지하상가 매장","판교 쇼핑몰 입점"];
const mgr=()=>ST.staff.find(e=>e.role==="매니저"),crew=()=>ST.staff.filter(e=>e.role!=="매니저").length;
function storePropose(rev){const now=Date.now();if(PO.store||PO.sProposal||now-(PO.sLast||0)<30*D||rev<UNLOCK_STORE||Math.random()>.25)return;
 PO.sProposal={venue:pick(VENUES2),at:now};save();notify("부동산 중개","오프라인 매장 입점 제안이 도착했어요 · "+PO.sProposal.venue)}
async function storeDay(ctx){const s=PO.store;if(!s)return;
 if(!mgr()){s.noMgr=(s.noMgr||0)+1;if(s.noMgr>=7)storeClose(true,"매니저 부재 7일");return}s.noMgr=0;
 const f=(.6+mgr().skill/250)*(1+.15*Math.min(3,crew()-1)),r=await sellFromStock(ctx,Math.round(ri(15,35)*f),"오프라인 매장 판매 · "+s.venue);s.monthRev+=r.rev;s.totalRev+=r.rev}
function storeMonth(){const s=PO.store,now=Date.now();if(!s)return;
 while(now-s.monthStart>=MONTH){s.monthStart+=MONTH;const util=Math.round(rnd(450000,900000)*([6,7,8,12,1,2].includes(new Date().getMonth()+1)?1.3:1)),cost=s.rent+util;
  cash("expense",-s.rent,"오프라인 매장 월세 · "+s.venue);cash("expense",-util,"오프라인 매장 전기·수도·공과금");
  const net=s.monthRev-cost;s.log=[{at:now,rev:s.monthRev,cost,net},...(s.log||[])].slice(0,6);say("매장 월 정산 · 매출 "+money(s.monthRev)+" − 고정비 "+money(cost)+" = "+(net>=0?"+":"")+money(net));
  s.deficit=net<0?(s.deficit||0)+1:0;s.monthRev=0;if(s.deficit>=3){storeClose(true,"3개월 연속 적자");return}}}
function storeClose(forced,why){const s=PO.store;if(!s)return;const back=forced?Math.round(s.deposit*.5):s.deposit;
 cash("expense",-SP.restore,"오프라인 매장 철거·원상복구");cash("sale",back,"오프라인 매장 보증금 반환"+(forced?" (50% 차감)":""));
 PO.history=[{org:"오프라인 매장",venue:s.venue,rev:s.totalRev,fee:SP.interior+SP.restore,net:s.totalRev-SP.interior-SP.restore-(s.deposit-back),endedAt:Date.now(),closed:why}, ...PO.history].slice(0,10);
 PO.store=null;PO.sLast=Date.now();say((forced?"폐업 · ":"매장 철수 · ")+s.venue+" ("+why+")");if(forced)notify("오프라인 매장","매장이 폐업했어요 · "+why)}
export const popupMult=()=>{try{const o=JSON.parse(localStorage.getItem(KP)||"{}"),n=Date.now();return(o.active&&n<o.active.endsAt?1.3:1)*(o.store?1.15:1)}catch{return 1}};
// ── 화면 ──
const ago=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric"});
export function opsPanel(ctx={}){
 sync();const tenure=e=>Math.floor((Date.now()-e.hiredAt)/D),p=PO.proposal,a=PO.active,sp=PO.sProposal,s=PO.store;
 const stockUnits=(ctx.products||[]).reduce((n,x)=>n+Math.max(0,Number(x.stock)||0),0);
 const staffHtml=ST.staff.map(e=>'<tr><td><b>'+esc(e.name)+'</b><br><small>'+e.role+' '+RANKS[e.rank||0]+' · '+tenure(e)+'일차</small></td><td>'+money(e.salary)+'<br><small>월 인건비 '+money(monthlyCost(e))+'</small></td><td><small>'+(e.role==="고객응대"?"답변 "+e.st.answered+"건 · 부실 "+e.st.bad+"건":e.role==="구매담당"?"발주 "+e.st.orders+"건 · 절감 "+money(e.st.saved):e.role==="매니저"?"매장 총괄":"능력치 "+e.skill+(e.role==="MD"?" · 매입 협상":e.role==="물류"?" · 발주 실수 감소":" · X 홍보 효과"))+'<br>퇴직금 적립 '+money(e.accrued)+'</small></td><td></td></tr>').join("");
 const popHtml=a?'<p><b>'+esc(a.org)+'</b> · '+esc(a.venue)+' 진행 중 (~'+ago(a.endsAt)+')<br>현장 매출 '+money(a.rev)+' · '+a.units+'개 · 참가비 '+money(a.fee)+'. 진행 중에는 온라인 수요도 1.3배예요.<br>방문객 '+(a.visitors||0).toLocaleString("ko-KR")+'명 · 진열 점수 '+dispOf(ctx,a)+'/100 · 직원 배수 x'+staffF().toFixed(2)+'<br><small>진열 점수 = 재고 있는 상품 종류 x3 + 꾸미기 x15 (3번까지). 방문객이 사는 비율이 점수에 따라 4~14%예요.</small></p><button class="small-btn" data-ops-po="deco"'+((a.deco||0)>=3?' disabled':'')+'>진열 꾸미기 30만원 ('+(a.deco||0)+'/3)</button>' :p?'<p><b>'+esc(p.org)+'</b>에서 제안이 왔어요!<br>장소 '+esc(p.venue)+' · '+p.days+'일 · 참가비 '+money(p.fee)+'<br><small>재고에서 매일 소량씩 현장 판매해요. 재고가 없으면 매출도 없어요.</small></p><div style="display:flex;gap:8px"><button class="small-btn" data-ops-po="yes">수락</button><button class="small-btn" data-ops-po="no">거절</button></div>' :'<p class="form-note">제안은 누적 매출 500만원 이상이 되면 기획사에서 먼저 연락 와요.</p>';
 const need=[["매니저 "+SP.need.managers+"명 이상",ST.staff.filter(e=>e.role==="매니저").length>=SP.need.managers],["직원 "+SP.need.staff+"명 이상 (매니저 제외)",crew()>=SP.need.staff],["재고 "+SP.need.stock+"개 이상 (현재 "+stockUnits+"개)",stockUnits>=SP.need.stock]],ready=need.every(x=>x[1]);
 const storeHtml=s?'<p><b>'+esc(s.venue)+'</b> 운영 중 · 이번 달 매출 '+money(s.monthRev)+' · 누적 '+money(s.totalRev)+'<br>월 고정비: 월세 '+money(s.rent)+' + 공과금 약 70만원 · 적자 '+(s.deficit||0)+'/3개월'+(s.noMgr?'<br><b style="color:#d33">매니저 부재 '+s.noMgr+'/7일 — 7일이면 폐업</b>':'')+'</p>'+(s.log||[]).map(l=>'<p style="margin:3px 0;font-size:13px">'+ago(l.at)+' 정산 · 매출 '+money(l.rev)+' − 고정비 '+money(l.cost)+' = <b>'+(l.net>=0?"+":"")+money(l.net)+'</b></p>').join("")+'<button class="small-btn" data-ops-store="close" style="margin-top:8px">매장 철수</button>' :sp?'<p><b>부동산 중개</b>에서 매장 제안이 왔어요!<br>'+esc(sp.venue)+' · 보증금 '+money(SP.deposit)+' · 인테리어 '+money(SP.interior)+' · 월세 '+money(SP.rent)+' + 전기·수도·공과금<br><small>입점 조건:</small></p>'+need.map(x=>'<p style="margin:2px 0;font-size:13px">'+(x[1]?"":"")+' '+x[0]+'</p>').join("")+'<div style="display:flex;gap:8px;margin-top:8px"><button class="small-btn" data-ops-store="yes"'+(ready?'':' disabled')+'>입점</button><button class="small-btn" data-ops-store="no">거절</button></div><p class="form-note">3개월 연속 적자거나 매니저가 7일 없으면 폐업해요. 폐업하면 보증금 절반을 잃고 원상복구비 '+money(SP.restore)+'이 나가요.</p>' :'<p class="form-note">오프라인 매장 제안은 누적 매출 1,500만원 이상이 되면 와요. 거절해도 한 달쯤 뒤에 다시 올 수 있어요.</p>';
 return '<div class="panel"><h3>팝업스토어</h3>'+popHtml+(PO.history.length?'<div style="margin-top:8px">'+PO.history.map(h=>'<p style="margin:3px 0;font-size:13px">'+esc(h.venue)+(h.closed?' ('+esc(h.closed)+')':'')+' · 매출 '+money(h.rev)+' → <b>'+(h.net>=0?"+":"")+money(h.net)+'</b></p>').join("")+'</div>':'')+'</div>' +'<div class="panel"><h3>오프라인 매장</h3>'+storeHtml+'</div>' +'<div class="panel"><h3>직원</h3><p class="form-note">직원은 하루 한 번 일해요. 고객응대는 미답변 문의에 답하고, 구매담당은 재고가 바닥난 상품을 협상해서 발주하고, 매니저는 오프라인 매장을 총괄해요. MD는 발주 협상 할인을 키우고, 물류는 발주 실수를 줄이고, 마케팅은 X 홍보 반응과 팝업 방문객을 늘려요. 실력은 사람마다 달라서 못하는 직원은 부실 답변·과발주를 해요.<br>월 인건비 = 월급 + 4대보험 사업주분(약 '+(insRate*100).toFixed(1)+'%: '+INS.map(x=>x[0]).join("·")+') + 퇴직금 충당(월급÷12). 퇴사 시 1년 이상이면 퇴직금, 즉시 해고는 해고예고수당(1개월분)이 들어가요.</p>' +(ST.staff.length?'<div class="table-wrap"><table><thead><tr><th>직원</th><th>급여</th><th>성과</th><th></th></tr></thead><tbody>'+staffHtml+'</tbody></table></div><p style="margin:8px 0"><b>월 총 인건비 '+money(ST.staff.reduce((x,e)=>x+monthlyCost(e),0))+'</b></p>':'<p class="form-note">아직 직원이 없어요.</p>')
 +(ST.unlocked?(jobsInstalled()?'<p class="form-note">채용·급여·해고 등 직원 관리는 폰의 <b>알바모아</b> 앱에서 해요.</p>':'<button class="small-btn" data-ops-install>알바모아 앱 설치하기</button>'):'<p class="form-note">구인구직 앱은 매출이 300만원이 되면 설치할 수 있어요.</p>')+'</div>' +'<div class="panel"><h3>소식</h3>'+(ST.log.length?ST.log.map(l=>'<p style="margin:4px 0;font-size:13px"><small style="color:#888">'+ago(l.at)+'</small> '+esc(l.t)+'</p>').join(""):'<p class="form-note">아직 소식이 없어요.</p>')+'</div>';
}
export function opsBind(el,rerender,ctx){
 el.onclick=async e=>{const b=e.target.closest("[data-ops-install],[data-ops-fire],[data-ops-po],[data-ops-store]");if(!b)return;sync();const d=b.dataset;
  if("opsInstall" in d){localStorage.setItem("object_app_jobs","1")}
  else if(d.opsFire){const i=ST.staff.findIndex(x=>x.id===d.opsFire);if(i<0)return;const s=ST.staff[i],days=(Date.now()-s.hiredAt)/D,sev=days>=365?Math.round(s.salary*days/365):0,notice=s.salary,part=Math.round(s.salary*(Date.now()-s.paidAt)/MONTH);
   if(!await ask(s.name+"님 퇴사 처리 시 이번 달 일할 급여 "+money(part)+"에 "+(sev?"퇴직금 "+money(sev)+" + ":"퇴직금 없음(1년 미만) + ")+"해고예고수당 "+money(notice)+"이 나가요. 진행할까요?"))return;
   cash("expense",-(part+sev+notice),"퇴사 정산 · "+s.name+" (일할급여·"+(sev?"퇴직금·":"")+"해고예고수당)");ST.staff.splice(i,1);say(s.name+" 퇴사 · 정산 "+money(part+sev+notice))}
  else if(d.opsPo==="deco"){const a=PO.active;if(!a||(a.deco||0)>=3)return;cash("expense",-3e5,"팝업스토어 진열 꾸미기 · "+a.venue);a.deco=(a.deco||0)+1}
  else if(d.opsPo){const p=PO.proposal;if(!p)return;if(d.opsPo==="yes"){cash("expense",-p.fee,"팝업스토어 참가비 · "+p.venue);PO.active={...p,startedAt:Date.now(),endsAt:Date.now()+p.days*D,rev:0,units:0};say("팝업스토어 수락 · "+p.venue+" "+p.days+"일")}else say("팝업스토어 제안 거절 · "+p.org);PO.last=Date.now();PO.proposal=null}
  else if(d.opsStore){if(d.opsStore==="close"){if(!await ask("매장을 철수할까요? 원상복구비 "+money(SP.restore)+"이 나가고 보증금은 돌려받아요."))return;storeClose(false,"직접 철수")}
   else{const sp=PO.sProposal;if(!sp)return;if(d.opsStore==="yes"){if(!(mgr()&&crew()>=SP.need.staff))return alert("매니저와 직원이 먼저 필요해요.");
     if(!await ask("보증금 "+money(SP.deposit)+" + 인테리어 "+money(SP.interior)+"이 바로 나가고, 매달 월세·공과금이 들어요. 입점할까요?"))return;
     cash("expense",-(SP.deposit+SP.interior),"오프라인 매장 보증금·인테리어 · "+sp.venue);PO.store={venue:sp.venue,openedAt:Date.now(),monthStart:Date.now(),deposit:SP.deposit,rent:SP.rent,monthRev:0,totalRev:0,deficit:0,noMgr:0,log:[]};say("오프라인 매장 오픈 · "+sp.venue)}
    else say("오프라인 매장 제안 거절 · "+sp.venue);PO.sProposal=null;PO.sLast=Date.now()}}
  save();rerender()};
}
