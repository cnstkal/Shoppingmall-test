// X(구 트위터): 장르 트렌드(지속 인기)와 홍보글. 트렌드·홍보는 AI 고객 수요 배수(xMult)로 반영된다. 상태는 이 기기(localStorage).
import {cash,notify} from "./ops.js";
const K="object_x_v1",H=36e5,rn=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
export const TONES={official:{n:"공식 홍보",base:.2,v:.25},meme:{n:"밈·드립",base:.1,v:.8},event:{n:"이벤트(리트윗 증정)",base:.35,v:.4},emo:{n:"감성 글",base:.25,v:.35}};
export const mk=()=>{try{return+JSON.parse(localStorage.getItem("object_perk_v1")).mkt||0}catch{return 0}};
export const LEVELS={post:{n:"그냥 게시",cost:0,b:0},collab:{n:"인플루언서 협찬",cost:4e5,b:.25},ad:{n:"광고 부스트",cost:2e5,b:.5}};
const POOL=["로맨스","액션","일상","판타지","스포츠","미스터리"],gk=p=>String(p?.genre||p?.category||"").trim();
let X;const sync=()=>{try{X={heat:{},lastRoll:Date.now(),posts:[],followers:80,dm:{},...JSON.parse(localStorage.getItem(K)||"{}")}}catch{X={heat:{},lastRoll:Date.now(),posts:[],followers:80,dm:{}}}};sync();
const save=()=>{try{X.posts=X.posts.slice(0,20);localStorage.setItem(K,JSON.stringify(X))}catch{}};
// 요즘 인기 장르: 가끔(3일에 한 번, 실제 시간) Gemini에게 물어 장르별 수요(heat)를 맞춤. 키 없거나 실패하면 기존 랜덤 흐름 유지
async function aiTrend(){const real=()=>(window.realNow?window.realNow():Date.now());try{if(real()-(X.aiAt||0)<3*864e5)return;let ks=[];try{ks=JSON.parse(localStorage.getItem("shoppingmall_gemini_api_keys"))||[]}catch{}const gs=Object.keys(X.heat);if(!ks.length||!gs.length)return;X.aiAt=real();save();
 const prompt='지금 한국에서 굿즈·애니·캐릭터 시장에서 인기 있는 장르/카테고리 흐름을 판단해. 다음 장르 각각의 현재 인기도를 0~10 정수로 매겨 JSON 객체로만 반환: 키는 장르 이름 그대로. 장르: '+JSON.stringify(gs);
 const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":ks[0]},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.4,maxOutputTokens:300}})});
 if(!r.ok)return;const o=JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text||"{}");
 for(const g of gs){const v=Number(o[g]);if(Number.isFinite(v)){X.heat[g].v=Math.max(.5,Math.min(2.2,.5+Math.max(0,Math.min(10,v))*.17));X.heat[g].d=0}}X.aiNote=Date.now();save()}catch(e){console.warn("장르 트렌드 확인 실패",e)}}
export function xSync(ps){sync();const gs=[...new Set((ps||[]).filter(p=>p.type!=="kuji"&&p.type!=="gacha").map(gk).filter(Boolean))].slice(0,8);for(const g of (gs.length?gs:POOL))if(!X.heat[g])X.heat[g]={v:rn(.7,1.3),h:[],d:rn(-.04,.05)};
 let n=0;while(Date.now()-X.lastRoll>=6*H&&n++<6){X.lastRoll+=6*H;for(const o of Object.values(X.heat)){o.h=[...o.h,+o.v.toFixed(2)].slice(-14);if(Math.random()<.12)o.d=rn(-.05,.06);o.v=Math.max(.4,Math.min(2.4,o.v*(1+o.d+rn(-.06,.06))))}}
 xTick(ps);{const k=Math.floor(Date.now()/(2*H));if(X.dmK!==k){X.dmK=k;save();const R=rosterNow().filter(i=>X.dm[i.id]?.status!=="refused");R.forEach(th);save();if(R.length)notify("X","인플루언서 광고 문의가 도착했어요","x","")}}save();aiTrend()}
const promoOf=p=>{const n=Date.now();return X.posts.filter(x=>x.res&&x.pid===String(p.id)&&n<x.until).reduce((m,x)=>m*x.mult,1)};
export const xHot=()=>{const n=Date.now();return X.posts.filter(x=>x.res&&n<x.until).reduce((m,x)=>Math.max(m,x.mult||1),1)}; // 홍보 잘된 글이 살아있는 동안 가게 전체 방문 추가용
export function xMult(p){const g=X.heat[gk(p)];return (g?Math.max(.7,Math.min(1.8,1+(g.v-1)*.6)):1)*promoOf(p)}
export const xTrends=()=>Object.entries(X.heat).map(([g,o])=>{const h=[...o.h,o.v],rise=h.length>2&&h.slice(-3).every((v,i,a)=>!i||v>=a[i-1]*.995);return{g,v:o.v,h,rise,steady:h.length>=4&&h.slice(-4).every(v=>v>1.05)}}).sort((a,b)=>b.v-a.v);
export const xState=()=>{sync();return X};
export function xPost({pid,tone,level,text},ps){sync();const p=(ps||[]).find(x=>String(x.id)===String(pid)),L=LEVELS[level],T=TONES[tone];if(!p||!L||!T)return"홍보할 상품을 골라 주세요";if(!(text||"").trim())return"글 내용을 써 주세요";
 if(X.posts.some(x=>!x.res&&x.pid===String(pid)))return"이 상품 홍보 결과를 기다리는 중이에요";
 if(L.cost)cash("expense",-L.cost,"X 홍보비 · "+p.name+" ("+L.n+")");X.posts.unshift({id:"x"+Date.now(),at:Date.now(),pid:String(pid),pname:p.name,tone,level,cost:L.cost,text:text.trim().slice(0,140),revealAt:Date.now()+6e4,res:null});save();gradePost(X.posts[0].id,p,T);return"게시했어요! 반응은 곧 나와요"+(L.cost?" · "+money(L.cost)+" 사용":"")}
// 내가 쓴 홍보글을 Gemini가 평가 → 점수(q)가 반응에 반영. 키가 없거나 실패하면 글 길이만 반영(기존 방식)
async function gradePost(id,p,T){try{let ks=[];try{ks=JSON.parse(localStorage.getItem("shoppingmall_gemini_api_keys"))||[]}catch{}if(!ks.length)return;const x=X.posts.find(v=>v.id===id);if(!x)return;
 const prompt='너는 SNS 마케팅 평가자야. 굿즈샵 운영자가 X(트위터)에 쓴 홍보글을 평가해. 상품: '+p.name+' / 톤: '+T.n+'\n글: '+x.text+'\n상품 매력 전달, 톤 일치, 흥미 유발, 오타·성의 없음, 과장·낚시 여부를 보고 JSON만 반환: {"score":-3~3 정수,"reason":"한 문장 40자 이내"}';
 const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":ks[0]},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.2,maxOutputTokens:80}})});
 if(!r.ok)return;const o=JSON.parse((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text||"{}"),sc=Math.max(-3,Math.min(3,Math.round(Number(o.score)||0)));
 x.q=sc*.12;x.why=String(o.reason||"").slice(0,60);save()}catch(e){console.warn("홍보글 평가 실패",e)}}
// 마케팅 직원이 올리는 홍보글 (비용 없음, 알림 없음). 결과는 일반 홍보글과 같은 방식으로 반영된다
export function xStaffPost(p,by,skill,text){sync();X.posts.unshift({id:"x"+Date.now()+Math.random().toString(36).slice(2,5),at:Date.now(),pid:String(p.id),pname:p.name,tone:"official",level:"post",bonus:+(.05+skill/500).toFixed(2),cost:0,by,staff:1,text:text.slice(0,140),revealAt:Date.now()+3e4,res:null});X.posts=X.posts.slice(0,60);save()}
export function xTick(ps){let ch=false;const now=Date.now();for(const x of X.posts){if(x.res||now<x.revealAt)continue;ch=true;const p=(ps||[]).find(q=>String(q.id)===x.pid)||{stock:99,genre:""},T=TONES[x.tone],L=LEVELS[x.level],g=X.heat[gk(p)];
  let s=T.base+(x.bonus??L.b)+mk()*.25+(g&&g.v>1.2?.2:g&&g.v<.8?-.15:0)+rn(-T.v,T.v)+Math.min(.2,x.text.length/400)+(x.q||0);if(Number(p.stock)<8)s-=.35;
  const r=s<0?["flop","역풍! 논란이 번졌어요",.7,72]:s<.4?["quiet","아무도 안 봤어요… 묻혔어요",1,24]:s<.75?["ok","나쁘지 않은 반응이에요",1.3,36]:s<1.05?["hit","인기글 등극!",2,48]:["viral","대박 떡상!!",3.5,48];
  x.res=r[0];x.msg=r[1];x.mult=r[2];x.until=now+r[3]*H;X.followers+=r[0]==="viral"?ri(4000,9000):r[0]==="hit"?ri(800,2000):r[0]==="flop"?-ri(300,800):ri(20,200);if(r[0]==="flop")localStorage.setItem("shoppingmall_reputation",String(Number(localStorage.getItem("shoppingmall_reputation")||0)-2));
  x.staff||notify("X","홍보글 결과: "+x.pname+" — "+r[1],"x","")}
 if(ch)save();return ch}
const ri=(a,b)=>Math.floor(rn(a,b+1));

// 인플루언서 DM: 광고비를 제안해 3번 안에 합의. 너무 낮으면 거절·차단(24시간).
export const INFL=[["i1","하루기록","haru_log",8e3],["i2","오늘의덕질","today_duk",12e3],["i3","덕질러 민트","mint_duk",48e3],["i4","굿즈줍줍","goods_jup",75e3],["i5","굿즈왕 도토","dotto_goods",13e4],["i6","리뷰하는 곰","bear_review",26e4],["i7","포토카드집사","pc_butler",34e4],["i8","애니툰 소라","sora_toon",52e4],["i9","피규어수집가 H","fig_h",7e5],["i10","국민오타쿠 K","k_otaku",11e5],["i11","갓생러 유나","yuna_life",15e5],["i12","밈의 제왕","meme_king",23e5]].map(([id,n,h,f])=>({id,n,h,f}));
// 인플루언서는 6시간마다 바뀐다: 0명일 수도, 많을 수도. 단가는 팔로워 기준, 일부는 광고비 대신 공짜 협찬을 요구한다.
function rosterNow(){let a=Math.floor(Date.now()/(2*H))*2654435761>>>0;const r=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296},pool=[...INFL].sort(()=>r()-.5),n=r()<.03?0:2+Math.floor(r()*6);
 return pool.slice(0,n).map(i=>({...i,min:Math.max(5e4,Math.round(1e5*Math.pow(i.f/1e4,.75)*(.85+r()*.3)/1e4)*1e4),free:r()<.28})).sort((x,y)=>x.f-y.f)}
// 도착한 문의는 2h 로테이션이 지나도 24시간 동안 인박스에 남는다 (답하지 않은 것 + 계약 중인 것)
const kept=()=>{try{return Object.values(JSON.parse(localStorage.getItem(K)||"{}").dm||{}).filter(t=>t.inf&&t.status!=="refused"&&Date.now()-(t.at||0)<24*36e5).map(t=>t.inf)}catch{return[]}};
export function dmRoster(){const base=rosterNow(),ids=new Set(base.map(i=>i.id));return [...base,...kept().filter(i=>!ids.has(i.id))].sort((x,y)=>x.f-y.f)}
const bonusOf=f=>+(.15+Math.sqrt(f/1.1e6)*.55).toFixed(2),AD=["{p} 써봤는데 진짜 좋아요 추천!","요즘 이거 안 사면 손해예요 #{p}","여러분 {p} 입고됐대요 서두르세요","오브제에서 {p} 발견! 퀄리티 미쳤어요"];
// 인플루언서 말투 3종(깍듯/친근/귀염)×상황별 여러 문장. {a}=금액, {p}=상품
const DML={
 c:{open:["안녕하세요! 광고 문의 주시는 건가요? 상품이랑 금액 제안해 주세요.","안녕하세요~ 협업 제안이실까요? 홍보할 상품과 광고비 알려 주세요!","반갑습니다. 광고 건으로 연락 주셨나요? 상품, 금액 먼저 말씀해 주시면 검토할게요."],
  free:["안녕하세요~! 광고비는 따로 안 받을게요 ㅎㅎ 대신 제품 하나만 공짜로 협찬해 주시면 열심히 홍보해 드릴게요!","안녕하세요! 저는 광고비 말고 제품 협찬 받는 쪽을 선호해요. 상품 하나만 보내 주시면 정성껏 소개할게요 :)","문의 감사해요! 금액 대신 제품 협찬이면 바로 진행 가능해요. 어떤 상품인지 알려 주세요~"],
  ok:["좋아요! 그 금액이면 바로 올려드릴게요.","네, 그 조건 괜찮아요. 일정 잡아서 바로 올릴게요!","오 좋은 제안 감사해요. 진행할게요, 곧 올라가요 :)"],
  no:["죄송하지만 이 건은 안 할게요.","음, 이번 건은 저랑 결이 안 맞는 것 같아요. 죄송해요.","제안은 감사한데 이번엔 어려울 것 같아요."],
  end:["계속 이러시면 곤란해요. 이번엔 패스할게요.","조건이 안 맞아서 여기까지만 할게요. 나중에 다시 얘기해요.","더 이야기해도 접점이 없을 것 같네요. 이번엔 패스할게요."],
  ctr:["음… {a}이면 해드릴게요.","{a} 정도면 가능해요. 어떠세요?","제 단가가 {a} 정도라서요, 거기까지 맞춰 주시면 진행할게요."],
  low:["그 금액은 좀 어려워요. 조금 더 올려주세요.","팔로워 반응 생각하면 그 금액은 좀 낮아요 ㅠㅠ","조금만 더 맞춰 주시면 좋겠어요. 그 금액은 아쉬워요."],
  thx:["감사해요! 곧 올릴게요 :)","와 제품 감사합니다! 받으면 바로 찍어 올릴게요~","잘 쓸게요! 솔직 후기로 올려드릴게요 :)"],
  scam:["감사합니다~ (읽음)","잘 받았습니다.","(읽음)"],
  dec:["네, 알겠어요 ㅠㅠ","괜찮아요! 다음에 또 연락 주세요~","넵 알겠습니다. 좋은 하루 보내세요!"]},
};
const dml=(inf,k,v={})=>{const r=DML.c[k];return pick(r).replace(/\{a\}/g,v.a||"").replace(/\{p\}/g,v.p||"")};
// peek: sync 없이 현재 X에서 읽는다 (루프 안에서 sync하면 앞에서 쓴 스레드가 날아간다)
const peek=inf=>X.dm[inf.id]||{free:inf.free,msgs:[["i",dml(inf,inf.free?"free":"open")]],tries:3,status:"open"};
export function dmThread(inf){sync();const t=X.dm[inf.id];if(t&&t.status==="refused"&&Date.now()>t.until){delete X.dm[inf.id];save()}return peek(inf)}
const th=inf=>{const t=peek(inf);X.dm[inf.id]={...t,inf:t.inf||{...inf},at:t.at||Date.now()};return X.dm[inf.id]};
export function dmSend(id,pid,fee,ps){sync();const inf=dmRoster().find(i=>i.id===id),p=(ps||[]).find(x=>String(x.id)===String(pid));fee=Math.round(Number(fee)||0);
 if(!inf)return"상대를 찾을 수 없어요";if(!p)return"홍보할 상품을 골라 주세요";if(fee<1e4)return"광고비를 10,000원 이상으로 제안해 주세요";
 if(X.posts.some(x=>!x.res&&x.pid===String(pid)))return"이 상품 홍보 결과를 기다리는 중이에요";
 const t=th(inf);if(t.status!=="open")return"이미 끝난 대화예요";if(t.free)return"이 분은 공짜 협찬을 원해요";
 t.tries--;t.msgs.push(["m",p.name+" 광고 부탁드려요. 광고비 "+money(fee)+" 제안합니다."]);const r=fee/inf.min;let out="";
 if(r>=1){t.status="deal";t.msgs.push(["i",dml(inf,"ok")]);cash("expense",-fee,"X 협찬 광고비 · @"+inf.h+" · "+p.name);
  X.posts.unshift({id:"x"+Date.now(),at:Date.now(),pid:String(pid),pname:p.name,tone:"official",level:"collab",bonus:+(bonusOf(inf.f)*Math.min(1.3,.85+r*.15)).toFixed(2),cost:fee,by:inf.n,text:"[협찬 @"+inf.h+"] "+pick(AD).replace(/\{p\}/g,p.name).slice(0,120),revealAt:Date.now()+6e4,res:null});out="계약 성사! "+inf.n+"님이 홍보글을 올려요"}
 else if(r<.4&&Math.random()<.5){t.status="refused";t.until=Date.now()+24*H;t.msgs.push(["i",dml(inf,"no")]);out="거절당했어요 (24시간 뒤 다시 가능)"}
 else if(t.tries<=0){t.status="refused";t.until=Date.now()+24*H;t.msgs.push(["i",dml(inf,"end")]);out="기회를 다 썼어요 (24시간 뒤 다시 가능)"}
 else if(r>=.75){const a=Math.round(inf.min*rn(.92,1)/1e4)*1e4;t.msgs.push(["i",dml(inf,"ctr",{a:money(a)})]);out="역제안이 왔어요"}
 else{t.msgs.push(["i",dml(inf,"low")]);out="금액이 낮대요"}
 save();return out}
export function dmFree(id,pid,ps){sync();const inf=dmRoster().find(i=>i.id===id),p=(ps||[]).find(x=>String(x.id)===String(pid));if(!inf)return"상대를 찾을 수 없어요";if(!p)return"협찬할 상품을 골라 주세요";
 if(X.posts.some(x=>!x.res&&x.pid===String(pid)))return"이 상품 홍보 결과를 기다리는 중이에요";const t=th(inf);if(t.status!=="open"||!t.free)return"이미 끝난 대화예요";
 t.msgs.push(["m",p.name+" 하나 보내드릴게요!"]);const cost=Math.round(Number(p.cost)||Number(p.price)*.5||0);if(cost)cash("expense",-cost,"X 무료 협찬 상품 · @"+inf.h+" · "+p.name);
 if(Math.random()<.3){t.status="refused";t.until=Date.now()+48*H;t.msgs.push(["i",dml(inf,"scam")]);save();return"먹튀당했어요… 답장이 없어요"}
 t.status="deal";t.msgs.push(["i",dml(inf,"thx")]);X.posts.unshift({id:"x"+Date.now(),at:Date.now(),pid:String(pid),pname:p.name,tone:"official",level:"collab",bonus:+(bonusOf(inf.f)*.5).toFixed(2),cost,by:inf.n,text:"[협찬 @"+inf.h+"] "+pick(AD).replace(/\{p\}/g,p.name).slice(0,120),revealAt:Date.now()+6e4,res:null});save();return"협찬 완료! 홍보글이 곧 올라와요"}
export function dmDecline(id){sync();const inf=dmRoster().find(i=>i.id===id);if(!inf)return;const t=th(inf);t.msgs.push(["m",pick(["죄송하지만 이번엔 어려울 것 같아요.","이번엔 제안 못 드릴 것 같아요, 죄송해요.","다음 기회에 연락드릴게요 ㅠㅠ"])],["i",dml(inf,"dec")]);t.status="refused";t.until=Date.now()+12*H;save()}
