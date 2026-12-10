import {bumpWish} from "./wishcount.js";
import { db } from "./firebase.js";
import { collection, getDocs, getDoc, addDoc, updateDoc, doc, setDoc, writeBatch } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = (s) => panel.querySelector(s);
const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = a => a[Math.floor(Math.random()*a.length)];
const chance = p => Math.random()<p;
const money = n => Number(n||0).toLocaleString("ko-KR")+"원";
const TIERS=[{name:"다이아",monthly:1000000},{name:"골드",monthly:400000},{name:"실버",monthly:200000}];
const TIER_BENEFIT={브론즈:{point:0.01,buy:0,price:0,coupon:0,off:0},실버:{point:0.02,buy:0.02,price:0.05,coupon:0.1,off:5},골드:{point:0.03,buy:0.05,price:0.1,coupon:0.2,off:10},다이아:{point:0.05,buy:0.08,price:0.2,coupon:0.35,off:15}};
function viralMult(p){const v=state.viral;if(!v||String(v.productId)!==String(p.id))return 1;const t=(now()-v.startedAt)/3600000;if(t<0)return 1;let x=t<v.peakH?t/v.peakH:Math.exp(-(t-v.peakH)/v.decayH);if(v.longTerm)x=Math.max(x,0.35);return 1+v.strength*x;}
function viralActive(){const v=state.viral;if(!v)return false;if(v.longTerm)return true;const t=(now()-v.startedAt)/3600000;return t<v.peakH+v.decayH*4;}
async function loadViral(){const snap=await getDoc(doc(db,"shoppingmall_viral","current"));state.viral=snap.exists()?snap.data():null;state.viralEndLogged=false;}
function flashActive(){const f=state.flash;return !!f&&!f.closed&&Number(f.endsAt)>now()&&Number(f.remaining)>0}
function flashFor(p){return flashActive()&&String(state.flash.productId)===String(p.id)?state.flash:null}
async function loadFlash(){const snap=await getDoc(doc(db,"shoppingmall_flash","current"));state.flash=snap.exists()?snap.data():null;}
async function endFlash(){
 const f=state.flash;if(!f||f.closed)return;
 const sold=Math.max(0,Number(f.qty||0)-Number(f.remaining||0)),burden=Number(f.remaining)>0?Math.round(Number(f.remaining)*(Number(f.cost)||Number(f.price)||0)):0;
 await updateDoc(doc(db,"shoppingmall_flash","current"),{closed:true,sold,burden,closedAt:Date.now()});
 state.flash={...f,closed:true,sold,burden};
 log(Number(f.remaining)>0?"⏰ 특가 종료 · 미판매 "+f.remaining+"개 · 재고 부담 "+money(burden):"✅ 특가 완판 · "+f.qty+"개");
}
async function maybeStartFlash(){
 if(flashActive()||!state.products.length||!chance(0.004))return;
 if(state.flash&&!state.flash.closed)await endFlash();
 const pool=state.products.filter(p=>Number(p.stock)>=10&&Number(p.cost)>0);if(!pool.length)return;
 const p=pick(pool),qty=Math.min(Number(p.stock),rand(5,20)),flashPrice=Math.round(Number(p.cost)*1.1/100)*100;
 const f={productId:String(p.id),productName:p.name,cost:Number(p.cost),price:flashPrice,qty,remaining:qty,endsAt:now()+rand(60,180)*60000,startedAt:now(),reason:pick(["매입처 재고 처분 제안","창고 정리 한정 초특가","유통기한 임박 물량"]),closed:false};
 await setDoc(doc(db,"shoppingmall_flash","current"),f);state.flash=f;
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"offer",category:"판매 제안",title:"재고 처분 제안",name:"매입처 영업팀",text:p.name+" "+qty+"개 재고 처분 제안이 들어왔어요. 한정 특가로 판매할 수 있어요.",rating:0,userId:null,productId:"",productName:"",images:[],image:"",option:"",createdAt:now(),status:"미답변",simulated:true});
 log("⚡ 돌발 특가: "+p.name+" "+money(flashPrice)+" · "+qty+"개 · "+f.reason);
}
async function maybeStartViral(){
 if(viralActive()||!state.products.length||!chance(0.005))return;
 const pool=state.products.filter(p=>Number(p.stock)>=5);if(!pool.length)return;
 const p=pick(pool),v={productId:String(p.id),productName:p.name,startedAt:now(),peakH:rand(4,10),decayH:rand(24,60),strength:rand(3,8),longTerm:chance(0.3)};
 await setDoc(doc(db,"shoppingmall_viral","current"),v);state.viral=v;state.viralEndLogged=false;
 log("📣 SNS 화제: "+p.name+(v.longTerm?" (롱런 가능)":""));
}
const CATS=["문구","키링","생활소품","패션잡화","가챠","쿠지","피규어"];
const catOfProduct=p=>p.category||p.type||"기타";
const affinityOf=(c,key)=>Number((c.affinity||{})[key]||0);
const monthKey=t=>{const d=new Date(t);return d.getFullYear()+"-"+(d.getMonth()+1)};
const monthSpentOf=(c,t=now())=>c.monthKey===monthKey(t)?Number(c.monthSpent||0):0;
const tierOf=(c,t=now())=>(TIERS.find(x=>monthSpentOf(c,t)>=x.monthly)||{name:"브론즈"}).name;
const dayMs = 86400000;
const surnames = "김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민".split("");
const given = ["서윤","민지","지우","하늘","수아","예은","유나","지안","도윤","하린","시우","나연","현우","은채","채원","유찬","소율","준호","태양","다은","재민","세린","민서","건우"];
const personas = [
  {type:"취향 수집가",job:"대학생",budget:35000,patience:0.85,impulse:0.25,price:0.8,interests:["문구","키링","생활소품"]},
  {type:"충동 구매형",job:"직장인",budget:90000,patience:0.25,impulse:0.9,price:0.3,interests:["패션잡화","키링","가챠"]},
  {type:"가격 비교형",job:"대학생",budget:22000,patience:0.9,impulse:0.15,price:0.95,interests:["문구","생활소품"]},
  {type:"선물 구매형",job:"회사원",budget:75000,patience:0.6,impulse:0.65,price:0.45,interests:["생활소품","패션잡화"]},
  {type:"랜덤박스 수집가",job:"프리랜서",budget:60000,patience:0.4,impulse:0.8,price:0.4,interests:["가챠","쿠지","키링"]},
  {type:"미니멀 소비형",job:"대학원생",budget:30000,patience:0.95,impulse:0.1,price:0.85,interests:["문구","생활소품"]},
  {type:"단골 VIP",job:"디자이너",budget:150000,patience:0.8,impulse:0.7,price:0.2,interests:["문구","패션잡화","생활소품"]},
  {type:"후기 꼼꼼형",job:"사무직",budget:45000,patience:0.9,impulse:0.35,price:0.65,interests:["문구","키링","생활소품"]},
  {type:"새벽 쇼핑형",job:"교대 근무자",budget:50000,patience:0.45,impulse:0.6,price:0.5,interests:["패션잡화","가챠"]},
  {type:"대량 구매형",job:"소품샵 운영자",budget:250000,patience:0.75,impulse:0.55,price:0.35,interests:["문구","생활소품","패션잡화"]},
  {type:"품절 대기 고객",job:"직장인",budget:60000,patience:0.7,impulse:0.5,price:0.5,interests:["키링","가챠","문구"],waitlist:true},
  {type:"변덕쟁이",job:"대학생",budget:40000,patience:0.5,impulse:0.6,price:0.5,interests:["키링","가챠"],alt:["생활소품","패션잡화"]},
  {type:"수집광",job:"대학원생",budget:70000,patience:0.8,impulse:0.6,price:0.4,interests:["키링","가챠","문구"],collector:true,waitlist:true}
];
const SPEECH=[
 {id:"polite",desc:"정중한 존댓말(~합니다, ~드립니다)",q:["배송은 보통 며칠 정도 소요되는지 문의드립니다.","실물 색상이 사진과 동일한지 확인 부탁드립니다.","재입고 예정이 있는지 알려주시면 감사하겠습니다."],r:["포장 상태가 깔끔했고 만족스럽게 사용하고 있습니다.","상품 품질이 기대 이상이어서 재구매 의사가 있습니다.","배송도 빠르고 구성이 좋았습니다. 감사합니다."]},
 {id:"casual",desc:"친근한 해요체, ㅎㅎ 정도의 가벼운 표현",q:["색감이 사진이랑 비슷한가요? ㅎㅎ","배송 얼마나 걸려요?","이거 재입고 되나요? 궁금해요!"],r:["생각보다 예뻐서 만족해요 ㅎㅎ","포장 꼼꼼하게 해주셔서 좋았어요!","친구 선물로도 괜찮을 것 같아요."]},
 {id:"banmal",desc:"반말 메모체(~함, ~인듯, ~임)",q:["사진이랑 색 똑같음? 궁금함","배송 며칠 걸림?","재입고 언제쯤인지 아는 사람"],r:["생각보다 괜찮음. 포장도 굿","가격 대비 만족함 ㅇㅇ","퀄 나쁘지 않음. 재구매 의사 있음"]},
 {id:"short",desc:"극단적으로 짧은 단답",q:["배송 언제","색 사진이랑 같나요","재입고?"],r:["좋아요","만족","괜찮네요"]},
 {id:"cute",desc:"ㅠㅠ, ~~, 이모티콘이 많은 귀여운 말투",q:["이거 너무 귀여운데 재입고 되나요ㅠㅠ?","배송 빨리 와요~~? 선물이라 급해요ㅠ","실물 색감 사진이랑 같아요?? 두근두근"],r:["진짜 너무 예뻐요ㅠㅠ 책상 위에 올려놨어요~~","포장도 귀엽고 완전 만족이에요!!","하나 더 사고 싶어요 ㅎㅎㅎ 최고~"]},
 {id:"detail",desc:"꼼꼼하게 따져 묻는 말투(크기, 소재 등을 구체적으로)",q:["정확한 크기와 소재가 어떻게 되나요? 상세페이지에 없어서요.","교환·반품 시 배송비는 누가 부담하나요?","재고가 적다고 되어 있는데 추가 입고 일정이 있나요?"],r:["마감 상태 확인했는데 접합부도 깔끔하고 소재도 설명 그대로예요. 다만 박스가 약간 눌려 왔어요.","사진 대비 색상은 90% 정도 일치하고 크기는 설명과 동일했습니다.","가격 대비 구성 괜찮고, 포장 완충재도 충분했어요."]},
 {id:"slang",desc:"인터넷 줄임말과 유행어(ㄹㅇ, ㅇㅈ, 개이득)",q:["이거 실물 ㄹㅇ 사진 같음?","배송 언제 옴 ㅠ","재입고 ㄱㄴ?"],r:["ㄹㅇ 가성비 굿 ㅇㅈ","포장 개꼼꼼함 인정","생각보다 퀄 좋아서 개이득"]},
 {id:"dialect",desc:"경상도·전라도 등 사투리",q:["이거 색깔이 사진캉 똑같은교?","배송은 을매나 걸리능가요잉?","재입고 언제 되는지 아는 사람 없능교?"],r:["생각보다 이뿌네예. 포장도 잘 왔심더","거시기 물건 참말로 맘에 드요잉","마 이 가격에 이정도면 괜찮네예"]},
 {id:"senior",desc:"중장년 말투, 단정한 문장과 선물 목적 언급",q:["선물용으로 구입하려고 합니다. 포장 가능한가요.","주문하면 언제쯤 도착하나요.","크기가 어느 정도인지 알려주세요."],r:["딸 선물로 샀는데 아주 좋아하네요. 감사합니다.","물건이 튼튼하고 포장도 잘 왔어요.","설명서대로 잘 왔습니다. 다음에 또 주문하겠습니다."]},
 {id:"mixed",desc:"영어 단어를 섞어 쓰는 말투(완전 satisfied)",q:["이거 restock 언제 돼요?","shipping 얼마나 걸리는지 궁금해요","color가 사진이랑 same한가요?"],r:["design 완전 취저고 quality도 good이에요","packaging이 생각보다 neat해서 satisfied!","gift로 샀는데 반응 완전 good이었어요"]}
];
const hashStr=s=>{let h=0;for(const ch of String(s||""))h=(h*31+ch.charCodeAt(0))>>>0;return h};
const speechOf=c=>SPEECH.find(x=>x.id===c.speech)||SPEECH[hashStr(c.name)%SPEECH.length];
const speechMsg=(c,kind)=>pick(speechOf(c)[kind]);
const PAY = ["가상 카드 결제","카카오페이","네이버페이","토스페이","계좌이체","PAYCO"];
const timeScale=()=>{const v=Number(localStorage.getItem("shoppingmall_time_scale"));return v>0?v:1};
const state = {running:false,timer:null,nextVisitAt:0,products:[],coupons:[],customers:[],clock:Date.now(),dayKey:"",dailyCount:0,stats:{visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0},weather:{label:"날씨 확인 중",effect:0,code:null,updatedAt:0,location:"인천"},auctions:[],aiCalls:0,logs:[]};

const panel = document.createElement("section");
panel.id = "autonomousAiPanel";
panel.style.cssText = "position:relative;width:100%;max-width:100%;box-sizing:border-box;max-height:none;overflow:visible;background:#171717;color:#fff;border:1px solid #444;border-radius:14px;padding:16px;font:13px/1.55 system-ui;box-shadow:none";
panel.innerHTML = `
  <header style="display:flex;align-items:center;justify-content:space-between;gap:8px"><strong style="font-size:16px">✦ 자율형 AI 고객 시뮬레이터</strong><span style="font-size:11px;color:#aaa">ADMIN TOOL</span></header>
  <div id="aiBody">
    <p id="aiStatus" style="color:#bbb;margin:8px 0">상품과 고객 데이터를 불러올 준비가 됐어.</p>\n    <label style="display:block;font-size:11px;color:#bbb;margin:8px 0 4px">Gemini API 키 (칸마다 하나씩)</label><div id="aiKeyList" style="display:grid;gap:6px"></div><div style="display:flex;gap:6px;margin-top:6px"><button id="aiAddKey" type="button" style="flex:1;background:#333;color:#fff;border:1px solid #555;border-radius:8px;padding:9px">＋ 키 추가</button><button id="aiSaveKey" type="button" style="background:#555;color:#fff;border:0;border-radius:8px;padding:0 14px">저장</button></div><p style="font-size:10px;color:#999;margin:4px 0">한 키의 한도가 다 차면 다음 키로 자동 전환해. 페이지를 닫았던 동안의 방문은 다음에 열 때 채워 넣어(최대 48시간).</p>\n    <div id="aiWeather" style="background:#242424;border-radius:10px;padding:8px 10px;margin:8px 0;color:#ddd">🌤️ 날씨 확인 중 · 인천 기준</div>\n    <div id="aiStats" style="background:#242424;border-radius:10px;padding:10px;line-height:1.8"></div>
    <div style="display:flex;gap:7px;margin-top:10px">
      <select id="aiSpeed" style="border:1px solid #ddd;border-radius:9px;padding:9px;background:#fff"><option value="1">1배속</option><option value="6">6배속</option><option value="12">12배속</option><option value="24">24배속</option><option value="48">48배속</option></select>
      <button id="aiStart" style="flex:1;background:#7563e8;color:white;border:0;border-radius:9px;padding:10px;font-weight:700">시뮬레이션 시작</button>
      <span style="align-self:center;color:#bbb;font-size:11px;padding:0 6px">방문 시점 완전 랜덤</span>
    </div>
    <p style="font-size:11px;color:#999;margin:8px 0">현실 시간 동기화 · 방문 간격 랜덤 · 가상 주문 · 실결제 없음</p><button id="aiReset" type="button" style="width:100%;margin-top:8px;background:#4a2929;color:#ffdede;border:1px solid #744;border-radius:9px;padding:10px">AI 고객 데이터 초기화</button><p style="font-size:10px;color:#999;margin:5px 0">주문·결제·후기·AI 고객·활동 기록을 모두 삭제하고 판매량은 0으로, 상품·재고는 유지는 유지해.</p>
    <div id="aiLog" style="max-height:190px;overflow:auto;border-top:1px solid #444;margin-top:8px;padding-top:8px;color:#ddd"></div>
  </div>`;
function mountAiSimulator(){const mount=document.querySelector("#aiSimulatorMount");if(mount&&!mount.contains(panel))mount.appendChild(panel)}
mountAiSimulator();
document.addEventListener("ai-simulator-mount",mountAiSimulator);
new MutationObserver(mountAiSimulator).observe(document.body,{childList:true,subtree:true});
const KEY_STORE="shoppingmall_gemini_api_keys";
const savedKeys=()=>{try{const k=JSON.parse(localStorage.getItem(KEY_STORE));if(Array.isArray(k))return k}catch{}const old=localStorage.getItem("shoppingmall_gemini_api_key");return old?old.split(/[\s,]+/).filter(Boolean):[]};
function addKeyRow(v=""){const row=document.createElement("div");row.style.cssText="display:flex;gap:6px";const inp=document.createElement("input");inp.type="password";inp.className="aiKeyInput";inp.autocomplete="off";inp.placeholder="AIza...";inp.value=v;inp.style.cssText="box-sizing:border-box;min-width:0;flex:1;padding:9px;border-radius:8px;border:1px solid #555;background:#242424;color:white";const del=document.createElement("button");del.type="button";del.textContent="✕";del.style.cssText="background:#4a2929;color:#fff;border:0;border-radius:8px;padding:0 11px";del.onclick=()=>row.remove();row.append(inp,del);$("#aiKeyList").append(row);}
(savedKeys().length?savedKeys():[""]).forEach(k=>addKeyRow(k));
$("#aiAddKey").onclick=()=>addKeyRow("");
$("#aiSpeed").value=String(timeScale());$("#aiSpeed").onchange=e=>{
 const previous=Number(localStorage.getItem("shoppingmall_time_scale"))||1;
 resetGameClockAnchor();
 localStorage.setItem("shoppingmall_time_scale",e.target.value);
 if(state.running){
  clearTimeout(state.timer);
  state.timer=setTimeout(tick,Math.max(250,(state.nextVisitAt-now())/timeScale()));
 }
 log("⏩ "+e.target.value+"배속 적용 · 시뮬레이션 시간도 "+e.target.value+"배로 진행");
};
$("#aiSaveKey").onclick=()=>{const keys=[...new Set([...panel.querySelectorAll(".aiKeyInput")].map(i=>i.value.trim()).filter(Boolean))];localStorage.setItem(KEY_STORE,JSON.stringify(keys));localStorage.removeItem("shoppingmall_gemini_api_key");keyRest.clear();log("Gemini API 키 "+keys.length+"개를 저장했어.");};
const log = message => { const entry={at:state.clock||Date.now(),message};state.logs.unshift(entry);state.logs=state.logs.slice(0,40);const el=document.createElement("div");el.textContent=new Date(entry.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+" · "+message;el.style.cssText="padding:4px 0;border-bottom:1px solid #333";$("#aiLog").prepend(el);while($("#aiLog").children.length>35)$("#aiLog").lastChild.remove(); };
function render(){
 $("#aiStatus").textContent=state.running?"● 자율 영업 중":"○ 영업 대기";
 $("#aiStats").innerHTML="오늘 방문 <b>"+state.dailyCount+"명</b> · 누적 방문 "+state.stats.visits+"<br>주문 "+state.stats.orders+"건 · 장바구니 "+state.stats.carts+"건 · 이탈 "+state.stats.abandoned+"건<br>매출 <b>"+money(state.stats.sales)+"</b> · 문의 "+state.stats.questions+" · 후기 "+state.stats.reviews+"<br>Gemini 호출 "+state.aiCalls+"회";
 $("#aiStart").textContent=state.running?"영업 종료":"시뮬레이션 시작";
}
function describeWeather(code,precipitation,probability){
 const rainyCodes=[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99];
 if(rainyCodes.includes(Number(code))||Number(precipitation)>=0.5||Number(probability)>=50)return {label:"비 오는 날",effect:0.30};
 if([0,1].includes(Number(code))&&Number(probability)<20&&Number(precipitation)<0.5)return {label:"맑고 쨍쨍한 날",effect:-0.15};
 if(Number(code)===2||Number(code)===3)return {label:"구름 낀 날",effect:0};
 return {label:"흐리거나 보통 날씨",effect:0};
}
async function refreshWeather(){
 const cached=localStorage.getItem("shoppingmall_ai_weather_cache");if(cached){try{const w=JSON.parse(cached);if(Date.now()-Number(w.updatedAt||0)<3*60*60*1000){state.weather=w;render();return}}catch{}}
 try{
  const url="https://api.open-meteo.com/v1/forecast?latitude=37.4563&longitude=126.7052&current=temperature_2m,precipitation,weather_code&daily=precipitation_sum,precipitation_probability_max,weather_code&timezone=Asia%2FSeoul&forecast_days=1";
  const response=await fetch(url,{cache:"no-store"});
  if(!response.ok)throw new Error("날씨 정보를 가져오지 못했어");
  const data=await response.json(),daily=data.daily||{},current=data.current||{};
  const forecastCode=daily.weather_code?.[0]??current.weather_code;
  const rain=daily.precipitation_sum?.[0]??current.precipitation??0;
  const probability=daily.precipitation_probability_max?.[0]??0;
  const weather=describeWeather(forecastCode,rain,probability);
  state.weather={...weather,code:forecastCode,precipitation:rain,probability,temperature:current.temperature_2m,updatedAt:Date.now(),location:"인천"};localStorage.setItem("shoppingmall_ai_weather_cache",JSON.stringify(state.weather));
  render();
 }catch(error){console.warn("weather lookup failed",error);state.weather={label:"날씨 정보 연결 실패",effect:0,code:null,updatedAt:Date.now(),location:"인천"};render();}
}
async function loadData(){
 const [ps,cs,us,clockSnap,activitySnap,orderSnap]=await Promise.all([
  getDocs(collection(db,"shoppingmall_products")),
  getDocs(collection(db,"shoppingmall_coupons")),
  getDocs(collection(db,"shoppingmall_ai_customers")),
  getDoc(doc(db,"shoppingmall_ai_clock","current")),
  getDocs(collection(db,"shoppingmall_ai_activity")),
  getDocs(collection(db,"shoppingmall_orders"))
 ]);
 state.products=ps.docs.map(d=>({id:d.id,...d.data()}));
 state.coupons=cs.docs.map(d=>({id:d.id,...d.data()})).filter(c=>c.active!==false);
 state.customers=us.docs.map(d=>({id:d.id,...d.data()}));
 const aucSnap=await getDocs(collection(db,"shoppingmall_auctions"));state.auctions=aucSnap.docs.map(d=>({id:d.id,...d.data()}));
 const rvSnap=await getDocs(collection(db,"shoppingmall_reviews"));state.reviewCache=rvSnap.docs.map(d=>({id:d.id,...d.data()}));
 const activities=activitySnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0));
 const aiOrders=orderSnap.docs.map(d=>({id:d.id,...d.data()})).filter(o=>o.aiCustomer===true||o.simulated===true&&o.aiCustomerId);
 state.stats={visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0};
 for(const a of activities){
  if(a.action==="visit")state.stats.visits++;
  else if(a.action==="purchase")state.stats.orders++;
  else if(a.action==="add_to_cart")state.stats.carts++;
  else if(a.action==="leave")state.stats.abandoned++;
  else if(a.action==="question")state.stats.questions++;
  else if(a.action==="review")state.stats.reviews++;
  else if(a.action==="payment_failed")state.stats.failures++;
 }
 state.stats.sales=aiOrders.filter(o=>o.status!=="결제 실패"&&o.paymentStatus!=="가상 결제 실패").reduce((sum,o)=>sum+Number(o.total||0),0);
 state.logs=activities.slice(-35).reverse().map(a=>({at:Number(a.createdAt)||Date.now(),message:activityMessage(a)}));
 $("#aiLog").innerHTML="";
 for(const entry of state.logs){const el=document.createElement("div");el.textContent=new Date(entry.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+" · "+entry.message;el.style.cssText="padding:4px 0;border-bottom:1px solid #333";$("#aiLog").append(el);}
 const today=localDayKey(Date.now());
 const saved=clockSnap.exists()?clockSnap.data():null;
 if(saved?.dayKey===today){state.dayKey=today;state.dailyCount=Number(saved.dailyCount)||0;state.nextVisitAt=Number(saved.nextVisitAt)||0;}
 else{state.dayKey=today;state.dailyCount=0;state.nextVisitAt=Number(saved?.nextVisitAt)||0;await persistClock();}
 render();
}
function activityMessage(a){
 const d=a.details||{},name=a.customerName||"가상 고객";
 if(a.action==="visit")return "👤 "+name+" 방문";
 if(a.action==="purchase")return "💳 "+name+" 구매 · "+(d.productName||"상품")+" · "+money(d.total||0);
 if(a.action==="add_to_cart")return "🛒 "+name+" · "+(d.productName||"상품")+" 장바구니 담고 이탈";
 if(a.action==="leave")return name+" 상품 구경 후 이탈";
 if(a.action==="question")return "❓ "+name+" 상품 문의";
 if(a.action==="review")return "⭐ "+name+" 구매 후기";
 if(a.action==="payment_failed")return "⚠️ "+name+" 결제 실패";
 if(a.action==="view_product")return name+" 상품 조회 · "+(d.productName||"");
 return name+" · "+a.action;
}
function createPersona(){
 const p=pick(personas),name=pick(surnames)+pick(given);
 return {name,age:rand(19,39),job:p.job,type:p.type,budget:p.budget,patience:p.patience,impulse:p.impulse,priceSensitivity:p.price,interests:p.interests,speech:pick(SPEECH).id,visits:0,orders:0,totalSpent:0,favoriteProductIds:[],memory:[],createdAt:now(),lastVisit:0,waitlist:!!p.waitlist,alt:p.alt||[],collector:!!p.collector,series:"",drifted:false,simulated:true};
}
async function maybeDrift(c){
  if(!c.alt?.length||c.drifted||(c.visits||0)<3||!chance(0.3))return;
  c.interests=c.alt;c.drifted=true;
  await saveProfile(c,{interests:c.alt,drifted:true});
  log("🔀 "+c.name+" 취향 변경 · "+c.alt.join(", "));
}
async function getCustomer(){
 if(state.customers.length&&chance(0.12)){
  const c=pick(state.customers);await maybeDrift(c);return {...c,isReturning:true};
 }
 const referrers=state.customers.filter(x=>(x.orders||0)>=1),rf=referrers.length&&chance(0.08)?pick(referrers):null;const c=createPersona();if(rf){c.referredBy=rf.id;c.interests=[...rf.interests];c.type="추천받은 "+c.type;log("🤝 "+rf.name+"님 추천으로 신규 고객 유입");}const ref=await addDoc(collection(db,"shoppingmall_ai_customers"),c);c.id=ref.id;state.customers.push(c);return c;
}
const price=p=>{const s=Number(p.salePrice||0);return s>0&&s<Number(p.price)?s:Number(p.price||0)};
function rankProduct(c,p){
 let score=1;
 if(c.interests?.includes(p.category)||c.interests?.includes(p.type))score+=3;
 if((c.favoriteProductIds||[]).includes(String(p.id)))score+=0.5;
 if((c.recentProductIds||[]).slice(-5).includes(String(p.id)))score-=7;
 const ratio=price(p)/Math.max(1,c.budget||30000);
 score+=ratio<0.45?2:ratio<0.8?1:ratio>1.5?-3:-1;
 score+=popularityOf(p);
 if(p.createdAt&&(Date.now()-Number(p.createdAt))*timeScale()<86400000)score+=1.5;
 if(state.fever&&state.fever.id===String(p.id)&&now()<state.fever.until)score+=6;
 if(Number(p.stock)<=0)score=-100;if(p.type==="limited"){score+=p.demand==="high"?5:p.demand==="low"?-2:1;if(p.rarity==="rare")score+=4;}
 const cat=catOfProduct(p);score+=Math.min(4,affinityOf(c,cat)*0.4);if(p.genre)score+=Math.min(3,affinityOf(c,"g:"+p.genre)*0.5);if(c.lastCategory===cat)score+=0.5;
 if(score>0)score*=viralMult(p);
 if(flashFor(p))score*=2;
 return score;
}
function chooseProduct(c){
 const pool=state.products.filter(p=>Number(p.stock)>0&&(!p.endDate||p.endDate>=new Date().toISOString().slice(0,10))&&!(p.type==="limited"&&p.saleOpenAt&&now()<new Date(p.saleOpenAt).getTime()));
 const ranked=pool.map(p=>({p,score:Math.max(0.2,rankProduct(c,p))}));if(!ranked.length)return null;const total=ranked.reduce((s,x)=>s+x.score,0);let n=Math.random()*total;for(const x of ranked){n-=x.score;if(n<=0)return x.p}return ranked[ranked.length-1].p;
}
// 방문 상황: 같은 상품이라도 손님이 왜 왔는지에 따라 구매·문의·후기가 달라짐
const SITUATIONS=[
 {w:50},
 {w:8,buy:.12,label:"급하게 필요해서 왔어요"},
 {w:8,buy:-.04,q:true},
 {w:6,buy:.05,label:"선물 찾는 중"},
 {w:5,review:["배송이 너무 늦었어요.","박스가 찌그러져 왔어요.","사진이랑 색이 달라요."],rating:[1,2,2]},
 {w:5,q:true,ask:"재입고 언제쯤 되나요?"},
 {w:4,buy:.08,label:"친구가 추천해서요"},
 {w:4,buy:-.1,label:"구경하러 왔어요"}
];
const TOTAL_SIT=SITUATIONS.reduce((s,x)=>s+x.w,0);
function pickSituation(){let r=Math.random()*TOTAL_SIT;for(const x of SITUATIONS){if((r-=x.w)<=0)return x}return SITUATIONS[0]}
function reviewBoost(p){const rs=(state.reviewCache||[]).filter(r=>String(r.productId)===String(p.id)&&r.type==="review");if(!rs.length)return 0;const avg=rs.reduce((s,r)=>s+Number(r.rating||0),0)/rs.length,detail=rs.filter(r=>String(r.text||"").length>=40).length;return Math.max(-0.15,Math.min(0.15,(avg-3)*0.05+Math.min(detail,3)*0.03));}
function repBoost(){return Math.max(-0.1,Math.min(0.1,Number(localStorage.getItem("shoppingmall_reputation")||0)*0.005));}
function feverBoost(p){return state.fever&&state.fever.id===String(p.id)&&Date.now()<state.fever.until?0.15:0;}
function trendBoost(c,p){let b=0;const ints=c.interests||[];if(state.niche&&String(state.niche.id)===String(p.id)&&ints.includes(p.category))b+=0.2;if(state.contagion&&now()<state.contagion.until&&p.category===state.contagion.cat&&ints.includes(p.category))b+=0.08;if(c.collector&&c.series&&p.genre===c.series)b+=0.1;return b;}
function seasonBoost(p){const d=new Date(now()),m=d.getMonth()+1,day=d.getDate();if(m===11&&day>=20||m===12&&day<=2)return 0.1;if(m===12&&day>=15)return 0.08;if(m===3&&day<=15&&p.category==="문구")return 0.1;return 0;}
function localDecision(customer,product,sit={}){
 const ratio=price(product)/Math.max(1,Number(customer.budget)||30000);
 let buy=0.03+Number(customer.impulse||0.4)*0.14+(state.weather.effect||0)*0.3;
 buy+=TIER_BENEFIT[tierOf(customer)].buy;
 const cat=catOfProduct(product);if(affinityOf(customer,cat)>=3)buy+=0.03;if((customer.memory||[]).slice(-5).some(m=>/실패|지연/.test(m)))buy-=0.03;
 if(ratio>1)buy-=Math.min(0.35,(ratio-1)*0.18+Number(customer.priceSensitivity||0.5)*(1-TIER_BENEFIT[tierOf(customer)].price)*0.08);
 if(product.type==="limited"){if(product.demand==="high")buy+=0.12;if(product.rarity==="rare")buy+=0.10;if(product.demand==="low"&&product.rarity!=="rare")buy-=0.12;}
 buy=Math.max(0.02,Math.min(0.72,buy+(sit.buy||0)+reviewBoost(product)+repBoost()+feverBoost(product)+trendBoost(customer,product)+seasonBoost(product)));
 const vm=viralMult(product);if(vm>1)buy=Math.min(0.85,buy*vm);
 if(flashFor(product))buy=Math.min(0.9,buy+0.25);
 const r=Math.random();if(r<buy)return {action:"purchase",quantity:(ratio<0.45&&customer.impulse>0.7)||(tierOf(customer)==="다이아"&&chance(0.3))?2:1};
 if(sit.review&&r<buy+0.3)return {action:"review",message:pick(sit.review),rating:pick(sit.rating)};
 if(sit.q&&r<buy+0.3)return {action:"question",message:sit.ask||speechMsg(customer,"q")};
 if(vm>1.5&&chance(0.15))return {action:"question",message:speechMsg(customer,"q")};
 if(r<buy+0.10)return {action:"cart"};
 if(r<buy+0.13)return {action:"question",message:speechMsg(customer,"q")};
 return {action:"leave"};
}
const keyRest=new Map(); // 키별 다시 써볼 수 있는 시각
const geminiKeys=()=>savedKeys();
async function callGemini(prompt,config){
 const keys=geminiKeys();
 if(!keys.length)throw new Error("Gemini API 키를 먼저 입력하고 저장해 줘.");
 let last="모든 키의 한도가 찼어. 잠시 뒤 다시 시도해.";
 for(let i=0;i<keys.length;i++){
  if(Date.now()<(keyRest.get(keys[i])||0))continue;
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":keys[i]},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.3,maxOutputTokens:80,...config}})});
  const data=await response.json().catch(()=>({}));
  if(response.ok){state.aiCalls++;return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text||"{}");}
  last=data.error?.message||"Gemini API 연결 실패";
  const badKey=response.status===401||response.status===403||/api key/i.test(last);
  if(response.status!==429&&!badKey)break;
  keyRest.set(keys[i],Date.now()+(badKey?24*3600000:3600000));
  log("🔑 "+(i+1)+"번 키 "+(badKey?"사용 불가":"한도 초과")+(i+1<keys.length?" · 다음 키로 전환":""));
 }
 throw new Error(last);
}
// 인기 점수(0~10): 6시간에 한 번만 AI에게 묻고 저장해 둬서 토큰을 아낌
const POP_KEY="shoppingmall_ai_popularity";
async function refreshPopularity(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(POP_KEY))||{}}catch{}
 state.popularity=saved.scores||{};
 if(Date.now()-Number(saved.at||0)<12*3600000)return;
 const list=state.products.filter(p=>Number(p.stock)>0).sort((a,b)=>Number(b.sold||0)-Number(a.sold||0)).slice(0,40).map(p=>[String(p.id),String(p.name||"").slice(0,30),p.category||p.type||"",price(p),Number(p.sold||0)]);
 if(!list.length)return;
 localStorage.setItem(POP_KEY,JSON.stringify({at:Date.now(),scores:state.popularity})); // 실패해도 바로 다시 부르지 않음
 try{
  const out=await callGemini("한국 굿즈샵 상품 목록 [id,이름,분류,가격,판매량]이야. 판매량과 한국에서의 캐릭터·굿즈 인기를 보고 각 상품의 인기 점수를 0~10 정수로 매겨. {\"id\":점수} JSON만 반환.\n"+JSON.stringify(list),{temperature:0.1,maxOutputTokens:350});
  state.popularity=out;localStorage.setItem(POP_KEY,JSON.stringify({at:Date.now(),scores:out}));
  log("📈 인기 상품 분석 갱신");
 }catch(error){log("인기 분석 실패 · "+error.message);}
}
function popularityOf(p){
 const top=Math.max(1,...state.products.map(x=>Number(x.sold||0)));
 return Math.min(10,Math.max(0,Number(state.popularity?.[String(p.id)])||0))*0.5+Number(p.sold||0)/top*1;
}
async function askGemini(customer,product,stage){
 try{
  const prompt=[
   "너는 한국 온라인 굿즈 쇼핑몰을 실제 사람처럼 이용하는 가상 고객 에이전트야.",
   "고객 프로필과 최근 기억을 바탕으로 이번 방문에서 자연스럽고 일관된 행동 하나를 결정해.",
   "반드시 JSON 객체 하나만 반환해. 마크다운이나 설명은 쓰지 마.",
   "허용 action: purchase, cart, leave, browse, question, review, payment_failed.",
   "구매 가능 여부는 예산, 상품 가격, 성격, 이전 구매 기억을 고려해. 항상 구매하지 말고 현실적인 확률로 결정해.",
   "question/review일 때는 자연스러운 한국어 구어체 한두 문장으로 message를 작성해. 과장된 광고 문구는 금지.",
   "한정수량 상품은 판매 오픈 전에는 구매할 수 없어. 오픈된 한정수량 상품은 인기도가 높고 희귀도가 높을수록 고객들이 빠르게 구매하려는 경향이 있어. 인기도가 낮고 일반 매물이면 구매하지 않고 재고가 남을 수 있어. 재고가 적으면 수량을 초과하지 마. 날씨 효과는 구매 행동에 반영해. 비 오는 날에는 평소보다 구매·장바구니 선택을 약 30%p 더 적극적으로 하고, 맑고 쨍쨍한 날에는 구매·장바구니 선택을 약 15%p 줄여.",
   "quantity는 1~3 정수, rating은 1~5 정수로 반환해.","message는 customer.speech 말투를 확실히 반영해서 쓰고, 상투적인 문장은 피해.",
   `JSON 형식: {"action":"purchase","quantity":1,"rating":5,"message":""}`,
   "stage: "+stage,
   "today weather: "+JSON.stringify({label:state.weather.label,effect:state.weather.effect,temperature:state.weather.temperature,precipitation:state.weather.precipitation,precipitationProbability:state.weather.probability}),
   "customer: "+JSON.stringify({name:customer.name,age:customer.age,job:customer.job,persona:customer.type,speech:speechOf(customer).desc,budget:customer.budget,patience:customer.patience,impulse:customer.impulse,priceSensitivity:customer.priceSensitivity,interests:customer.interests,memory:(customer.memory||[]).slice(-2),visits:customer.visits||0,orders:customer.orders||0}),
   "selected product: "+JSON.stringify(product?{id:String(product.id),name:product.name,category:product.category,price:price(product),description:product.desc,stock:product.stock}:null),
   "available products: "+JSON.stringify(state.products.filter(p=>Number(p.stock)>0).slice(0,5).map(p=>[String(p.id),p.name,p.category,price(p)]))
  ].join("\n");
  return await callGemini(prompt,{temperature:0.3,maxOutputTokens:80});
 }catch(error){console.warn("AI decision fallback:",error);log("Gemini 오류 · "+(error.message||"응답 실패"));return null;}
}

async function recordActivity(c,action,details={}){
 await addDoc(collection(db,"shoppingmall_ai_activity"),{customerId:c.id,customerName:c.name,persona:c.type,action,details,createdAt:now(),simulated:true});
}
async function saveProfile(c,patch){
 Object.assign(c,patch);
 const before=c.tier||"브론즈",after=tierOf(c,now());
 if(after!==before){c.tier=after;patch={...patch,tier:after};log("🏅 "+c.name+" "+before+" → "+after+" 등급 변경");}
 const stored=state.customers.find(x=>String(x.id)===String(c.id));if(stored)Object.assign(stored,patch);
 if(c.id)await updateDoc(doc(db,"shoppingmall_ai_customers",c.id),patch);
}
async function writeReview(c,p,question=false,decision={}){
 state.reviewCache=[...(state.reviewCache||[]),{productId:String(p.id),type:question?"question":"review",rating:question?0:Number(decision.rating||5),text:String(decision.message||"")}];
 const text=String(decision.message||"").slice(0,500)||speechMsg(c,question?"q":"r");
 await addDoc(collection(db,"shoppingmall_reviews"),{title:question?"상품 문의":"구매 후기",option:"",images:[],productId:String(p.id),productName:p.name,type:question?"question":"review",category:question?"상품":"후기",name:c.name,text,rating:question?0:Number(decision.rating||5),image:"",createdAt:now(),status:"미답변",simulated:true,aiCustomerId:c.id});
 if(question)state.stats.questions++;else state.stats.reviews++;
 await recordActivity(c,question?"question":"review",{productId:String(p.id),text});
 log((question?"❓ ":"⭐ ")+c.name+" "+(question?"문의":"후기")+" · "+p.name);
}
async function createOrder(c,p,decision){
 const fl=flashFor(p),qty=Math.max(1,Math.min(3,Number(decision.quantity)||1,Number(p.stock)||1,fl?Number(fl.remaining):99));
 const today=new Date(now()).toISOString().slice(0,10),generalCoupons=state.coupons.filter(x=>!x.memberUid&&x.active!==false&&(!x.expiresAt||x.expiresAt>=today)),subtotal=(fl?Number(fl.price):price(p))*qty,mine=state.coupons.find(x=>String(x.memberUid)===String(c.id)&&x.active!==false&&(!x.expiresAt||x.expiresAt>=today)),coupon=mine||(generalCoupons.length&&chance(.18)?pick(generalCoupons):null);
 let discount=0;
 if(coupon){const val=Number(coupon.value||coupon.amount||0);discount=coupon.kind==="percent"?Math.floor(subtotal*val/100):Math.min(subtotal,val);if(coupon.minimumOrder&&subtotal<Number(coupon.minimumOrder))discount=0;if(coupon.maxDiscount)discount=Math.min(discount,Number(coupon.maxDiscount));}
 const shipping=subtotal-discount>=50000?0:3000,total=subtotal-discount+shipping;
 const failed=decision.action==="payment_failed"||chance(.025);
 const order={userId:null,items:[{id:p.id,name:p.name,cost:p.cost!=null&&p.cost!==""?Number(p.cost):null,price:fl?Number(fl.price):price(p),qty,optionText:"기본",variantKey:"",image:p.image||"",kind:"goods"}],subtotal,discount,shippingFee:shipping,pointUsed:0,pointsEarned:failed?0:Math.floor(total*TIER_BENEFIT[tierOf(c)].point),total:failed?0:total,requestedTotal:total,coupon:coupon?.code||"",status:failed?"결제 실패":"결제 완료",paymentStatus:failed?"가상 결제 실패":"가상 결제 완료",paymentMethod:pick(PAY),paymentReference:"AI-SIM-"+Date.now(),paymentMode:"simulation",date:new Date(now()).toLocaleString("ko-KR"),createdAt:now(),customer:{name:c.name,phone:"SIM-"+c.id.slice(-8),postcode:"00000",address:"가상 배송지",memo:"AI 가상 고객 주문"},simulated:true,aiCustomer:true,aiCustomerId:c.id,customerType:c.type,customerTier:tierOf(c),cancelRequested:!failed&&chance(.035)};
 const ref=await addDoc(collection(db,"shoppingmall_orders"),order);
 if(!failed){state.contagion={cat:p.category,until:now()+3*3600000};await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Math.max(0,Number(p.stock)-qty),sold:Number(p.sold||0)+qty});p.stock=Math.max(0,Number(p.stock)-qty);p.sold=Number(p.sold||0)+qty;state.stats.orders++;state.stats.sales+=total;c.orders=(c.orders||0)+1;c.totalSpent=(c.totalSpent||0)+total;
 const tierBefore=tierOf(c),earned=Math.floor(total*TIER_BENEFIT[tierBefore].point),prev=monthSpentOf(c);
 c.monthKey=monthKey(now());c.monthSpent=prev+total;c.points=(c.points||0)+earned;
 if(mine){await updateDoc(doc(db,"shoppingmall_coupons",mine.id),{active:false,usedAt:now()});mine.active=false;}
 if(chance(TIER_BENEFIT[tierBefore].coupon)){const exp=new Date(now()+30*dayMs).toISOString().slice(0,10),code="MEM"+Math.random().toString(36).slice(2,8).toUpperCase();const cref=await addDoc(collection(db,"shoppingmall_coupons"),{code,kind:"percent",value:TIER_BENEFIT[tierBefore].off,minimumOrder:0,maxDiscount:0,memberUid:c.id,expiresAt:exp,active:true,simulated:true});state.coupons.push({id:cref.id,code,kind:"percent",value:TIER_BENEFIT[tierBefore].off,memberUid:c.id,expiresAt:exp,active:true});log("🎟 "+c.name+" "+tierBefore+" 전용 "+TIER_BENEFIT[tierBefore].off+"% 쿠폰 발급");}
 c.favoriteProductIds=[...new Set([...(c.favoriteProductIds||[]),String(p.id)])];if(fl){const left=Number(fl.remaining)-qty;await updateDoc(doc(db,"shoppingmall_flash","current"),{remaining:left});state.flash={...fl,remaining:left};if(left<=0)await endFlash();}const cat=catOfProduct(p),genreKey=p.genre?"g:"+p.genre:null;c.affinity={...(c.affinity||{}),[cat]:affinityOf(c,cat)+qty,...(genreKey?{[genreKey]:affinityOf(c,genreKey)+qty}:{})};c.lastCategory=cat;log("💳 "+c.name+" "+p.name+" "+money(total)+" 구매");}
 else{state.stats.failures++;log("⚠️ "+c.name+" 결제 실패 · "+p.name);}
 await recordActivity(c,failed?"payment_failed":"purchase",{orderId:ref.id,productId:String(p.id),total:failed?0:total});
 await saveProfile(c,{orders:c.orders,totalSpent:c.totalSpent,monthKey:c.monthKey,monthSpent:c.monthSpent||0,points:c.points||0,favoriteProductIds:c.favoriteProductIds,affinity:c.affinity,lastCategory:c.lastCategory,lastVisit:now(),memory:[...(c.memory||[]),failed?"결제 실패 경험":p.name+" 구매"].slice(-20)});

}

async function aiReview(c,p){
 const prompt=[
  "너는 한국 온라인 굿즈 쇼핑몰에서 상품을 구매하고 배송받은 가상 고객이야. 실제 고객처럼 짧은 구매 후기를 작성해.",
  "반드시 JSON 객체 하나만 반환해. 설명이나 마크다운은 쓰지 마.",
  '형식: {"rating":1~5 정수,"message":"후기 내용"}',
  "message는 한국어 1~2문장, 60자 이내로 작성해. 고객 말투: "+speechOf(c).desc,
  "상품의 실제 정보에 맞춰 디자인, 크기, 색감, 소재, 포장 중 알맞은 요소를 구체적으로 언급해. 정보에 없는 특징을 지어내지 말고 과장 광고도 쓰지 마.",
  "상품: "+JSON.stringify({name:p.name,category:p.category,desc:p.desc,price:price(p)}),
  "고객: "+JSON.stringify({name:c.name,job:c.job,type:c.type})
 ].join("\n");
 const out=await callGemini(prompt,{temperature:0.4,maxOutputTokens:80});
 const message=String(out.message||"").trim().slice(0,60);
 if(!message)throw new Error("빈 후기");
 return {message,rating:Math.min(5,Math.max(1,Math.round(Number(out.rating)||4)))};
}
let reviewJobBusy=false;
async function postShippedReviews(){
 if(reviewJobBusy)return;
 reviewJobBusy=true;
 try{
  const snap=await getDocs(collection(db,"shoppingmall_orders"));
  const order=snap.docs
   .map(d=>({id:d.id,...d.data()}))
   .filter(o=>(o.aiCustomer===true||o.simulated===true&&o.aiCustomerId)&&o.status==="배송 완료"&&!o.aiReviewChecked)
   .sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0))[0];
  if(!order)return;
  // 확률 판정 결과와 무관하게 한 번만 확인해 중복 후기와 반복 호출을 방지
  await updateDoc(doc(db,"shoppingmall_orders",order.id),{aiReviewChecked:true,aiReviewCheckedAt:Date.now()});
  if(!chance(.1))return;
  const customer=state.customers.find(x=>String(x.id)===String(order.aiCustomerId));
  const item=order.items?.[0];
  if(!customer||!item){log("후기 생성 건너뜀 · 고객 또는 상품 정보 없음");return;}
  const product=state.products.find(x=>String(x.id)===String(item.id))||{
   id:item.id,name:item.name||item.productName||"상품",category:item.category||"",desc:item.desc||"",price:item.price
  };
  try{
   const review=await aiReview(customer,product);
   await writeReview(customer,product,false,review);
   await updateDoc(doc(db,"shoppingmall_orders",order.id),{aiReviewGenerated:true,aiReviewGeneratedAt:Date.now()});
  }catch(error){
   log("후기 생성 실패 · "+(error.message||"AI 응답 오류"));
  }
 }catch(error){
  log("배송 완료 후기 확인 실패 · "+(error.message||"주문 조회 오류"));
 }finally{
  reviewJobBusy=false;
 }
}

async function joinWaitlist(c){
  const out=state.products.filter(p=>Number(p.stock)<=0&&!p.endDate);
  if(!out.length||!chance(0.4))return false;
  const p=pick(out);
  await addDoc(collection(db,"shoppingmall_restock"),{productId:String(p.id),productName:p.name,phone:"AI-"+c.id.slice(-6),status:"대기",aiCustomerId:c.id,createdAt:now(),simulated:true});
  await recordActivity(c,"restock_signup",{productId:String(p.id),productName:p.name});
  log("🔔 "+c.name+" · "+p.name+" 재입고 알림 신청");
  return true;
}

async function fulfillRestocks(){
  const snap=await getDocs(collection(db,"shoppingmall_restock"));
  for(const d of snap.docs){
    const r=d.data();
    if(r.status!=="대기"||!r.aiCustomerId)continue;
    const p=state.products.find(x=>String(x.id)===String(r.productId));
    const c=state.customers.find(x=>String(x.id)===String(r.aiCustomerId));
    if(!p||!c||Number(p.stock)<=0||!chance(0.6))continue;
    await updateDoc(doc(db,"shoppingmall_restock",d.id),{status:"구매 완료",fulfilledAt:now()});
    await createOrder(c,p,{action:"purchase",quantity:1});
    log("🔁 "+c.name+" · 재입고된 "+p.name+" 구매");
  }
}

async function aiBid(c){
 const snap=await getDocs(collection(db,"shoppingmall_auctions"));state.auctions=snap.docs.map(d=>({id:d.id,...d.data()}));
 const open=state.auctions.filter(a=>a.status==="진행 중"&&Number(a.endAt)>now());if(!open.length)return;
 const a=pick(open),p=state.products.find(x=>String(x.id)===String(a.productId)),ints=c.interests||[];
 if(!p||(!ints.includes(p.category)&&!chance(0.2)))return;
 const ref=doc(db,"shoppingmall_auctions",a.id),fresh=await getDoc(ref);if(!fresh.exists())return;
 const current={id:fresh.id,...fresh.data()};if(current.status!=="진행 중"||Number(current.endAt)<=now())return;
 const bids=current.bids||[];if(bids.some(b=>String(b.customerId)===String(c.id)))return;
 const top=Number(current.topBid||current.startPrice||0),start=Number(current.startPrice||0);
 const rarityFactor=p.rarity==="rare"?1.6:1.2;
 const max=Math.min(Number(c.budget||0)*(0.6+Number(c.impulse||0.5)*0.4),start*(rarityFactor+(c.collector?0.4:0)));
 if(max<start||(top&&max<=top)||!chance(0.35+Number(c.impulse||0.4)*0.3+(c.collector?0.15:0)))return;
 const amount=Math.round(Math.max(start,top+Math.max(1000,top*0.05))*(1+Math.random()*0.1)/100)*100;
 if(amount>max)return;
 const next=[...bids,{customerId:c.id,name:c.name,amount,at:now()}];
 await updateDoc(ref,{bids:next,topBid:amount});current.bids=next;current.topBid=amount;
 state.auctions=state.auctions.map(x=>x.id===current.id?current:x);
 log("🔨 "+c.name+" · "+current.productName+" "+money(amount)+" 입찰");
}

async function substituteBuy(c){if(!c.waitlist)return false;const out=state.products.find(p=>Number(p.stock)<=0&&(c.interests||[]).includes(p.category));if(!out||!chance(0.35))return false;const alt=state.products.filter(x=>Number(x.stock)>0&&x.category===out.category&&String(x.id)!==String(out.id));if(!alt.length)return false;const p=pick(alt);log("🔄 "+c.name+" · "+out.name+" 품절 → "+p.name+" 대체 구매");await createOrder(c,p,{action:"purchase",quantity:1});return true;}

async function visit(){
 if(!simTime)await refreshPopularity();
 const c=await getCustomer();state.stats.visits++;state.dailyCount++;
 const rare=state.products.filter(p=>p.rarity==="rare"&&Number(p.stock)>0);if(rare.length&&(!state.fever||now()>=state.fever.until)&&chance(0.01)){const f=pick(rare);state.fever={id:String(f.id),until:now()+6*3600000};log("🔥 "+f.name+" 수집 열풍!");}
 if(chance(0.03)&&c.interests?.length&&CATS.some(x=>!c.interests.includes(x))){const add=pick(CATS.filter(x=>!c.interests.includes(x))),drop=pick(c.interests),aff=Object.fromEntries(Object.entries(c.affinity||{}).map(([k,v])=>[k,v*0.8]));await saveProfile(c,{interests:[...c.interests.filter(x=>x!==drop),add],affinity:aff});log("🔄 "+c.name+" 관심 변화: "+drop+" → "+add);}
 const p=chooseProduct(c);if(p&&!simTime&&chance(0.2))bumpWish(p.id,1);await saveProfile(c,{lastVisit:now(),visits:(c.visits||0)+1});
 if(c.collector&&!c.series&&p?.genre){c.series=p.genre;await saveProfile(c,{series:p.genre});}
 if(chance(0.004)){const old=state.products.filter(x=>Number(x.sold||0)<=2&&Number(x.stock)>0);if(old.length){const f=pick(old);state.fever={id:String(f.id),until:now()+12*3600000};log("📈 "+f.name+" 역주행!");}}
 if(!state.niche||chance(0.01)){const low=state.products.filter(x=>Number(x.sold||0)<=3&&Number(x.stock)>0);if(low.length){state.niche=pick(low);log("💎 숨은 명품 발견 · "+state.niche.name);}}
 await recordActivity(c,"visit",{returning:!!c.isReturning});
 log((c.isReturning?"↩ ":"👤 ")+c.name+" ("+c.age+"세 "+c.job+" · "+c.type+") 방문");
 if(c.waitlist&&await joinWaitlist(c))return;
 if(await substituteBuy(c))return;
 if(chance(0.15))await aiBid(c);
 if(!p){state.stats.abandoned++;log(c.name+" · 둘러볼 상품이 없어 이탈");return;}
 const recent=[...(c.recentProductIds||[]),String(p.id)].slice(-12);await saveProfile(c,{recentProductIds:recent});
 const sit=pickSituation();
 const d=!simTime&&state.dailyCount%50===0?await askGemini(c,p,"shopping"):localDecision(c,p,sit);
 if(!d||!["purchase","cart","leave","browse","question","review","payment_failed"].includes(d.action)){
  log("⚠️ "+c.name+" · AI 응답이 유효하지 않아 이번 행동은 실행하지 않았어.");
  await recordActivity(c,"ai_unavailable",{productId:String(p.id),reason:"invalid_ai_response"});
  return;
 }
 const action=d.action;
 await recordActivity(c,"view_product",{productId:String(p.id),productName:p.name});
 if(action==="question"||action==="review"){await writeReview(c,p,action==="question",d);return;}
 if(action==="leave"||action==="browse"){state.stats.abandoned++;await recordActivity(c,"leave",{productId:String(p.id)});log(c.name+" · "+p.name+" 구경 후 이탈");return;}
 if(action==="cart"){state.stats.carts++;await recordActivity(c,"add_to_cart",{productId:String(p.id),productName:p.name});log("🛒 "+c.name+" · "+p.name+" 장바구니 담고 이탈");await saveProfile(c,{memory:[...(c.memory||[]),p.name+" 장바구니 보관"].slice(-20)});return;}
 if(action==="purchase"||action==="payment_failed"){await createOrder(c,p,{...d,action});return;}
}
function localDayKey(timestamp){const d=new Date(timestamp);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
async function persistClock(){
 await setDoc(doc(db,"shoppingmall_ai_clock","current"),{dayKey:state.dayKey,dailyCount:state.dailyCount,nextVisitAt:state.nextVisitAt||0,updatedAt:Date.now()},{merge:true});
}
function ensureRealDay(){
 const gameNow=now(),key=localDayKey(gameNow);
 state.clock=gameNow;
 if(key!==state.dayKey){state.dayKey=key;state.dailyCount=0;log("📅 날짜 변경 · 오늘 방문 집계 초기화");persistClock().catch(console.error);}
}
function nextDelay(from=now()){
 // 갓 오픈한 가게: 평균 간격만 시간대별로 두고, 실제 간격은 매번 완전 무작위(지수분포)
 const h=new Date(from).getHours();
 // 손님 유입을 확실히 늘리되 한꺼번에 몰리지 않도록 간격을 분산
 const meanMin=h<8?1:h<12?0.6:h<18?0.5:h<23?0.5:1;
 const raw=Math.max(10*1000,Math.min(3*60*1000,-Math.log(1-Math.random())*meanMin*60*1000));return raw; // 가상 시간 기준 방문 간격
}
// 페이지가 닫혀 있던 동안의 방문을 그 시각 기록으로 채움 (AI 호출 없음)
let simTime=0;
let gameAnchorWall=Date.now(),gameAnchorTime=Date.now();
const wallNow=()=>Date.now();
const now=()=>simTime||((state.running?gameAnchorTime+(wallNow()-gameAnchorWall)*timeScale():wallNow()));
function resetGameClockAnchor(){gameAnchorTime=now();gameAnchorWall=wallNow();}
async function catchUp(){
 let at=Math.max(state.nextVisitAt,Date.now()-48*3600000),count=0;
 const today=localDayKey(Date.now());
 while(state.running&&at<=Date.now()&&count<100){
  simTime=state.clock=at;
  const before=state.dailyCount;
  try{await visit();}catch(e){console.error(e);log("오류: "+(e.message||"고객 행동 처리 실패"));break;}
  finally{simTime=0;}
  if(localDayKey(at)!==today)state.dailyCount=before;
  count++;at+=nextDelay(at);
  state.nextVisitAt=at;await persistClock();render();
 }
 state.clock=Date.now();
 if(count)log("🕘 닫혀 있던 동안 방문 "+count+"명 반영");
}
// 하루 문의 제한 상태
let supportToday={key:"",n:0};
// AI 가상 고객의 상품 희망/고객센터 문의 생성 (방문당 1.2%, 하루 최대 8건)
async function postSupportInquiry(){
 const dk=localDayKey(Date.now());
 if(supportToday.key!==dk)supportToday={key:dk,n:0};
 if(supportToday.n>=8||!state.customers.length||!chance(0.012))return;
 const c=pick(state.customers);
 const cat=chance(0.7)?"제품 요청":chance(0.5)?"추천 요청":"재입고·신상품 알림";
 const genres=["판타지","로맨스","SF","추리·미스터리","공포·호러","일상·힐링","스포츠","아이돌·음악","마법소녀","메카·로봇","역사·시대극","모험·액션"];
 const goods=["아크릴 스탠드","아크릴 키링","캔뱃지","포토카드","인형","피규어","스티커","클리어파일","태피스트리","파우치","안경닦이","머그컵","쿠션","가방","문구류"];
 const prompt=[
  "너는 실제 굿즈 쇼핑몰 고객이야. 고객센터에 자연스러운 요청을 하나 작성해.",
  "반드시 JSON 객체 하나만 반환해. 다른 설명은 쓰지 마.",
  '형식: {"title":"제목 20자 이내","text":"내용 1~2문장 80자 이내"}',
  "문의 유형: "+cat+".",
  cat==="제품 요청"?"요청 내용은 반드시 아래 실제 존재하는 장르 목록 중 하나 또는 실제 판매되는 굿즈 종류 목록 중 하나만 골라 구체적으로 요청해. 장르와 굿즈 종류를 한 번에 섞지 말고 둘 중 하나만 선택해. 장르: "+genres.join(", ")+". 굿즈 종류: "+goods.join(", ")+". 목록에 없는 장르·굿즈·작품·캐릭터·브랜드·가상의 명칭은 절대 만들지 마.":"기존 취향을 바탕으로 "+(cat==="재입고·신상품 알림"?"실제 상품의 재입고나 신상품 입고 알림을 요청해.":"실제 굿즈 종류 중 하나를 추천해 달라고 요청해.")+" 특정 작품명이나 캐릭터명은 만들지 마.",
  "요청은 장르 하나 또는 굿즈 종류 하나에만 집중해. 예: 판타지 장르 상품을 더 들여와 주세요 / 아크릴 키링 종류를 더 판매해 주세요.",
  "고객 말투: "+speechOf(c).desc,
  "고객 관심 분류: "+(c.interests||[]).join(", ")+" / 직업: "+c.job
 ].join("\n");
 let out;
 try{out=await callGemini(prompt,{temperature:0.4,maxOutputTokens:80});}
 catch(e){log("문의 생성 실패 · "+(e.message||"AI 응답 오류"));return;}
 const inquiryText=String(out.text||"").trim().slice(0,300);
 if(!inquiryText)return;
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"support",category:cat,title:String(out.title||cat).slice(0,30),name:c.name,text:inquiryText,rating:0,userId:null,productId:"",productName:"",images:[],image:"",option:"",createdAt:now(),status:"미답변",simulated:true,aiCustomerId:c.id});
 if(cat==="재입고·신상품 알림"){const sp=state.products.find(p=>Number(p.stock)<=0);if(sp)await addDoc(collection(db,"shoppingmall_restock"),{productId:String(sp.id),productName:sp.name,phone:"SIM-"+c.id.slice(-8),status:"대기",createdAt:Date.now(),simulated:true,customerTier:"다이아"});}
 supportToday.n++;
 state.stats.questions++;
 await recordActivity(c,"question",{text:inquiryText});
 log("📩 "+c.name+" · "+cat);
}
const SELLER_ROLE=["소량 도매업체 담당자","해외 굿즈 공장 영업 담당자","중국 OEM 제조사 영업팀","위탁 판매 플랫폼 제안자"];
async function postSellerOffer(){
 if(!chance(0.0005))return;
 const role=pick(SELLER_ROLE);
 const prompt=[
  "너는 "+role+"야. 굿즈 쇼핑몰 운영자에게 먼저 연락하는 제안 메시지를 하나 써.",
  "반드시 JSON 객체 하나만 반환해. 다른 설명은 쓰지 마.",
  '형식: {"title":"제목 20자 이내","text":"내용 2문장 100자 이내"}',
  "제품 장르나 분위기만 말해. 예: 캐릭터 키링, 문구 세트, 생활 소품. 특정 작품명, 캐릭터명, 브랜드명은 쓰지 마.",
  "가격 조건이나 최소 수량 같은 구체적인 제안을 한 가지 넣어. 과장된 광고 문구는 쓰지 마."
 ].join("\n");
 let out;
 try{out=await callGemini(prompt,{temperature:0.4,maxOutputTokens:80});}
 catch(e){log("판매 제안 생성 실패 · "+(e.message||"AI 응답 오류"));return;}
 const offerText=String(out.text||"").trim().slice(0,300);
 if(!offerText)return;
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"offer",category:"판매 제안",title:String(out.title||"판매 제안").slice(0,30),name:role,text:offerText,rating:0,userId:null,productId:"",productName:"",images:[],image:"",option:"",createdAt:now(),status:"미답변",simulated:true});
 log("🤝 "+role+" 판매 제안 도착");
}
// 가상 주문 배송 상태 자동 진행 (AI 호출 없음, 5분마다 Firestore 확인)
async function advanceShipping(){
 const CHECK_KEY="shoppingmall_ai_shipping_checked_at";
 const nowMs=Date.now(),last=Number(localStorage.getItem(CHECK_KEY)||0);
 if(nowMs-last<5*60*1000)return;
 // 중복 실행 방지를 위해 읽기 전에 확인 시각을 기록
 localStorage.setItem(CHECK_KEY,String(nowMs));
 try{
  const snap=await getDocs(collection(db,"shoppingmall_orders"));
  for(const orderDoc of snap.docs){
   const order=orderDoc.data();
   if(order.simulated!==true)continue;
   const status=String(order.status||"");
   const next=status==="결제 완료"?"상품 준비 중":status==="상품 준비 중"?"배송 중":status==="배송 중"?"배송 완료":null;
   if(!next)continue;
   const rawAt=order.statusAt??order.createdAt;
   const baseAt=typeof rawAt==="number"?rawAt:
    rawAt&&typeof rawAt.toMillis==="function"?rawAt.toMillis():
    rawAt&&typeof rawAt.seconds==="number"?rawAt.seconds*1000:0;
   if(!baseAt)continue;
   const required=status==="결제 완료"?30*60*1000:status==="상품 준비 중"?2*60*60*1000:24*60*60*1000;
   if(nowMs-baseAt<required)continue;
   if(next==="배송 완료"&&chance(0.1)){const cust=state.customers.find(x=>String(x.id)===String(order.aiCustomerId));await updateDoc(doc(db,"shoppingmall_orders",orderDoc.id),{delayed:true});if(cust){cust.memory=[...(cust.memory||[]),"배송이 늦었던 경험"].slice(-20);await updateDoc(doc(db,"shoppingmall_ai_customers",cust.id),{memory:cust.memory});log("🚚 "+cust.name+" 배송 지연 경험");}}
   await updateDoc(doc(db,"shoppingmall_orders",orderDoc.id),{status:next,statusAt:nowMs,updatedAt:nowMs});
   console.info("AI 시뮬레이션 배송 상태 변경:",orderDoc.id,status,"→",next);
  }
 }catch(error){
  // 실패하면 다음 틱에서 재시도할 수 있도록 체크 시각 복구
  localStorage.removeItem(CHECK_KEY);
  throw error;
 }
}
async function reputationTick(){
 const snap=await getDocs(collection(db,"shoppingmall_reviews"));let rep=Number(localStorage.getItem("shoppingmall_reputation")||0);const now=Date.now();
 for(const d of snap.docs){const r=d.data();if(!r.aiCustomerId||r.repCounted)continue;
  if(r.status==="답변 완료"){
   let score=2,verdict=null;
   try{const out=await callGemini('너는 굿즈 쇼핑몰의 AI 고객이야. 네가 보낸 글과 운영자의 답변을 읽고 답변에 대한 만족도를 판정해.\n반드시 JSON 객체 하나만 반환: {"score":-2~2 정수,"mood":"만족 또는 보통 또는 불만","reason":"한 문장 40자 이내"}\n구체적이고 친절한 답변이면 +1~+2, 성의 없거나 틀린 답변이면 -1~-2.\n[내 글] '+r.text+'\n[운영자 답변] '+(r.reply||"(내용 없음)"),{temperature:0.3,maxOutputTokens:120});
    verdict={mood:String(out.mood||"").slice(0,10),reason:String(out.reason||"").slice(0,60)};score=Math.max(-2,Math.min(2,Math.round(Number(out.score)||0)));}
   catch(e){log("답변 판정 실패 · 기본 반영");verdict={mood:"판정 실패",reason:""};}
   rep+=score;verdict.score=score;
   await updateDoc(doc(db,"shoppingmall_reviews",d.id),{repCounted:true,aiVerdict:verdict});
   log("📣 AI 고객 판정 · "+verdict.mood+" "+(score>0?"+":"")+score+(verdict.reason?" · "+verdict.reason:""));
  }else if(now-Number(r.createdAt||0)>3*86400000){rep-=2;await updateDoc(doc(db,"shoppingmall_reviews",d.id),{repCounted:true});log("📣 미답변 불만 입소문 · 평판 -2");}
 }
 localStorage.setItem("shoppingmall_reputation",String(Math.max(-20,Math.min(20,rep))));}
async function tick(){
 if(!state.running)return;
 ensureRealDay();
 try{await advanceShipping();}catch(e){console.warn("배송 처리 실패",e);}
 try{await visit();}catch(e){console.error(e);log("오류: "+(e.message||"고객 행동 처리 실패"));}
 try{await fulfillRestocks();}catch(e){console.warn("재입고 구매 처리 실패",e);}
 try{if(state.viral&&viralActive()){const vm=viralMult({id:state.viral.productId});if(vm>1.5&&chance(Math.min(0.8,(vm-1)/8)))await visit();}}catch(e){console.warn("바이럴 방문 실패",e);}
 try{await maybeStartViral();}catch(e){console.warn("바이럴 시작 실패",e);}
 try{if(state.flash&&!state.flash.closed&&Number(state.flash.endsAt)<=Date.now())await endFlash();}catch(e){console.warn("특가 종료 실패",e);}
 try{await maybeStartFlash();}catch(e){console.warn("특가 시작 실패",e);}
 try{if(flashActive()&&chance(0.5))await visit();}catch(e){console.warn("특가 방문 실패",e);}
 if(state.viral&&!viralActive()&&!state.viralEndLogged){state.viralEndLogged=true;log("📉 SNS 화제 종료: "+(state.viral.productName||"화제 상품"));}
 try{await postSupportInquiry();}catch(e){console.warn("문의 처리 실패",e);}
 try{await postSellerOffer();}catch(e){console.warn("판매 제안 처리 실패",e);}
 try{await postShippedReviews();}catch(e){console.warn("후기 처리 실패",e);}
 try{await reputationTick();}catch(e){console.warn("평판 처리 실패",e);}
 clearTimeout(state.timer);
 state.nextVisitAt=now()+nextDelay();
 try{await persistClock();}catch(e){console.error("시뮬레이터 시계 저장 실패",e);}
 render();if(state.running)state.timer=setTimeout(tick,Math.max(250,(state.nextVisitAt-now())/timeScale()));
}
async function startSimulation(resume){
 if(state.running)return;
 $("#aiStart").disabled=true;
 try{
  if(!savedKeys().length){log("Gemini API 키를 입력해야 AI 고객 시뮬레이션을 시작할 수 있어.");return;}
  await loadData();await loadViral();await loadFlash();await postShippedReviews();await refreshWeather();
  if(!state.products.some(p=>Number(p.stock)>0)){log("판매 가능한 재고가 없어.");return;}
  ensureRealDay();
  state.running=true;
  gameAnchorWall=wallNow();gameAnchorTime=gameAnchorWall;
  localStorage.setItem("shoppingmall_ai_simulator_enabled","1");
  $("#aiStart").disabled=false;render();
  const maxGap=24*3600000;
  // 직접 종료하지 않았던 경우에만 밀린 방문을 채움
  if(resume&&state.nextVisitAt&&state.nextVisitAt<=now()){await refreshPopularity();await catchUp();if(!state.running)return;}
  if(!state.nextVisitAt||state.nextVisitAt<=Date.now()||state.nextVisitAt-Date.now()>maxGap)state.nextVisitAt=now()+5000;
  state.nextVisitAt=Math.min(state.nextVisitAt||Infinity,now()+3000); // 영업 시작하면 3초 안에 첫 손님 입장
  clearTimeout(state.timer);
  await persistClock();
  render();
  state.timer=setTimeout(tick,Math.max(1000,state.nextVisitAt-Date.now()));
  clearInterval(state.weatherTimer);state.weatherTimer=setInterval(refreshWeather,3*60*60*1000);
 }catch(e){log("초기화 실패: "+e.message);if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"&&savedKeys().length)state.timer=setTimeout(()=>startSimulation(resume),30000);}
 finally{$("#aiStart").disabled=false;render();}
}
$("#aiStart").onclick=async()=>{
 if(state.running){
  state.running=false;localStorage.removeItem("shoppingmall_ai_simulator_enabled");
  clearTimeout(state.timer);clearInterval(state.weatherTimer);log("영업 종료");render();return;
 }
 await startSimulation(false);
};

async function resetAiData(){
 if(state.running){state.running=false;clearTimeout(state.timer);clearInterval(state.weatherTimer);}
 localStorage.removeItem("shoppingmall_ai_simulator_enabled");
 const status=$("#aiStatus");
 status.textContent="AI 고객 데이터 초기화 중…";
 $("#aiReset").disabled=true;$("#aiStart").disabled=true;
 let stage="AI 데이터 조회";
 try{
  const [orders,customers,activities,reviews,coupons,restocks]=await Promise.all([
   getDocs(collection(db,"shoppingmall_orders")),
   getDocs(collection(db,"shoppingmall_ai_customers")),
   getDocs(collection(db,"shoppingmall_ai_activity")),
   getDocs(collection(db,"shoppingmall_reviews")),
   getDocs(collection(db,"shoppingmall_coupons")),
   getDocs(collection(db,"shoppingmall_restock"))
  ]);
  const groups=[
   ["AI 가상 주문",orders.docs.filter(d=>d.data().aiCustomer===true||(d.data().simulated===true&&d.data().aiCustomerId)).map(d=>d.ref)],
   ["AI 고객",customers.docs.map(d=>d.ref)],
   ["AI 활동 기록",activities.docs.filter(d=>d.data().simulated===true||d.data().customerId).map(d=>d.ref)],
   ["AI 후기·문의",reviews.docs.filter(d=>d.data().simulated===true||!!d.data().aiCustomerId||d.data().name==="매입처 영업팀").map(d=>d.ref)],
   ["AI 발급 쿠폰",coupons.docs.filter(d=>d.data().simulated===true).map(d=>d.ref)],
   ["AI 재입고 신청",restocks.docs.filter(d=>d.data().simulated===true||!!d.data().aiCustomerId||String(d.data().phone||"").startsWith("AI-")||String(d.data().phone||"").startsWith("SIM-")).map(d=>d.ref)],
   ["AI 시뮬레이션 시계",[doc(db,"shoppingmall_ai_clock","current")]]
  ];
  for(const [name,refs] of groups){
   if(!refs.length)continue;
   stage=name+" 삭제";
   for(let i=0;i<refs.length;i+=450){
    const batch=writeBatch(db);
    refs.slice(i,i+450).forEach(ref=>batch.delete(ref));
    await batch.commit();
   }
  }
  state.customers=[];state.orders=[];state.claims=[];state.draws=[];state.dailyCount=0;state.dayKey=localDayKey(Date.now());
  state.stats={visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0};
  state.logs=[];$("#aiLog").innerHTML="";
  await persistClock();
  log("초기화 완료 · AI 가상 주문/고객/활동/후기/문의/쿠폰/재입고 신청만 삭제했어. 일반 주문·후기와 상품·재고·판매량은 유지했어.");
 }catch(e){
  log("초기화 실패 · "+stage+": "+(e.message||"데이터 삭제 오류"));
  console.error("AI 데이터 초기화 실패:",stage,e);
 }finally{
  $("#aiReset").disabled=false;$("#aiStart").disabled=false;render();
 }
}
$("#aiReset").onclick=()=>{
 if(state.running){state.running=false;clearTimeout(state.timer);clearInterval(state.weatherTimer);log("영업 종료");render();}
 if(!confirm("AI 고객, AI 가상 주문·활동·후기·문의·쿠폰·재입고 신청만 삭제할까? 일반 주문·후기와 상품·재고·판매량은 유지돼. 이 작업은 되돌릴 수 없어."))return;
 resetAiData();
};

render();
if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"){
 log("저장된 AI 모드 실행 상태를 확인했어. 자동으로 영업을 재개할게.");
 startSimulation(true);
}
