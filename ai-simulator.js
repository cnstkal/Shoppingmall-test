import { db } from "./firebase.js";
import { collection, getDocs, getDoc, addDoc, updateDoc, doc, setDoc, writeBatch } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = (s) => panel.querySelector(s);
const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = a => a[Math.floor(Math.random()*a.length)];
const chance = p => Math.random()<p;
const money = n => Number(n||0).toLocaleString("ko-KR")+"원";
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
  {type:"대량 구매형",job:"소품샵 운영자",budget:250000,patience:0.75,impulse:0.55,price:0.35,interests:["문구","생활소품","패션잡화"]}
];
const PAY = ["가상 카드 결제","카카오페이","네이버페이","토스페이","계좌이체","PAYCO"];
const state = {running:false,timer:null,nextVisitAt:0,products:[],coupons:[],customers:[],clock:Date.now(),dayKey:"",dailyCount:0,stats:{visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0},weather:{label:"날씨 확인 중",effect:0,code:null,updatedAt:0,location:"인천"},aiCalls:0,logs:[]};

const panel = document.createElement("section");
panel.id = "autonomousAiPanel";
panel.style.cssText = "position:relative;width:100%;max-width:100%;box-sizing:border-box;max-height:none;overflow:visible;background:#171717;color:#fff;border:1px solid #444;border-radius:14px;padding:16px;font:13px/1.55 system-ui;box-shadow:none";
panel.innerHTML = `
  <header style="display:flex;align-items:center;justify-content:space-between;gap:8px"><strong style="font-size:16px">✦ 자율형 AI 고객 시뮬레이터</strong><span style="font-size:11px;color:#aaa">ADMIN TOOL</span></header>
  <div id="aiBody">
    <p id="aiStatus" style="color:#bbb;margin:8px 0">상품과 고객 데이터를 불러올 준비가 됐어.</p>\n    <label style="display:block;font-size:11px;color:#bbb;margin:8px 0 4px">Gemini API 키</label><div style="display:flex;gap:6px"><input id="aiGeminiKey" type="password" autocomplete="off" placeholder="AIza..." style="box-sizing:border-box;min-width:0;flex:1;padding:9px;border-radius:8px;border:1px solid #555;background:#242424;color:white"><button id="aiSaveKey" type="button" style="background:#555;color:#fff;border:0;border-radius:8px;padding:0 11px">저장</button></div><p style="font-size:10px;color:#999;margin:4px 0">Gemini API 키가 있어야 시작할 수 있어. AI 응답 실패 시 임의 주문은 생성하지 않아.</p>
    <div id="aiWeather" style="background:#242424;border-radius:10px;padding:8px 10px;margin:8px 0;color:#ddd">🌤️ 날씨 확인 중 · 인천 기준</div>\n    <div id="aiStats" style="background:#242424;border-radius:10px;padding:10px;line-height:1.8"></div>
    <div style="display:flex;gap:7px;margin-top:10px">
      <button id="aiStart" style="flex:1;background:#7563e8;color:white;border:0;border-radius:9px;padding:10px;font-weight:700">시뮬레이션 시작</button>
      <span style="align-self:center;color:#bbb;font-size:11px;padding:0 6px">방문 시점 완전 랜덤</span>
    </div>
    <p style="font-size:11px;color:#999;margin:8px 0">현실 시간 동기화 · 방문 간격 랜덤 · 가상 주문 · 실결제 없음</p><button id="aiReset" type="button" style="width:100%;margin-top:8px;background:#4a2929;color:#ffdede;border:1px solid #744;border-radius:9px;padding:10px">AI 고객 데이터 초기화</button><p style="font-size:10px;color:#999;margin:5px 0">AI 주문·고객·활동·AI 후기만 삭제하고 상품 데이터는 유지해.</p>
    <div id="aiLog" style="max-height:190px;overflow:auto;border-top:1px solid #444;margin-top:8px;padding-top:8px;color:#ddd"></div>
  </div>`;
function mountAiSimulator(){const mount=document.querySelector("#aiSimulatorMount");if(mount&&!mount.contains(panel))mount.appendChild(panel)}
mountAiSimulator();
document.addEventListener("ai-simulator-mount",mountAiSimulator);
new MutationObserver(mountAiSimulator).observe(document.body,{childList:true,subtree:true});
$("#aiGeminiKey").value=localStorage.getItem("shoppingmall_gemini_api_key")||"";
$("#aiSaveKey").onclick=()=>{const key=$("#aiGeminiKey").value.trim();if(key){localStorage.setItem("shoppingmall_gemini_api_key",key);log("Gemini API 키를 이 브라우저에 저장했어.");}else{localStorage.removeItem("shoppingmall_gemini_api_key");log("저장된 Gemini API 키를 삭제했어.");}};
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
 else{state.dayKey=today;state.dailyCount=0;await persistClock();}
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
 return {name,age:rand(19,39),job:p.job,type:p.type,budget:p.budget,patience:p.patience,impulse:p.impulse,priceSensitivity:p.price,interests:p.interests,visits:0,orders:0,totalSpent:0,favoriteProductIds:[],memory:[],createdAt:Date.now(),lastVisit:0,simulated:true};
}
async function getCustomer(){
 if(state.customers.length&&chance(0.32)){
  const c=pick(state.customers);return {...c,isReturning:true};
 }
 const c=createPersona(),ref=await addDoc(collection(db,"shoppingmall_ai_customers"),c);c.id=ref.id;state.customers.push(c);return c;
}
const price=p=>{const s=Number(p.salePrice||0);return s>0&&s<Number(p.price)?s:Number(p.price||0)};
function rankProduct(c,p){
 let score=1;
 if(c.interests?.includes(p.category)||c.interests?.includes(p.type))score+=3;
 if((c.favoriteProductIds||[]).includes(String(p.id)))score+=0.5;
 if((c.recentProductIds||[]).slice(-5).includes(String(p.id)))score-=7;
 const ratio=price(p)/Math.max(1,c.budget||30000);
 score+=ratio<0.45?2:ratio<0.8?1:ratio>1.5?-3:-1;
 if(Number(p.stock)<=0)score=-100;if(p.type==="limited"){score+=p.demand==="high"?5:p.demand==="low"?-2:1;if(p.rarity==="rare")score+=4;}
 return score;
}
function chooseProduct(c){
 const pool=state.products.filter(p=>Number(p.stock)>0&&(!p.endDate||p.endDate>=new Date().toISOString().slice(0,10))&&!(p.type==="limited"&&p.saleOpenAt&&Date.now()<new Date(p.saleOpenAt).getTime()));
 const ranked=pool.map(p=>({p,score:Math.max(0.2,rankProduct(c,p))})).sort((a,b)=>b.score-a.score).slice(0,Math.min(5,pool.length));if(!ranked.length)return null;const total=ranked.reduce((s,x)=>s+x.score,0);let n=Math.random()*total;for(const x of ranked){n-=x.score;if(n<=0)return x.p}return ranked[ranked.length-1].p;
}
function localDecision(customer,product){
 const ratio=price(product)/Math.max(1,Number(customer.budget)||30000);
 let buy=0.08+Number(customer.impulse||0.4)*0.30+(state.weather.effect||0);
 if(ratio>1)buy-=Math.min(0.35,(ratio-1)*0.18+Number(customer.priceSensitivity||0.5)*0.08);
 if(product.type==="limited"){if(product.demand==="high")buy+=0.12;if(product.rarity==="rare")buy+=0.10;if(product.demand==="low"&&product.rarity!=="rare")buy-=0.12;}
 buy=Math.max(0.02,Math.min(0.72,buy));
 const r=Math.random();if(r<buy)return {action:"purchase",quantity:ratio<0.45&&customer.impulse>0.7?2:1};
 if(r<buy+0.13)return {action:"cart"};
 if(r<buy+0.17)return {action:"question",message:"실물 색감이 사진이랑 비슷한가요? 배송은 보통 얼마나 걸릴까요?"};
 if(r<buy+0.20)return {action:"review",message:"생각했던 것보다 마음에 들어요. 포장도 괜찮았어요.",rating:4};
 return {action:"leave"};
}
async function askGemini(customer,product,stage){
 try{
  const apiKey=$("#aiGeminiKey").value.trim();
  if(!apiKey)throw new Error("Gemini API 키를 먼저 입력하고 저장해 줘. AI 연결 없이는 고객 행동을 실행하지 않아.");
  const model="gemini-3.5-flash-lite";
  const prompt=[
   "너는 한국 온라인 굿즈 쇼핑몰을 실제 사람처럼 이용하는 가상 고객 에이전트야.",
   "고객 프로필과 최근 기억을 바탕으로 이번 방문에서 자연스럽고 일관된 행동 하나를 결정해.",
   "반드시 JSON 객체 하나만 반환해. 마크다운이나 설명은 쓰지 마.",
   "허용 action: purchase, cart, leave, browse, question, review, payment_failed.",
   "구매 가능 여부는 예산, 상품 가격, 성격, 이전 구매 기억을 고려해. 항상 구매하지 말고 현실적인 확률로 결정해.",
   "question/review일 때는 자연스러운 한국어 구어체 한두 문장으로 message를 작성해. 과장된 광고 문구는 금지.",
   "한정수량 상품은 판매 오픈 전에는 구매할 수 없어. 오픈된 한정수량 상품은 인기도가 높고 희귀도가 높을수록 고객들이 빠르게 구매하려는 경향이 있어. 인기도가 낮고 일반 매물이면 구매하지 않고 재고가 남을 수 있어. 재고가 적으면 수량을 초과하지 마. 날씨 효과는 구매 행동에 반영해. 비 오는 날에는 평소보다 구매·장바구니 선택을 약 30%p 더 적극적으로 하고, 맑고 쨍쨍한 날에는 구매·장바구니 선택을 약 15%p 줄여.",
   "quantity는 1~3 정수, rating은 1~5 정수로 반환해.",
   `JSON 형식: {"action":"purchase","quantity":1,"rating":5,"message":"","reason":""}`,
   "stage: "+stage,
   "today weather: "+JSON.stringify({label:state.weather.label,effect:state.weather.effect,temperature:state.weather.temperature,precipitation:state.weather.precipitation,precipitationProbability:state.weather.probability}),
   "customer: "+JSON.stringify({name:customer.name,age:customer.age,job:customer.job,persona:customer.type,budget:customer.budget,patience:customer.patience,impulse:customer.impulse,priceSensitivity:customer.priceSensitivity,interests:customer.interests,memory:(customer.memory||[]).slice(-5),visits:customer.visits||0,orders:customer.orders||0}),
   "selected product: "+JSON.stringify(product?{id:String(product.id),name:product.name,category:product.category,price:price(product),description:product.desc,stock:product.stock}:null),
   "available products: "+JSON.stringify(state.products.filter(p=>Number(p.stock)>0).slice(0,20).map(p=>({id:String(p.id),name:p.name,category:p.category,price:price(p),stock:p.stock})))
  ].join("\n");
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.85,responseMimeType:"application/json"}})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error?.message||"Gemini API 연결 실패");
  const raw=data.candidates?.[0]?.content?.parts?.[0]?.text||"{}";
  state.aiCalls++;
  return JSON.parse(raw);
 }catch(error){console.warn("AI decision fallback:",error);log("Gemini 오류 · "+(error.message||"응답 실패"));return null;}
}

async function recordActivity(c,action,details={}){
 await addDoc(collection(db,"shoppingmall_ai_activity"),{customerId:c.id,customerName:c.name,persona:c.type,action,details,createdAt:Date.now(),simulated:true});
}
async function saveProfile(c,patch){
 Object.assign(c,patch);const stored=state.customers.find(x=>String(x.id)===String(c.id));if(stored)Object.assign(stored,patch);if(c.id)await updateDoc(doc(db,"shoppingmall_ai_customers",c.id),patch);
}
async function writeReview(c,p,question=false,decision={}){
 const text=String(decision.message||"").slice(0,500)||(question?"재입고 일정과 배송 관련해서 문의드려요.":"포장도 깔끔하고 마음에 들어요. 다음에도 구매할게요!");
 await addDoc(collection(db,"shoppingmall_reviews"),{title:question?"상품 문의":"구매 후기",option:"",images:[],productId:String(p.id),productName:p.name,type:question?"question":"review",category:question?"상품":"후기",name:c.name,text,rating:question?0:Number(decision.rating||5),image:"",createdAt:Date.now(),status:"미답변",simulated:true,aiCustomerId:c.id});
 if(question)state.stats.questions++;else state.stats.reviews++;
 await recordActivity(c,question?"question":"review",{productId:String(p.id),text});
 log((question?"❓ ":"⭐ ")+c.name+" "+(question?"문의":"후기")+" · "+p.name);
}
async function createOrder(c,p,decision){
 const qty=Math.max(1,Math.min(3,Number(decision.quantity)||1,Number(p.stock)||1));
 const subtotal=price(p)*qty,coupon=state.coupons.length&&chance(.18)?pick(state.coupons):null;
 let discount=0;
 if(coupon){const val=Number(coupon.value||coupon.amount||0);discount=coupon.kind==="percent"?Math.floor(subtotal*val/100):Math.min(subtotal,val);if(coupon.minimumOrder&&subtotal<Number(coupon.minimumOrder))discount=0;if(coupon.maxDiscount)discount=Math.min(discount,Number(coupon.maxDiscount));}
 const shipping=subtotal-discount>=50000?0:3000,total=subtotal-discount+shipping;
 const failed=decision.action==="payment_failed"||chance(.025);
 const order={userId:null,items:[{id:p.id,name:p.name,cost:p.cost!=null&&p.cost!==""?Number(p.cost):null,price:price(p),qty,optionText:"기본",variantKey:"",image:p.image||"",kind:"goods"}],subtotal,discount,shippingFee:shipping,pointUsed:0,pointsEarned:failed?0:Math.floor(total*.01),total:failed?0:total,requestedTotal:total,coupon:coupon?.code||"",status:failed?"결제 실패":"결제 완료",paymentStatus:failed?"가상 결제 실패":"가상 결제 완료",paymentMethod:pick(PAY),paymentReference:"AI-SIM-"+Date.now(),paymentMode:"simulation",date:new Date().toLocaleString("ko-KR"),createdAt:Date.now(),customer:{name:c.name,phone:"SIM-"+c.id.slice(-8),postcode:"00000",address:"가상 배송지",memo:"AI 가상 고객 주문"},simulated:true,aiCustomer:true,aiCustomerId:c.id,customerType:c.type,cancelRequested:!failed&&chance(.035)};
 const ref=await addDoc(collection(db,"shoppingmall_orders"),order);
 if(!failed){await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Math.max(0,Number(p.stock)-qty),sold:Number(p.sold||0)+qty});p.stock=Math.max(0,Number(p.stock)-qty);p.sold=Number(p.sold||0)+qty;state.stats.orders++;state.stats.sales+=total;c.orders=(c.orders||0)+1;c.totalSpent=(c.totalSpent||0)+total;c.favoriteProductIds=[...new Set([...(c.favoriteProductIds||[]),String(p.id)])];log("💳 "+c.name+" "+p.name+" "+money(total)+" 구매");}
 else{state.stats.failures++;log("⚠️ "+c.name+" 결제 실패 · "+p.name);}
 await recordActivity(c,failed?"payment_failed":"purchase",{orderId:ref.id,productId:String(p.id),total:failed?0:total});
 await saveProfile(c,{orders:c.orders,totalSpent:c.totalSpent,favoriteProductIds:c.favoriteProductIds,lastVisit:Date.now(),memory:[...(c.memory||[]),failed?"결제 실패 경험":p.name+" 구매"].slice(-20)});
 if(!failed&&chance(.22)){await writeReview(c,p,false,{message:"배송 잘 받았어요. "+p.name+" 마음에 들어요!",rating:rand(4,5)});}
}
async function visit(){
 const c=await getCustomer();state.stats.visits++;state.dailyCount++;
 const p=chooseProduct(c);await saveProfile(c,{lastVisit:Date.now(),visits:(c.visits||0)+1});
 await recordActivity(c,"visit",{returning:!!c.isReturning});
 if(!p){state.stats.abandoned++;log(c.name+" · 둘러볼 상품이 없어 이탈");return;}
 log((c.isReturning?"↩ ":"👤 ")+c.name+" ("+c.age+"세 "+c.job+" · "+c.type+") 방문");
 const recent=[...(c.recentProductIds||[]),String(p.id)].slice(-12);await saveProfile(c,{recentProductIds:recent});
 const d=state.dailyCount%20===0?await askGemini(c,p,"shopping"):localDecision(c,p);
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
 const now=Date.now(),key=localDayKey(now);
 state.clock=now;
 if(key!==state.dayKey){state.dayKey=key;state.dailyCount=0;log("📅 날짜 변경 · 오늘 방문 집계 초기화");persistClock().catch(console.error);}
}
function nextDelay(){
 // 하루 방문 목표나 상한 없이 매 방문 간격을 독립적으로 무작위 결정
 return rand(60*1000,90*60*1000);
}
async function tick(){
 if(!state.running)return;
 ensureRealDay();
 try{await visit();}catch(e){console.error(e);log("오류: "+(e.message||"고객 행동 처리 실패"));}
 state.nextVisitAt=Date.now()+nextDelay();
 try{await persistClock();}catch(e){console.error("시뮬레이터 시계 저장 실패",e);}
 render();if(state.running)state.timer=setTimeout(tick,Math.max(1000,state.nextVisitAt-Date.now()));
}
async function startSimulation(){
 if(state.running)return;
 $("#aiStart").disabled=true;
 try{
  if(!$("#aiGeminiKey").value.trim()){log("Gemini API 키를 입력해야 AI 고객 시뮬레이션을 시작할 수 있어.");return;}
  await loadData();await refreshWeather();
  if(!state.products.some(p=>Number(p.stock)>0)){log("판매 가능한 재고가 없어.");return;}
  ensureRealDay();
  state.running=true;
  localStorage.setItem("shoppingmall_ai_simulator_enabled","1");
  if(!state.nextVisitAt||state.nextVisitAt<=Date.now())state.nextVisitAt=Date.now()+nextDelay();
  await persistClock();
  log("영업 재개 · 다음 고객 방문까지 "+Math.ceil((state.nextVisitAt-Date.now())/60000)+"분");render();
  state.timer=setTimeout(tick,Math.max(1000,state.nextVisitAt-Date.now()));
  clearInterval(state.weatherTimer);state.weatherTimer=setInterval(refreshWeather,3*60*60*1000);
 }catch(e){log("초기화 실패: "+e.message);if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"&&$("#aiGeminiKey").value.trim())state.timer=setTimeout(startSimulation,30000);}
 finally{$("#aiStart").disabled=false;render();}
}
$("#aiStart").onclick=async()=>{
 if(state.running){
  state.running=false;localStorage.removeItem("shoppingmall_ai_simulator_enabled");
  clearTimeout(state.timer);clearInterval(state.weatherTimer);log("영업 종료");render();return;
 }
 await startSimulation();
};

async function resetAiData(){
 if(state.running){state.running=false;clearTimeout(state.timer);clearInterval(state.weatherTimer);}
 localStorage.removeItem("shoppingmall_ai_simulator_enabled");
 const status=$("#aiStatus");status.textContent="AI 데이터 초기화 중…";
 $("#aiReset").disabled=true;$("#aiStart").disabled=true;
 try{
  const [orders,customers,activities,reviews]=await Promise.all([
   getDocs(collection(db,"shoppingmall_orders")),
   getDocs(collection(db,"shoppingmall_ai_customers")),
   getDocs(collection(db,"shoppingmall_ai_activity")),
   getDocs(collection(db,"shoppingmall_reviews"))
  ]);
  const refs=[
   ...orders.docs.filter(d=>d.data().aiCustomer===true||(d.data().simulated===true&&d.data().aiCustomerId)).map(d=>d.ref),
   ...customers.docs.map(d=>d.ref),
   ...activities.docs.map(d=>d.ref),
   ...reviews.docs.filter(d=>d.data().simulated===true||d.data().aiCustomerId).map(d=>d.ref),
   doc(db,"shoppingmall_ai_clock","current")
  ];
  for(let i=0;i<refs.length;i+=450){
   const batch=writeBatch(db);refs.slice(i,i+450).forEach(ref=>batch.delete(ref));await batch.commit();
  }
  state.customers=[];state.orders=[];state.claims=[];state.draws=[];state.dailyCount=0;state.dayKey=localDayKey(Date.now());
  state.stats={visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0};
  state.logs=[];$("#aiLog").innerHTML="";
  await persistClock();
  log("초기화 완료 · AI 고객/가상 주문/활동/AI 후기 삭제 · 상품은 유지했어.");
 }catch(e){log("초기화 실패: "+(e.message||"데이터 삭제 오류"));console.error(e);}
 finally{$("#aiReset").disabled=false;$("#aiStart").disabled=false;render();}
}
$("#aiReset").onclick=()=>{
 if(!confirm("AI 고객, 가상 주문·결제내역, 활동 기록과 AI 후기를 모두 삭제할까? 상품 데이터는 유지돼. 이 작업은 되돌릴 수 없어."))return;
 resetAiData();
};

render();
if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"){
 log("저장된 AI 모드 실행 상태를 확인했어. 자동으로 영업을 재개할게.");
 startSimulation();
}
