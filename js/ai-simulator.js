import {REVIEWS} from "./reviews-pool.js";
import {review as genReview,question as genQuestion} from "./textgen.js";
import {bumpWish} from "./wishcount.js";
import {rivalSync,rivalMult} from "./rival.js";
import {seasonSync,seasonMult} from "./season.js";
import {xMult,xHot} from "./xlib.js";
import {popupMult} from "./ops.js";
import {evMult} from "./events.js";
import {adMult} from "./biz.js";
import { db } from "./firebase.js";
import { query, where, collection, getDocs, getDoc, addDoc, updateDoc, doc, setDoc, writeBatch } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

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
 log(Number(f.remaining)>0?"특가 종료 · 미판매 "+f.remaining+"개 · 재고 부담 "+money(burden):"특가 완판 · "+f.qty+"개");
}
async function maybeStartSupplierOffer(){
 if(!state.products.length||!chance(0.012))return;
 const pool=state.products.filter(p=>Number(p.cost)>0);
 if(!pool.length)return;
 const p=pick(pool),qty=rand(5,30),currentCost=Number(p.cost);
 const discount=rand(10,25),unitPrice=Math.max(100,Math.floor(currentCost*(100-discount)/100/100)*100);
 const totalPrice=unitPrice*qty,saving=Math.max(0,(currentCost-unitPrice)*qty);
 const text=p.name+"을(를) 도매가로 공급할 수 있어 연락드렸어요. 제안 수량은 "+qty+"개이고, 개당 "+money(unitPrice)+"입니다. 총 "+money(totalPrice)+"에 공급 가능해요. 현재 매입가("+money(currentCost)+"/개)보다 총 "+money(saving)+" 저렴해요. 구매하시겠어요?";
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"offer",category:"도매 매입 제안",title:"도매상 신규 매입 제안",name:pick(["도매상 영업팀","굿즈 유통업체","거래처 담당자","상품 공급업체"]),text,productId:String(p.id),productName:p.name,quantity:qty,unitPrice,totalPrice,currentCost,discountPercent:discount,rating:0,userId:null,images:[],image:"",option:"",createdAt:now(),status:"미확인",simulated:true});
 log("도매 매입 제안: "+p.name+" · "+qty+"개 · 개당 "+money(unitPrice));
}
async function maybeStartViral(){
 if(viralActive()||!state.products.length||!chance(0.005))return;
 const pool=state.products.filter(p=>Number(p.stock)>=5);if(!pool.length)return;
 const p=pick(pool),v={productId:String(p.id),productName:p.name,startedAt:now(),peakH:rand(4,10),decayH:rand(24,60),strength:rand(3,8),longTerm:chance(0.3)};
 await setDoc(doc(db,"shoppingmall_viral","current"),v);state.viral=v;state.viralEndLogged=false;
 log("SNS 화제: "+p.name+(v.longTerm?" (롱런 가능)":""));
}
const CATS=["문구","키링","생활소품","패션잡화","쿠지","피규어"];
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
 {id:"polite",desc:"정중한 존댓말(~합니다, ~드립니다)",q:["배송은 보통 며칠 정도 소요되는지 문의드립니다.","실물 색상이 사진과 동일한지 확인 부탁드립니다.","상품의 실제 크기와 소재를 알려주시면 감사하겠습니다.","옵션별 재고가 남아 있는지 확인 부탁드립니다.","선물 포장 서비스가 가능한가요?","교환이나 반품은 어떤 절차로 진행되나요?","주문 후 옵션 변경이 가능한지 문의드립니다.","예약 상품은 정확히 언제 발송되나요?","여러 상품을 한 번에 주문하면 합배송되나요?","파손 방지를 위한 포장은 어떻게 해주시나요?","상품 구성품이 사진에 나온 내용과 동일한가요?","결제 수단을 변경할 수 있을까요?"],r:["포장 상태가 깔끔했고 만족스럽게 사용하고 있습니다.","상품 품질이 기대 이상이어서 재구매 의사가 있습니다.","배송도 빠르고 구성이 좋았습니다. 감사합니다."]},
 {id:"casual",desc:"친근한 해요체, ㅎㅎ 정도의 가벼운 표현",q:["색감이 사진이랑 비슷한가요? ㅎㅎ","배송 얼마나 걸려요?","실물 색감도 사진이랑 비슷한가요? 궁금해요!"],r:["생각보다 예뻐서 만족해요 ㅎㅎ","포장 꼼꼼하게 해주셔서 좋았어요!","친구 선물로도 괜찮을 것 같아요."]},
 {id:"banmal",desc:"반말 메모체(~함, ~인듯, ~임)",q:["사진이랑 색 똑같음? 궁금함","배송 며칠 걸림?","실물 크기 어느 정도인지 아는 사람"],r:["생각보다 괜찮음. 포장도 굿","가격 대비 만족함 ㅇㅇ","퀄 나쁘지 않음. 재구매 의사 있음"]},
 {id:"short",desc:"극단적으로 짧은 단답",q:["배송 언제","색 사진이랑 같나요","소재가 뭔가요?"],r:["좋아요","만족","괜찮네요"]},
 {id:"cute",desc:"ㅠㅠ, ~~, 이모티콘이 많은 귀여운 말투",q:["이거 너무 귀여운데 실물도 사진처럼 예쁜가요ㅠㅠ?","배송 빨리 와요~~? 선물이라 급해요ㅠ","실물 색감 사진이랑 같아요?? 두근두근"],r:["진짜 너무 예뻐요ㅠㅠ 책상 위에 올려놨어요~~","포장도 귀엽고 완전 만족이에요!!","하나 더 사고 싶어요 ㅎㅎㅎ 최고~"]},
 {id:"detail",desc:"꼼꼼하게 따져 묻는 말투(크기, 소재 등을 구체적으로)",q:["정확한 크기와 소재가 어떻게 되나요? 상세페이지에 없어서요.","교환·반품 시 배송비는 누가 부담하나요?","상세페이지에 소재가 없는데 어떤 소재인지 알 수 있을까요?"],r:["마감 상태 확인했는데 접합부도 깔끔하고 소재도 설명 그대로예요. 다만 박스가 약간 눌려 왔어요.","사진 대비 색상은 90% 정도 일치하고 크기는 설명과 동일했습니다.","가격 대비 구성 괜찮고, 포장 완충재도 충분했어요."]},
 {id:"slang",desc:"인터넷 줄임말과 유행어(ㄹㅇ, ㅇㅈ, 개이득)",q:["이거 실물 ㄹㅇ 사진 같음?","배송 언제 옴 ㅠ","실물 퀄 ㄱㅊ?"],r:["ㄹㅇ 가성비 굿 ㅇㅈ","포장 개꼼꼼함 인정","생각보다 퀄 좋아서 개이득"]},
 {id:"dialect",desc:"경상도·전라도 등 사투리",q:["이거 색깔이 사진캉 똑같은교?","배송은 을매나 걸리능가요잉?","실물 크기 얼만지 아는 사람 없능교?"],r:["생각보다 이뿌네예. 포장도 잘 왔심더","거시기 물건 참말로 맘에 드요잉","마 이 가격에 이정도면 괜찮네예"]},
 {id:"senior",desc:"중장년 말투, 단정한 문장과 선물 목적 언급",q:["선물용으로 구입하려고 합니다. 포장 가능한가요.","주문하면 언제쯤 도착하나요.","크기가 어느 정도인지 알려주세요."],r:["딸 선물로 샀는데 아주 좋아하네요. 감사합니다.","물건이 튼튼하고 포장도 잘 왔어요.","설명서대로 잘 왔습니다. 다음에 또 주문하겠습니다."]},
 {id:"mixed",desc:"영어 단어를 섞어 쓰는 말투(완전 satisfied)",q:["이거 restock 언제 돼요?","shipping 얼마나 걸리는지 궁금해요","color가 사진이랑 same한가요?"],r:["design 완전 취저고 quality도 good이에요","packaging이 생각보다 neat해서 satisfied!","gift로 샀는데 반응 완전 good이었어요"]},
 {id:"biz",desc:"비즈니스 메일 같은 격식체",q:["배송 일정 회신 부탁드립니다.","단체 구매 시 할인이 가능한지 문의드립니다.","세금계산서 발행이 되는지 확인 부탁드립니다."],r:["문제없이 수령했습니다. 품질이 양호합니다.","포장 상태와 구성품 모두 이상 없었습니다.","다음 거래도 기대하겠습니다."]},
 {id:"ajae",desc:"아저씨 말투(~하구먼, ~하게나, 허허)",q:["이거 선물로 줘도 되겠는가?","배송은 언제 오는 겐가?","허허, 크기가 어느 정도인가?"],r:["허허, 딸내미가 좋아하는구먼.","물건 쓸 만하네그려.","포장도 튼튼하게 잘 왔구먼."]},
 {id:"mz",desc:"MZ세대 신조어(갓성비, 킹받네, 찐)",q:["이거 실물 찐으로 예뻐요?","배송 언제 오는지 아는 분?","색감 사진이랑 똑같나요? 급해요"],r:["갓성비 인정 ㅋㅋ","실물 영접했는데 찐 미쳤음","퀄 갓벽해서 놀람"]},
 {id:"cynic",desc:"시니컬하고 무심한 말투",q:["설명이 부실한데 소재가 뭔가요?","배송 언제 오나요? 늦으면 곤란한데.","이거 실물도 사진이랑 같나요?"],r:["의외로 괜찮네요.","뭐, 나쁘지 않네요.","기대 안 했는데 선방."]},
 {id:"shy",desc:"소심하고 조심스러운 말투(…가 많음)",q:["저기… 배송은 며칠 걸리나요…?","혹시 색이 사진이랑 같은지…","죄송한데 교환은 되나요…?"],r:["생각보다 좋아서 놀랐어요…","포장이 꼼꼼해서 감동이었어요…","감사해요… 잘 쓸게요…"]},
 {id:"otaku",desc:"덕후 말투(최애, 영접, ~이다, 존엄)",q:["이거 공식 정품인가요? 최애 굿즈라 신경 쓰여서요.","재입고 계획 알 수 있는 동지 있나?","도색 퀄리티는 어느 정도인가요?"],r:["최애를 영접했다. 존엄하시다.","디테일에 눈물이 났다.","진열장이 풍족해졌다."]},
 {id:"kid",desc:"초등학생 말투(~했어여, ~해여)",q:["엄마가 물어보래여. 배송 며칠 걸려여?","이거 색이 사진이랑 같아여?","용돈으로 살 수 있어여?"],r:["너무 귀여워여!!","친구들한테 자랑했어여","또 사고 싶어여"]},
 {id:"poet",desc:"감성적인 일기 같은 말투",q:["이 아이가 조용히 제 곁에 올 수 있을까요, 배송은 며칠일까요?","색감이 사진 속 온기와 같을지 궁금합니다.","선물 포장은 마음을 담아 해 주실 수 있나요?"],r:["작은 상자 하나가 하루를 포근하게 만들어 주었다.","오래 곁에 두고 싶은 물건이다.","마음에 잔잔한 기쁨이 남았다."]},
 {id:"chung",desc:"충청도 사투리(~혀유, ~는규, 느긋함)",q:["이거 색깔이 사진 그대로인규?","배송은 얼마나 걸리는규?","크기가 얼만지 아시는규?"],r:["괜찮구먼유.","잘 맹글었네유.","포장도 깔끔혀유."]},
 {id:"excl",desc:"느낌표를 아주 많이 쓰는 텐션 높은 말투",q:["이거 실물도 예쁜가요!!","배송 빨리 와요!?","재입고 언제 돼요!!"],r:["너무너무 좋아요!!!","대박 완전 최고예요!!","재구매 무조건이에요!!!"]}
];
const hashStr=s=>{let h=0;for(const ch of String(s||""))h=(h*31+ch.charCodeAt(0))>>>0;return h};
const speechOf=c=>SPEECH.find(x=>x.id===c.speech)||SPEECH[hashStr(c.name)%SPEECH.length];
// 문의 문장 추가 풀 (말투·내용 다양)
const EXTRA_QUESTIONS=["혹시 다음 입고는 언제쯤 예정인지 알 수 있을까요?", "실제 상품 사진을 더 볼 수 있을까요?", "포장 상태로 받는 게 맞는지 확인하고 싶어요.", "해외 배송도 가능한가요?", "교환 신청은 상품을 받고 며칠 안에 해야 하나요?", "정품 인증 방법이 있나요?", "묶음 배송이 되는지 궁금합니다.", "결제 후에 주소 변경이 가능한가요?", "영수증은 따로 발급되나요?", "현금영수증 발급이 되는지 알려주세요.", "재입고 알림을 받고 싶은데 어떻게 신청하나요?", "이 상품 다른 색상도 나올 예정인가요?", "기프트카드로도 결제되나요?", "주말에도 배송이 되나요?", "배송 조회는 어디서 할 수 있나요?", "이거 실물 보면 더 예쁜가요? 궁금해요~", "혹시 오늘 주문하면 내일 도착해요?", "사이즈가 손에 들었을 때 어느 정도인지 감이 안 와요ㅠ", "포장지 색이 랜덤인가요?", "이 굿즈 세트로 사면 구성 달라지나요?", "선물용인데 메시지 카드 넣을 수 있어요?", "한정판 맞죠? 다시 안 나오나요?", "정식 라이선스 상품인지 궁금해요!", "이거 진짜 공식 굿즈임?", "배송 빠른 편임?", "다른 색은 없음?", "유통기한 같은 거 있음?", "재고 더 들어옴?", "이거 세탁 가능함?", "무료배송 기준 뭐임", "한 개만 사도 포장 해줌?", "재입고?", "옵션 추가 가능?", "환불돼요?", "언제 와요", "무게 얼마", "사이즈?", "정품임?", "할인 언제 끝나요", "아니 배송 왜 이렇게 느려요? 어쩌라고요?", "주문한 지 하루 됐는데 아직도 준비중이에요. 언제 보내줄 건데요?", "사진이랑 다르면 어떡할 건데요?", "그래서 교환은 되는 거예요 안 되는 거예요?", "상세페이지에 없는 얘기 물어보는데 답은 안 주시네요?", "다른 데선 더 싸던데 가격 좀 맞춰줄 수 없어요?", "쿠폰 왜 안 먹혀요? 장난해요?", "품절이면 품절이라고 미리 써놓으시지.", "이거 두 번째 문의인데 답이 없네요. 어쩌라고요?", "그냥 환불 해주세요. 이유는 안 물어보죠?", "이 인형 손 빠지나요?", "이거 전자레인지 돌려도 되나요?", "방수 되는 소재인가요?", "물에 씻어도 되나요?", "아이가 삼켜도 안전한가요?", "이 캐릭터 시리즈 몇 편이에요?", "애니 안 본 사람도 즐길 수 있어요?", "이거 밤에 빛나나요?", "배터리 들어가나요?", "얼굴 부분 실로 꿰맨 건가요 붙인 건가요?", "지난번 산 거 불량이었는데 교환 언제 돼요?", "박스가 찌그러져 왔던데 이거 교환 되나요?", "사진이랑 색이 너무 다르던데 이건 왜 그런 거예요?", "배송 메시지 적었는데 무시하고 던졌네요. 확인 부탁드립니다.", "포장 뜯자마자 한쪽이 부러져 있었어요. 어떻게 할 건가요?", "안녕하세요! 이번에 처음 구매해보려고 하는데요, 상품 상세페이지에 있는 크기가 실제로 어느 정도인지 손으로 쥐었을 때 감이 잘 안 와서요. 혹시 성인 손바닥 기준으로 비교해 주실 수 있을까요?", "선물로 보낼 건데 배송지가 회사예요. 수령인 이름이랑 부서를 같이 적으면 따로 확인해 주시나요? 그리고 포장은 명함 크기 카드 같이 넣어주실 수 있는지도 궁금합니다.", "장바구니에 넣어놓고 고민 중인데요, 이 상품이 다음 달에 다시 입고될 예정인지 미리 알 수 있을까요? 지금 사면 가격이 바뀌는지도 궁금해요.", "ㅋㅋ 이거 진짜 있는 상품 맞아요?", "이거 보고 바로 샀는데 언제 와요ㅋㅋ", "혹시 이거 리뷰 많아요?", "실물 만져본 분 계세요? 후기 좀요", "이거 캐릭터 이름 뭐예요?", "이 세트 몇 개 들어있는지 알려주세요", "답변 빨리 주세요 급해요", "혹시 이거 중고거래도 가능한가요? 농담이에요 ㅎㅎ", "주문한 지 3일 됐는데 송장 번호가 안 떠요. 출고는 된 건가요?", "택배사 바꿔서 보낼 수 있나요? 지난번에 분실된 적이 있어서요.", "주소를 잘못 적었는데 출고 전이면 수정 가능한가요?", "산간 지역인데 추가 배송비 얼마나 나오나요?", "제주도 배송도 같은 날 도착하나요?", "오늘 밤 12시 전에 주문하면 언제 출고되나요?", "명절 연휴 전에 받고 싶은데 언제쯤 가능할까요?", "배송 기사님이 문 앞에 두고 가셨는데 사진 올려도 되나요?", "같은 집으로 두 번 나눠서 보내주실 수 있어요?", "해외에서 주문하는데 관세는 제가 내야 하나요?", "뚜껑이 잘 안 닫히는 것 같은데 원래 그런가요?", "도장 벗겨짐이 있다는 후기를 봤는데 실제로 어떤가요?", "전체 높이가 상세페이지랑 다르게 작아 보여요. 확인 부탁드려요.", "스티커를 붙이는 방식인가요, 인쇄된 건가요?", "무광인가요 유광인가요? 사진에서는 구분이 안 가요.", "이 굿즈 가장자리가 날카로운가요? 아이가 만질 수 있어서요.", "냄새가 강하다는 후기가 있던데 어떤 소재인가요?", "접착력은 얼마나 오래 가나요? 벽에 붙이고 싶어서요.", "흠집이 있으면 바로 교환해 주시나요, 사진을 먼저 보내야 하나요?", "실제로 보면 색이 더 어두운가요 밝은가요?", "같은 상품이 다른 쇼핑몰에서 더 싸게 팔리던데 가격 조정 가능할까요?", "쿠폰 중복 사용이 안 되는 이유가 뭔가요?", "적립금 사용 기준이 어떻게 되나요?", "세일 기간이 끝나면 가격이 얼마로 돌아가나요?", "회원 등급은 어떻게 올리나요?", "단체 주문하면 할인 가능한가요? 한 열 개 정도 생각 중이에요.", "첫 구매 할인 쿠폰은 어디서 받나요?", "배송비 때문에 조금 더 사야 하는데 추천해 주실 상품 있나요?", "영수증에 상품명 대신 다른 이름이 찍혀 나오는데 확인 부탁드려요.", "결제 금액이 상품가보다 더 나온 것 같아요. 확인해 주세요.", "이번 달 안에 재입고 계획이 있나요?", "예약 판매는 결제 후 언제 받을 수 있나요?", "한정판은 추가 제작 계획이 있는지 궁금해요.", "입고 예정일이 자꾸 밀리는 이유가 있나요?", "품절된 상품 대기 신청하면 우선 알려주시나요?", "다음 굿즈 발매 일정 미리 알 수 있을까요?", "한정 수량이 몇 개인지 공개되나요?", "이 시리즈 나머지 종류도 같이 나오나요?", "단순 변심인데 반품하면 왕복 배송비 전부 내야 하나요?", "주문 취소를 했는데 환불 완료 문자가 안 왔어요.", "부분 환불은 가능한가요? 세트 중 하나만 돌려보내고 싶어요.", "교환할 때 옵션 바꿔도 차액을 내면 되나요?", "받은 상품이 두 개인데 하나만 주문했어요. 어떻게 하나요?", "선물 받은 건데 교환하고 싶어요. 영수증 없이도 되나요?", "환불 계좌를 잘못 입력했어요. 수정할 수 있을까요?", "이 캐릭터 원작 작품은 몇 권까지 나왔나요?", "구성품에 설명서가 들어 있나요?", "건전지가 포함되어 있나요?", "어린이 사용 연령 제한이 있나요?", "라이선스 번호를 확인할 수 있을까요?", "제조국이 어디인가요?", "이 굿즈 전용 케이스도 따로 파나요?", "사이즈 단위가 cm인가요 mm인가요?", "무게는 대략 얼마나 되나요?", "세트 안에 중복 상품이 들어가는 경우도 있나요?", "생일 선물인데 포장 카드에 손글씨 메시지 넣을 수 있나요?", "이 상품 기념일 선물로 괜찮을까요? 추천 이유가 궁금해요.", "회사에서 단체로 나눠 줄 건데 소량 주문도 되나요?", "아이돌 팬미팅 굿즈로 쓸 건데 미리 찍어볼 수 있는 행사가 있나요?", "행사장에서 직접 수령할 수 있는 방법이 있나요?", "사진 촬영용 샘플은 없나요?", "오프라인 매장이 있나요?", "고객센터 전화번호는 어디서 확인하나요?", "리뷰 이벤트는 언제 진행하나요?", "인스타 이벤트 당첨자 발표는 어디서 하나요?", "단골 혜택은 구체적으로 뭐가 있나요?", "친구 추천하면 적립금 주는 제도가 있나요?", "생일 쿠폰은 자동으로 발급되나요?", "받고 보니 상자 안에 다른 상품이 들어 있었어요. 확인 부탁드려요.", "결제 두 번 됐는데 한 번만 취소해 주실 수 있나요?", "배송 완료로 떴는데 물건을 못 받았어요.", "주문한 옵션이 아니라 다른 색이 왔어요. 어떻게 해야 하나요?", "택배 기사가 물건을 던진 것 같아요. 파손됐는데 보상되나요?", "수량이 한 개 모자라게 왔어요. 확인 부탁드려요.", "사은품이 빠져 있었어요. 따로 보내주시나요?", "이 인형 혹시 실제로 말하나요? 농담이고 소리 나는 기능 있는지 궁금해요.", "이거 물에 띄울 수 있나요? 욕조에서 쓰려고요ㅋㅋ", "이 굿즈 가방에 달면 무게 어떤가요?", "혹시 이 캐릭터 생일이 언제인지 아시나요?", "이거 밤에 어둡게 하면 빛나나요?", "이 상품 포장지 뜯지 않고 반품할 수 있나요?", "이 굿즈 들고 여행 가도 괜찮을까요? 기내 반입 되나요?", "뽑기 상품이랑 이거 중에 뭐가 더 희귀한가요?"];
const recentRv=[];
const speechMsg=(c,kind)=>{if(kind==="q")return Math.random()<.9?genQuestion(speechOf(c).id):pick([...speechOf(c).q,...EXTRA_QUESTIONS]);const sp=speechOf(c);if(Math.random()<.9)return genReview(sp.id);const all=[...sp.r,...(REVIEWS[sp.id]||[])],fresh=all.filter(x=>!recentRv.includes(x)),m=pick(fresh.length?fresh:all);recentRv.push(m);if(recentRv.length>120)recentRv.shift();return m};
const PAY = ["가상 카드 결제","카카오페이","네이버페이","토스페이","계좌이체","PAYCO"];
// 초기화 직후엔 처음 개업한 가게라 손님이 거의 없다. 20일(게임 시간) 정도에 걸쳐 늘고, 평판이 높으면 더 빨리 는다
// 손님 수는 시간·상품 수가 아니라 누적 판매(와 평판)에 비례해 늘어남. 상한 없음
const openFactor=()=>{try{const rep=Math.max(0,Number(localStorage.getItem("shoppingmall_reputation"))||0),sold=(state.products||[]).reduce((n,x)=>n+Number(x.sold||0),0);return .06*Math.pow(1+sold/12,.8)*(1+rep/60)}catch{return .06}};
const customerMultiplier=()=>Math.min(100,Math.max(1,Math.floor(Number(localStorage.getItem("shoppingmall_customer_multiplier"))||1)));
const state = {running:false,timer:null,nextVisitAt:0,products:[],coupons:[],customers:[],clock:Date.now(),dayKey:"",dailyCount:0,stats:{visits:0,orders:0,sales:0,carts:0,abandoned:0,questions:0,reviews:0,failures:0},weather:{label:"날씨 확인 중",effect:0,code:null,updatedAt:0,location:"인천"},auctions:[],aiCalls:0,logs:[]};

const panel = document.createElement("section");
panel.id = "autonomousAiPanel";
panel.style.cssText = "position:relative;width:100%;max-width:100%;box-sizing:border-box;max-height:none;overflow:visible;background:#171717;color:#fff;border:1px solid #444;border-radius:14px;padding:16px;font:13px/1.55 system-ui;box-shadow:none";
panel.innerHTML = ` <header style="display:flex;align-items:center;justify-content:space-between;gap:8px"><strong style="font-size:16px">자율형 AI 고객 시뮬레이터</strong><span style="font-size:11px;color:#aaa">ADMIN TOOL</span></header>
  <div id="aiBody">
    <p id="aiStatus" style="color:#bbb;margin:8px 0">상품과 고객 데이터를 불러올 준비가 됐어.</p>\n    <label style="display:block;font-size:11px;color:#bbb;margin:8px 0 4px">Gemini API 키 (칸마다 하나씩)</label><div id="aiKeyList" style="display:grid;gap:6px"></div><div style="display:flex;gap:6px;margin-top:6px"><button id="aiAddKey" type="button" style="flex:1;background:#333;color:#fff;border:1px solid #555;border-radius:8px;padding:9px">＋ 키 추가</button><button id="aiSaveKey" type="button" style="background:#555;color:#fff;border:0;border-radius:8px;padding:0 14px">저장</button></div><p style="font-size:10px;color:#999;margin:4px 0">한 키의 한도가 다 차면 다음 키로 자동 전환해. 페이지를 닫았던 동안의 방문은 다음에 열 때 채워 넣어(최대 48시간).</p>\n    <div id="aiStats" style="background:#242424;border-radius:10px;padding:10px;line-height:1.8"></div>
    <div style="display:flex;gap:7px;margin-top:10px">
      <label style="display:flex;align-items:center;gap:6px;color:#ddd;font-size:12px;white-space:nowrap">손님 유입 배수 <input id="aiCustomerMultiplier" type="number" min="1" max="100" step="1" value="1" style="width:66px;border:1px solid #ddd;border-radius:9px;padding:9px;background:#fff;color:#171717">배</label>
      <button id="aiStart" style="flex:1;background:#7563e8;color:white;border:0;border-radius:9px;padding:10px;font-weight:700">시뮬레이션 시작</button>
      <span style="align-self:center;color:#bbb;font-size:11px;padding:0 6px">방문 시점 완전 랜덤</span>
    </div>
    <p style="font-size:11px;color:#999;margin:8px 0">현실 시간 동기화 · 방문 간격 랜덤 · 가상 주문 · 실결제 없음</p>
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
$("#aiCustomerMultiplier").value=String(customerMultiplier());$("#aiCustomerMultiplier").onchange=e=>{
 const value=Math.min(100,Math.max(1,Math.floor(Number(e.target.value)||1)));
 e.target.value=String(value);localStorage.setItem("shoppingmall_customer_multiplier",String(value));
 if(state.running){clearTimeout(state.timer);state.nextVisitAt=now()+nextDelay();state.timer=setTimeout(tick,Math.max(1000,state.nextVisitAt-Date.now()));persistClock().catch(console.error);}
 log("손님 유입 배수 "+value+"배 적용 · 시간은 현실과 동일하게 진행");
};
$("#aiSaveKey").onclick=()=>{const keys=[...new Set([...panel.querySelectorAll(".aiKeyInput")].map(i=>i.value.trim()).filter(Boolean))];localStorage.setItem(KEY_STORE,JSON.stringify(keys));localStorage.removeItem("shoppingmall_gemini_api_key");keyRest.clear();log("Gemini API 키 "+keys.length+"개를 저장했어.");};
const log = message => {
 const at=state.clock||Date.now(),entry={at,message,time:new Date(at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})};
 state.logs.unshift(entry);state.logs=state.logs.slice(0,40);window.shoppingmallAiLogs=state.logs;
 const mount=document.querySelector("#aiActivityLog");
 if(mount){const row=document.createElement("div");row.textContent=entry.time+" · "+message;row.style.cssText="padding:9px 2px;border-bottom:1px solid #f0f0f0;font-size:13px;line-height:1.55;color:#555";mount.prepend(row);while(mount.children.length>35)mount.lastChild.remove();}
};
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
 // 읽기 절약: 통계용 활동/주문 전체 읽기는 10분에 한 번만 (그 사이엔 저장해 둔 통계 재사용)
 let cached=null;try{cached=JSON.parse(localStorage.getItem("object_ai_statscache")||"null")}catch{}
 const reuse=cached&&Date.now()-cached.at<10*60*1000;
 const empty={docs:[]};
 const [ps,cs,us,clockSnap,activitySnap,orderSnap]=await Promise.all([
  getDocs(collection(db,"shoppingmall_products")),
  getDocs(collection(db,"shoppingmall_coupons")),
  getDocs(collection(db,"shoppingmall_ai_customers")),
  getDoc(doc(db,"shoppingmall_ai_clock","current")),
  reuse?empty:getDocs(collection(db,"shoppingmall_ai_activity")),
  reuse?empty:getDocs(collection(db,"shoppingmall_orders"))
 ]);
 state.products=ps.docs.map(d=>({id:d.id,...d.data()}));rivalSync(state.products);seasonSync(state.products);
 state.coupons=cs.docs.map(d=>({id:d.id,...d.data()})).filter(c=>c.active!==false);
 state.customers=us.docs.map(d=>({id:d.id,...d.data()}));
 const aucSnap=await getDocs(collection(db,"shoppingmall_auctions"));state.auctions=aucSnap.docs.map(d=>({id:d.id,...d.data()}));
 const rvSnap=await getDocs(collection(db,"shoppingmall_reviews"));state.reviewCache=rvSnap.docs.map(d=>({id:d.id,...d.data()}));
 const activities=activitySnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0));
 const aiOrders=orderSnap.docs.map(d=>({id:d.id,...d.data()})).filter(o=>o.aiCustomer===true||o.simulated===true&&o.aiCustomerId);
 if(!reuse){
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
 try{localStorage.setItem("object_ai_statscache",JSON.stringify({at:Date.now(),stats:state.stats,logs:state.logs}))}catch{}
 }else{state.stats=cached.stats;state.logs=cached.logs||[]}
 window.shoppingmallAiLogs=state.logs;
 {const am=document.querySelector("#aiActivityLog");if(am)am.innerHTML=state.logs.length?state.logs.slice(0,35).map(x=>'<div style="padding:9px 2px;border-bottom:1px solid #f0f0f0;font-size:13px;line-height:1.55;color:#555">'+new Date(x.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+" · "+String(x.message||"").replace(/</g,"&lt;").replace(/>/g,"&gt;")+"</div>").join(""):'<div style="padding:12px 2px;color:#999;font-size:13px">아직 활동 기록이 없어.</div>';}
 const logEl=$("#aiLog");if(!logEl)return;logEl.innerHTML="";
 for(const entry of state.logs){const el=document.createElement("div");el.textContent=new Date(entry.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})+" · "+entry.message;el.style.cssText="padding:4px 0;border-bottom:1px solid #333";logEl.append(el);}
 const today=localDayKey(Date.now());
 const saved=clockSnap.exists()?clockSnap.data():null;
 if(saved?.dayKey===today){state.dayKey=today;state.dailyCount=Number(saved.dailyCount)||0;state.nextVisitAt=Number(saved.nextVisitAt)||0;}
 else{state.dayKey=today;state.dailyCount=0;state.nextVisitAt=Number(saved?.nextVisitAt)||0;await persistClock();}
 render();
}
function activityMessage(a){
 const d=a.details||{},name=a.customerName||"가상 고객";
 if(a.action==="visit")return ""+name+" 방문";
 if(a.action==="purchase")return ""+name+" 구매 · "+(d.productName||"상품")+" · "+money(d.total||0);
 if(a.action==="add_to_cart")return ""+name+" · "+(d.productName||"상품")+" 장바구니 담고 이탈";
 if(a.action==="leave")return name+" 상품 구경 후 이탈";
 if(a.action==="question")return ""+name+" 상품 문의";
 if(a.action==="review")return ""+name+" 구매 후기";
 if(a.action==="payment_failed")return ""+name+" 결제 실패";
 if(a.action==="view_product")return name+" 상품 조회 · "+(d.productName||"");
 return name+" · "+a.action;
}
function createPersona(){
 const p=pick(personas),name=pick(surnames)+pick(given);
 return {name,age:rand(19,39),job:p.job,type:p.type,budget:p.budget,patience:p.patience,impulse:p.impulse,priceSensitivity:p.price,interests:p.interests,speech:pick(SPEECH).id,visits:0,orders:0,totalSpent:0,favoriteProductIds:[],memory:[],createdAt:now(),lastVisit:0,waitlist:!!p.waitlist,alt:p.alt||[],collector:!!p.collector,series:"",drifted:false,simulated:true,...habits()};
}
async function maybeDrift(c){
  if(!c.alt?.length||c.drifted||(c.visits||0)<3||!chance(0.3))return;
  c.interests=c.alt;c.drifted=true;
  await saveProfile(c,{interests:c.alt,drifted:true});
  log(""+c.name+" 취향 변경 · "+c.alt.join(", "));
}
async function getCustomer(){
 if(state.customers.length&&chance(0.12)){
  const c=pick(state.customers);await maybeDrift(c);return {...c,isReturning:true};
 }
 const referrers=state.customers.filter(x=>(x.orders||0)>=1),rf=referrers.length&&chance(0.08)?pick(referrers):null;const c=createPersona();if(rf){c.referredBy=rf.id;c.interests=[...rf.interests];c.type="추천받은 "+c.type;log(""+rf.name+"님 추천으로 신규 고객 유입");}const ref=await addDoc(collection(db,"shoppingmall_ai_customers"),c);c.id=ref.id;state.customers.push(c);return c;
}
const price=p=>{const s=Number(p.salePrice||0);return s>0&&s<Number(p.price)?s:Number(p.price||0)};
// 고객별 구매 습관: 특정 작품만 / 신상품 즉시 / 세일 대기 / 쿠폰 단골 (재입고 대기는 waitlist 고객이 따로 있음)
function habits(){const h={},gs=[...new Set(state.products.map(p=>p.genre).filter(Boolean))];
 if(gs.length&&chance(.12)){h.seriesOnly=true;h.series=pick(gs)}
 if(chance(.15))h.newBuyer=true;if(chance(.15))h.waitSale=true;if(chance(.15))h.couponUser=true;return h}
function habitMult(c,p){let m=1;
 if(c.seriesOnly)m*=p.genre===c.series?1.8:.3;
 if(c.newBuyer)m*=p.createdAt&&now()-Number(p.createdAt)<86400000?2:.85;
 if(c.waitSale)m*=Number(p.salePrice||0)>0&&Number(p.salePrice)<Number(p.price)?1.8:.6;
 return m}
function rankProduct(c,p){
 let score=1;
 if(c.interests?.includes(p.category)||c.interests?.includes(p.type))score+=3;
 if((c.favoriteProductIds||[]).includes(String(p.id)))score+=0.5;
 if((c.recentProductIds||[]).slice(-5).includes(String(p.id)))score-=7;
 const ratio=price(p)/Math.max(1,c.budget||30000);
 score+=ratio<0.45?2:ratio<0.8?1:ratio>1.5?-3:-1;
 score+=popularityOf(p);
 if(p.createdAt&&Date.now()-Number(p.createdAt)<86400000)score+=1.5;
 if(state.fever&&state.fever.id===String(p.id)&&now()<state.fever.until)score+=6;
 if(Number(p.stock)<=0)score=-100;if(p.type==="limited"){score+=p.demand==="high"?5:p.demand==="low"?-2:1;if(p.rarity==="rare")score+=4;}
 const cat=catOfProduct(p);score+=Math.min(4,affinityOf(c,cat)*0.4);if(p.genre)score+=Math.min(3,affinityOf(c,"g:"+p.genre)*0.5);if(c.lastCategory===cat)score+=0.5;
 if(score>0)score*=viralMult(p)*boostOf(p)*pickBoostOf(p)*rivalMult(p)*seasonMult(p)*xMult(p)*habitMult(c,p);
 if(flashFor(p))score*=2;
 return score;
}
function chooseProduct(c){
 const pool=state.products.filter(p=>Number(p.stock)>0&&(!p.endDate||p.endDate>=new Date().toISOString().slice(0,10))&&!(p.type==="limited"&&p.saleOpenAt&&now()<new Date(p.saleOpenAt).getTime()));
 const ranked=pool.map(p=>({p,score:Math.max(0.2,rankProduct(c,p))}));if(!ranked.length)return null;const total=ranked.reduce((s,x)=>s+x.score,0);let n=Math.random()*total;for(const x of ranked){n-=x.score;if(n<=0)return x.p}return ranked[ranked.length-1].p;
}
// 방문 상황: 같은 상품이라도 손님이 왜 왔는지에 따라 구매·문의·후기가 달라짐
const SITUATIONS=[
 {w:58},
 {w:10,buy:.12,label:"급하게 필요해서 왔어요"},
 {w:8,buy:-.04,q:true},
 {w:8,buy:.05,label:"선물 찾는 중"},
 {w:5,review:[{t:"배송이 너무 늦었어요.",r:2},{t:"박스가 찌그러져 왔어요.",r:1},{t:"사진이랑 색이 달라요.",r:1},{t:"포장이 허술해서 걱정했어요.",r:2},{t:"생각보다 많이 작아요.",r:1},{t:"재고 기다리다 너무 오래 걸렸어요.",r:1},{t:"상품에 작은 스크래치가 있었어요.",r:2},{t:"설명이랑 소재가 달라요.",r:1},{t:"교환 신청했는데 답이 늦어요.",r:1},{t:"가격에 비해 퀄리티가 아쉬워요.",r:2},{t:"받고 보니 색이 탁해요.",r:1},{t:"택배 기사님이 문 앞에 두고 가셨어요.",r:1},{t:"옵션 하나가 빠져서 왔어요.",r:2},{t:"괜찮은데 조금 아쉬운 점이 있어요.",r:3},{t:"기대한 것보다는 평범해요.",r:3},{t:"무난하게 쓸 만해요.",r:3},{t:"포장이 꼼꼼하고 배송도 빨랐어요!",r:4},{t:"사진보다 실물이 훨씬 예뻐요.",r:5},{t:"캐릭터 표정이 살아 있어서 만족해요.",r:5},{t:"선물했는데 친구가 너무 좋아했어요.",r:4},{t:"가격 대비 퀄리티 최고예요.",r:5},{t:"재구매 의사 있어요. 다음엔 다른 옵션도 살게요.",r:5},{t:"디테일이 생각보다 섬세해요.",r:4},{t:"색감이 화사해서 책상 위에 두니 예뻐요.",r:5},{t:"배송 메시지도 친절했어요.",r:5},{t:"크기가 딱 좋아요.",r:4}]},
 {w:7,q:true,ask:pick(["배송은 며칠 정도 걸리나요?","상품 크기가 상세페이지와 동일한가요?","선물 포장도 가능한가요?","옵션별 재고가 남아 있나요?","교환이나 반품은 어떻게 신청하나요?","상품 소재를 자세히 알 수 있을까요?","주문 후 옵션 변경이 가능한가요?"])},
 {w:7,buy:.08,label:"친구가 추천해서요"},
 {w:9,buy:-.1,label:"구경하러 왔어요"}
];
const TOTAL_SIT=SITUATIONS.reduce((s,x)=>s+x.w,0);
function pickSituation(){let r=Math.random()*TOTAL_SIT;for(const x of SITUATIONS){if((r-=x.w)<=0)return x}return SITUATIONS[0]}
function reviewBoost(p){const rs=(state.reviewCache||[]).filter(r=>String(r.productId)===String(p.id)&&r.type==="review");if(!rs.length)return 0;const avg=rs.reduce((s,r)=>s+Number(r.rating||0),0)/rs.length,detail=rs.filter(r=>String(r.text||"").length>=40).length;return Math.max(-0.15,Math.min(0.15,(avg-3)*0.05+Math.min(detail,3)*0.03));}
function repBoost(){return Math.max(-0.1,Math.min(0.1,Number(localStorage.getItem("shoppingmall_reputation")||0)*0.005));}
const BOOST_KEY="object_exposure_boost";
function boostOf(p){try{const b=JSON.parse(localStorage.getItem(BOOST_KEY)||"null");if(b&&String(b.id)===String(p.id)&&Date.now()<Number(b.until))return Number(b.mult)||2}catch(e){}return 1}
const POP_PICK_KEY="object_popular_picks";
function popPicks(){try{return JSON.parse(localStorage.getItem(POP_PICK_KEY)||"{}")}catch(e){return {}}}
function pickedKey(p,k){const list=popPicks()[p.genre||p.category||"미분류"]||[];const i=k.indexOf(":");if(i<0)return false;const value=k.slice(i+1);return list.some(x=>x.value===value)}
function pickBoostOf(p){const keys=Object.keys(p.variantStock||{});return keys.some(k=>pickedKey(p,k)&&Number(p.variantStock[k])>0)?1.6:1}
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
 buy=Math.max(0.01,Math.min(0.85,buy*rivalMult(product)*seasonMult(product)*xMult(product)*habitMult(customer,product)*popupMult()*adMult()*evMult("demand")));
 const vm=viralMult(product);if(vm>1)buy=Math.min(0.85,buy*vm);
 if(flashFor(product))buy=Math.min(0.9,buy+0.25);
 const r=Math.random();if(r<buy)return {action:"purchase",quantity:(ratio<0.45&&customer.impulse>0.7)||(tierOf(customer)==="다이아"&&chance(0.3))?2:1};
 if(sit.review&&r<buy+0.3){const x=pick(sit.review);return typeof x==="string"?{action:"review",message:x,rating:pick(sit.rating||[3])}:{action:"review",message:x.t,rating:x.r}}
 if(sit.q&&r<buy+0.20)return {action:"question",message:sit.ask||speechMsg(customer,"q")};
 if(vm>1.5&&chance(0.25))return {action:"question",message:speechMsg(customer,"q")};
 if(r<buy+0.06)return {action:"wish"}; // 찜은 장바구니보다 훨씬 자주 쓴다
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
  log(""+(i+1)+"번 키 "+(badKey?"사용 불가":"한도 초과")+(i+1<keys.length?" · 다음 키로 전환":""));
 }
 throw new Error(last);
}
// 인기 점수(0~10): 6시간에 한 번만 AI에게 묻고 저장해 둬서 토큰을 아낌
const POP_KEY="shoppingmall_ai_popularity";
async function refreshPopularity(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(POP_KEY))||{}}catch{}
 state.popularity=saved.scores||{};
 return; // AI는 내가 쓴 글 평가에만 사용 (인기 분석 호출 중단)
 if(Date.now()-Number(saved.at||0)<12*3600000)return;
 const list=state.products.filter(p=>Number(p.stock)>0).sort((a,b)=>Number(b.sold||0)-Number(a.sold||0)).slice(0,40).map(p=>[String(p.id),String(p.name||"").slice(0,30),p.category||p.type||"",price(p),Number(p.sold||0)]);
 if(!list.length)return;
 localStorage.setItem(POP_KEY,JSON.stringify({at:Date.now(),scores:state.popularity})); // 실패해도 바로 다시 부르지 않음
 try{
  const out=await callGemini("한국 굿즈샵 상품 목록 [id,이름,분류,가격,판매량]이야. 판매량과 한국에서의 캐릭터·굿즈 인기를 보고 각 상품의 인기 점수를 0~10 정수로 매겨. {\"id\":점수} JSON만 반환.\n"+JSON.stringify(list),{temperature:0.1,maxOutputTokens:350});
  state.popularity=out;localStorage.setItem(POP_KEY,JSON.stringify({at:Date.now(),scores:out}));
  log("인기 상품 분석 갱신");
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
  return null; // AI는 내가 쓴 글 평가에만 사용 → 구매 결정은 규칙 기반
 }catch(error){console.warn("AI decision fallback:",error);if(savedKeys().length)log("Gemini 오류 · "+(error.message||"응답 실패"));return null;}
}

async function recordActivity(c,action,details={}){
 await addDoc(collection(db,"shoppingmall_ai_activity"),{customerId:c.id,customerName:c.name,persona:c.type,action,details,createdAt:now(),simulated:true});
}
async function saveProfile(c,patch){
 Object.assign(c,patch);
 const before=c.tier||"브론즈",after=tierOf(c,now());
 if(after!==before){c.tier=after;patch={...patch,tier:after};log(""+c.name+" "+before+" → "+after+" 등급 변경");}
 const stored=state.customers.find(x=>String(x.id)===String(c.id));if(stored)Object.assign(stored,patch);
 if(c.id){const safePatch=Object.fromEntries(Object.entries(patch).filter(([,value])=>value!==undefined));if(Object.keys(safePatch).length)await updateDoc(doc(db,"shoppingmall_ai_customers",c.id),safePatch);}
}
// 상품 요청 문의: 장르·아이템을 지정해 "이런 거 있었으면" 하는 문의 (추가되면 구매 가능성이 올라가도록 장르 선호도 반영)
const REQ_GENRES=["러브라이브","귀멸의 칼날","주술회전","체인소맨","스파이패밀리","원신","블루 아카이브","명탐정 코난","짱구","산리오","포켓몬","우마무스메","진격의 거인","원피스","나루토","도라에몽","바이올렛 에버가든","소드 아트 온라인","일본 레트로","고양이 테마","우주·천체","바다 생물","중세 판타지","K-POP 아이돌","게임 일러스트","빈티지 패션","미니멀 디자인"];
const REQ_ITEMS=["아크릴 스탠드","키링","인형","피규어","머그컵","파우치","스티커","포스터","타월","뱃지","쿠션","텀블러","노트","탁상 달력","에코백","휴대폰 케이스","오르골","퍼즐","마스킹 테이프","클리어 파일"];
const REQ_TEMPLATES=["{g} 쪽 {i} 나오면 바로 살게요","혹시 {g} {i} 만들어 주실 계획 있나요?","{g} 팬인데 {i} 같은 거 없을까요?","{i} 굿즈 있었으면 좋겠어요 ({g})","요즘 {g} 이야기 많던데 {i} 입고되면 알려주세요","{g} {i} 나오면 세트로 여러 개 살 것 같아요","그냥 {g} 테마 {i} 한번 만들어 봐요 제발ㅠ","{i}가 {g} 캐릭터로 나오면 얼마일까요?","{g} 굿즈 더 있나요? 특히 {i} 찾는 중이에요","{g} {i} 다음 입고 언제쯤 되나요?"];
function makeRequest(){
  const pool=[...new Set([...REQ_GENRES,...state.products.map(p=>p.genre).filter(Boolean)])];
  const g=pick(pool),i=pick(REQ_ITEMS);
  return {genre:g,item:i,text:pick(REQ_TEMPLATES).replace("{g}",g).replace("{i}",i)};
}
async function writeReview(c,p,question=false,decision={}){
 state.reviewCache=[...(state.reviewCache||[]),{productId:String(p.id),type:question?"question":"review",rating:question?0:Number(decision.rating||5),text:String(decision.message||"")}];
 let req=null;if(question&&!decision.message&&chance(0.1))req=makeRequest();
 if(req){c.affinity={...(c.affinity||{}),["g:"+req.genre]:Number((c.affinity||{})["g:"+req.genre]||0)+3};await saveProfile(c,{affinity:c.affinity});}
 const text=req?req.text:String(decision.message||"").slice(0,500)||speechMsg(c,question?"q":"r");
 await addDoc(collection(db,"shoppingmall_reviews"),{title:question?"상품 문의":"구매 후기",option:"",images:[],productId:String(p.id),productName:p.name,type:question?"question":"review",category:req?"상품 요청":(question?"상품":"후기"),requestGenre:req?.genre||"",requestItem:req?.item||"",name:c.name,text,rating:question?0:Number(decision.rating||5),image:"",createdAt:now(),status:"미답변",simulated:true,aiCustomerId:c.id});
 if(question)state.stats.questions++;else state.stats.reviews++;
 await recordActivity(c,question?"question":"review",{productId:String(p.id),text});
 log((question?"":"")+c.name+" "+(question?"문의":"후기")+" · "+p.name);
}
// 옵션별 수요: 옵션마다 인기 차이가 있도록 고정 가중치(상품·옵션 조합마다 항상 같은 값)
function optionDemand(p,k){let h=0;const t=String(p.id)+"|"+k;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;return 0.6+(h%100)/100*0.9}
function pickOption(p){const keys=Object.keys(p.variantStock||{}).filter(k=>Number(p.variantStock[k])>0);if(!keys.length)return "";const ws=keys.map(k=>optionDemand(p,k)*(pickedKey(p,k)?2:1));let r=Math.random()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<keys.length;i++){r-=ws[i];if(r<=0)return keys[i]}return keys[keys.length-1]}
// 한 주문에 다른 상품을 함께 담는 경우(약 30%): 재고 있는 다른 상품 1~2개 추가
function extraLinesFor(p){
 const out=[];if(!chance(0.3))return out;
 const pool=state.products.filter(x=>x.id!==p.id&&Number(x.stock)>0&&x.type!=="kuji"&&x.type!=="gacha"&&x.category!=="가챠");
 const n=Math.min(pool.length,rand(1,2));
 for(let i=0;i<n;i++){const x=pick(pool.filter(y=>!out.some(o=>o.p.id===y.id)));if(!x)break;const vk=pickOption(x),st=vk?Number(x.variantStock[vk]):Number(x.stock),q=Math.max(1,Math.min(rand(1,2),st));out.push({p:x,vk,qty:q,price:price(x)})}
 return out;
}
async function createOrder(c,p,decision){
 const vk=pickOption(p),vstock=vk?Number(p.variantStock[vk]):Infinity;
 const extras=extraLinesFor(p);
 const fl=flashFor(p),qty=Math.max(1,Math.min(3,Number(decision.quantity)||1,Number(p.stock)||1,vstock,fl?Number(fl.remaining):99));
 const today=new Date(now()).toISOString().slice(0,10),generalCoupons=state.coupons.filter(x=>!x.memberUid&&x.active!==false&&(!x.expiresAt||x.expiresAt>=today)),subtotal=(fl?Number(fl.price):price(p))*qty+extras.reduce((a,x)=>a+x.price*x.qty,0),mine=state.coupons.find(x=>String(x.memberUid)===String(c.id)&&x.active!==false&&(!x.expiresAt||x.expiresAt>=today)),coupon=mine||(generalCoupons.length&&chance(c.couponUser?1:.18)?pick(generalCoupons):null);
 let discount=0;
 if(coupon){const val=Number(coupon.value||coupon.amount||0);discount=coupon.kind==="percent"?Math.floor(subtotal*val/100):Math.min(subtotal,val);if(coupon.minimumOrder&&subtotal<Number(coupon.minimumOrder))discount=0;if(coupon.maxDiscount)discount=Math.min(discount,Number(coupon.maxDiscount));}
 const shipping=subtotal-discount>=30000?0:3000,total=subtotal-discount+shipping;
 const failed=decision.action==="payment_failed"||chance(.025);
 const cancelRequested=!failed&&chance(.035);
 const order={userId:null,items:[{id:p.id,name:p.name,cost:p.cost!=null&&p.cost!==""?Number(p.cost):null,price:fl?Number(fl.price):price(p),qty,optionText:vk||"기본",variantKey:vk,image:p.image||"",kind:"goods"},...extras.map(x=>({id:x.p.id,name:x.p.name,cost:x.p.cost!=null&&x.p.cost!==""?Number(x.p.cost):null,price:x.price,qty:x.qty,optionText:x.vk||"기본",variantKey:x.vk,image:x.p.image||"",kind:"goods"}))],subtotal,discount,shippingFee:shipping,pointUsed:0,pointsEarned:failed?0:Math.floor(total*TIER_BENEFIT[tierOf(c)].point),total:failed?0:total,requestedTotal:total,coupon:coupon?.code||"",status:failed?"결제 실패":cancelRequested?"결제 완료":"배송 완료",paymentStatus:failed?"가상 결제 실패":"가상 결제 완료",paymentMethod:pick(PAY),paymentReference:"AI-SIM-"+Date.now(),paymentMode:"simulation",date:new Date(now()).toLocaleString("ko-KR"),createdAt:now(),customer:{name:c.name,phone:"SIM-"+c.id.slice(-8),postcode:"00000",address:"가상 배송지",memo:"AI 가상 고객 주문"},simulated:true,aiCustomer:true,aiPending:true,aiCustomerId:c.id,customerType:c.type,customerTier:tierOf(c),cancelRequested};
 const ref=await addDoc(collection(db,"shoppingmall_orders"),order);
 if(!failed)for(const x of extras){const np={stock:Math.max(0,Number(x.p.stock)-x.qty),sold:Number(x.p.sold||0)+x.qty,...(x.vk?{variantStock:{...x.p.variantStock,[x.vk]:Math.max(0,Number(x.p.variantStock[x.vk])-x.qty)}}:{})};await updateDoc(doc(db,"shoppingmall_products",String(x.p.id)),np);Object.assign(x.p,np)}
 if(!failed){state.contagion={cat:p.category,until:now()+3*3600000};await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Math.max(0,Number(p.stock)-qty),sold:Number(p.sold||0)+qty,...(vk?{variantStock:{...p.variantStock,[vk]:Math.max(0,Number(p.variantStock[vk])-qty)}}:{})});p.stock=Math.max(0,Number(p.stock)-qty);p.sold=Number(p.sold||0)+qty;state.stats.orders++;state.stats.sales+=total;c.orders=(c.orders||0)+1;c.totalSpent=(c.totalSpent||0)+total;
 const tierBefore=tierOf(c),earned=Math.floor(total*TIER_BENEFIT[tierBefore].point),prev=monthSpentOf(c);
 c.monthKey=monthKey(now());c.monthSpent=prev+total;c.points=(c.points||0)+earned;
 if(mine){await updateDoc(doc(db,"shoppingmall_coupons",mine.id),{active:false,usedAt:now()});mine.active=false;}
 if(chance(TIER_BENEFIT[tierBefore].coupon)){const exp=new Date(now()+30*dayMs).toISOString().slice(0,10),code="MEM"+Math.random().toString(36).slice(2,8).toUpperCase();const cref=await addDoc(collection(db,"shoppingmall_coupons"),{code,kind:"percent",value:TIER_BENEFIT[tierBefore].off,minimumOrder:0,maxDiscount:0,memberUid:c.id,expiresAt:exp,active:true,simulated:true});state.coupons.push({id:cref.id,code,kind:"percent",value:TIER_BENEFIT[tierBefore].off,memberUid:c.id,expiresAt:exp,active:true});log(""+c.name+" "+tierBefore+" 전용 "+TIER_BENEFIT[tierBefore].off+"% 쿠폰 발급");}
 c.favoriteProductIds=[...new Set([...(c.favoriteProductIds||[]),String(p.id)])];if(fl){const left=Number(fl.remaining)-qty;await updateDoc(doc(db,"shoppingmall_flash","current"),{remaining:left});state.flash={...fl,remaining:left};if(left<=0)await endFlash();}const cat=catOfProduct(p),genreKey=p.genre?"g:"+p.genre:null;c.affinity={...(c.affinity||{}),[cat]:affinityOf(c,cat)+qty,...(genreKey?{[genreKey]:affinityOf(c,genreKey)+qty}:{})};c.lastCategory=cat;log(""+c.name+" "+p.name+" "+money(total)+" 구매");}
 else{state.stats.failures++;log(""+c.name+" 결제 실패 · "+p.name);}
 await recordActivity(c,failed?"payment_failed":"purchase",{orderId:ref.id,productId:String(p.id),total:failed?0:total});
 await saveProfile(c,{orders:c.orders,totalSpent:c.totalSpent,monthKey:c.monthKey,monthSpent:c.monthSpent||0,points:c.points||0,favoriteProductIds:c.favoriteProductIds,affinity:c.affinity,lastCategory:c.lastCategory,lastVisit:now(),memory:[...(c.memory||[]),failed?"결제 실패 경험":p.name+" 구매"].slice(-20)});

}

// 쿠지 뽑기: 손님이 가끔 쿠지 티켓을 뽑음 (남은 티켓과 상품 등급 기준)
async function kujiDrawTick(){
 const ks=state.products.filter(x=>x.type==="kuji"&&Number(x.stock)>0);if(!ks.length||!state.customers.length)return;
 const p=pick(ks),ref=doc(db,"shoppingmall_kuji_config",String(p.id)),snap=await getDoc(ref);if(!snap.exists())return;
 const k=snap.data(),prizes=(k.prizes||[]).filter(x=>Number(x.remaining??x.quantity)>0),tp=price(p),left=Number(k.remainingTickets||0);
 if(!prizes.length||!tp||left<=0)return;
 const c=pick(state.customers),count=Math.min(rand(1,3),left);
 // 남은 수량 비율대로 뽑기 (S/A/B는 수량이 적어 자연히 드묾)
 const wins=[];for(let n=0;n<count;n++){const pool=prizes.filter(x=>Number(x.remaining??x.quantity)>0),sum=pool.reduce((a,x)=>a+Number(x.remaining??x.quantity),0);let r=Math.random()*sum,pz=pool[pool.length-1];for(const x of pool){r-=Number(x.remaining??x.quantity);if(r<=0){pz=x;break}}pz.remaining=Number(pz.remaining??pz.quantity)-1;wins.push({id:pz.id,tier:pz.tier,name:pz.name,image:pz.image||""})}
 const total=tp*count,t=now();
 await addDoc(collection(db,"shoppingmall_orders"),{userId:null,items:[{id:p.id,name:p.name,cost:p.cost!=null&&p.cost!==""?Number(p.cost):null,price:tp,qty:count,optionText:"기본",variantKey:"",image:p.image||"",kind:"goods"}],subtotal:total,discount:0,shippingFee:0,pointUsed:0,pointsEarned:0,total,requestedTotal:total,coupon:"",status:"배송 완료",paymentStatus:"가상 결제 완료",paymentMethod:pick(PAY),paymentReference:"AI-SIM-"+t,paymentMode:"simulation",date:new Date(t).toLocaleString("ko-KR"),createdAt:t,customer:{name:c.name,phone:"SIM-"+String(c.id).slice(-8),postcode:"00000",address:"가상 배송지",memo:"AI 쿠지"},simulated:true,aiCustomer:true,aiCustomerId:c.id,customerType:c.type,customerTier:tierOf(c)});
 await addDoc(collection(db,"shoppingmall_kuji_draws"),{userId:null,customerEmail:"",customerName:c.name,kujiId:String(p.id),title:k.title||p.name,count,amount:total,wins,lastOne:null,createdAt:t,paymentMode:"simulation",paymentStatus:"가상 결제 완료"});
 await updateDoc(ref,{remainingTickets:left-count,prizes:k.prizes});
 await updateDoc(doc(db,"shoppingmall_products",String(p.id)),{stock:Math.max(0,left-count),sold:Number(p.sold||0)+count});
 log(""+c.name+" 쿠지 "+count+"회 · "+money(total));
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
  const snap=await getDocs(query(collection(db,"shoppingmall_orders"),where("aiPending","==",true))); // 읽기 절약: 후기 확인 전 주문만
  const order=snap.docs
   .map(d=>({id:d.id,...d.data()}))
   .filter(o=>(o.aiCustomer===true||o.simulated===true&&o.aiCustomerId)&&o.status==="배송 완료"&&!o.aiReviewChecked)
   .sort((a,b)=>Number(a.createdAt||0)-Number(b.createdAt||0))[0];
  if(!order)return;
  // 확률 판정 결과와 무관하게 한 번만 확인해 중복 후기와 반복 호출을 방지
  await updateDoc(doc(db,"shoppingmall_orders",order.id),{aiReviewChecked:true,aiPending:false,aiReviewCheckedAt:Date.now()});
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
  log(""+c.name+" · "+p.name+" 재입고 알림 신청");
  return true;
}

async function fulfillRestocks(){
  const FK="object_rst_chk",fn=Date.now();if(fn-Number(localStorage.getItem(FK)||0)<5*60*1000)return;localStorage.setItem(FK,String(fn)); // 읽기 절약
  const snap=await getDocs(collection(db,"shoppingmall_restock"));
  for(const d of snap.docs){
    const r=d.data();
    if(r.status!=="대기"||!r.aiCustomerId)continue;
    const p=state.products.find(x=>String(x.id)===String(r.productId));
    const c=state.customers.find(x=>String(x.id)===String(r.aiCustomerId));
    if(!p||!c||Number(p.stock)<=0||!chance(0.6))continue;
    await updateDoc(doc(db,"shoppingmall_restock",d.id),{status:"구매 완료",fulfilledAt:now()});
    await createOrder(c,p,{action:"purchase",quantity:1});
    log(""+c.name+" · 재입고된 "+p.name+" 구매");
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
 log(""+c.name+" · "+current.productName+" "+money(amount)+" 입찰");
}

async function substituteBuy(c){if(!c.waitlist)return false;const out=state.products.find(p=>Number(p.stock)<=0&&(c.interests||[]).includes(p.category));if(!out||!chance(0.35))return false;const alt=state.products.filter(x=>Number(x.stock)>0&&x.category===out.category&&String(x.id)!==String(out.id));if(!alt.length)return false;const p=pick(alt);log(""+c.name+" · "+out.name+" 품절 → "+p.name+" 대체 구매");await createOrder(c,p,{action:"purchase",quantity:1});return true;}

async function visit(){
 if(!simTime)await refreshPopularity();
 const c=await getCustomer();state.stats.visits++;state.dailyCount++;
 const rare=state.products.filter(p=>p.rarity==="rare"&&Number(p.stock)>0);if(rare.length&&(!state.fever||now()>=state.fever.until)&&chance(0.01)){const f=pick(rare);state.fever={id:String(f.id),until:now()+6*3600000};log(""+f.name+" 수집 열풍!");}
 if(chance(0.03)&&c.interests?.length&&CATS.some(x=>!c.interests.includes(x))){const add=pick(CATS.filter(x=>!c.interests.includes(x))),drop=pick(c.interests),aff=Object.fromEntries(Object.entries(c.affinity||{}).map(([k,v])=>[k,v*0.8]));await saveProfile(c,{interests:[...c.interests.filter(x=>x!==drop),add],affinity:aff});log(""+c.name+" 관심 변화: "+drop+" → "+add);}
 const p=chooseProduct(c);if(p&&!simTime&&chance(0.2))bumpWish(p.id,1);await saveProfile(c,{lastVisit:now(),visits:(c.visits||0)+1});
 if(c.collector&&!c.series&&p?.genre){c.series=p.genre;await saveProfile(c,{series:p.genre});}
 if(chance(0.004)){const old=state.products.filter(x=>Number(x.sold||0)<=2&&Number(x.stock)>0);if(old.length){const f=pick(old);state.fever={id:String(f.id),until:now()+12*3600000};log(""+f.name+" 역주행!");}}
 if(!state.niche||chance(0.01)){const low=state.products.filter(x=>Number(x.sold||0)<=3&&Number(x.stock)>0);if(low.length){state.niche=pick(low);log("숨은 명품 발견 · "+state.niche.name);}}
 await recordActivity(c,"visit",{returning:!!c.isReturning});
 log((c.isReturning?"↩ ":"")+c.name+" ("+c.age+"세 "+c.job+" · "+c.type+") 방문");
 if(c.waitlist&&await joinWaitlist(c))return;
 if(await substituteBuy(c))return;
 if(chance(0.15))await aiBid(c);
 if(!p){state.stats.abandoned++;log(c.name+" · 둘러볼 상품이 없어 이탈");return;}
 const recent=[...(c.recentProductIds||[]),String(p.id)].slice(-12);await saveProfile(c,{recentProductIds:recent});
 const sit=pickSituation();
 const d=!simTime&&state.dailyCount%50===0?await askGemini(c,p,"shopping"):localDecision(c,p,sit);
 if(!d||!["purchase","wish","cart","leave","browse","question","review","payment_failed"].includes(d.action)){
  log(""+c.name+" · AI 응답이 유효하지 않아 이번 행동은 실행하지 않았어.");
  await recordActivity(c,"ai_unavailable",{productId:String(p.id),reason:"invalid_ai_response"});
  return;
 }
 const action=d.action;
 await recordActivity(c,"view_product",{productId:String(p.id),productName:p.name});
 if(action==="question"||action==="review"){await writeReview(c,p,action==="question",d);return;}
 if(action==="leave"||action==="browse"){state.stats.abandoned++;await recordActivity(c,"leave",{productId:String(p.id)});log(c.name+" · "+p.name+" 구경 후 이탈");return;}
 if(action==="wish"){state.stats.wishes=(state.stats.wishes||0)+1;if(!simTime)bumpWish(p.id,1);await recordActivity(c,"wishlist",{productId:String(p.id),productName:p.name});log(""+c.name+" · "+p.name+" 찜");await saveProfile(c,{favoriteProductIds:[...new Set([...(c.favoriteProductIds||[]),String(p.id)])].slice(-30),memory:[...(c.memory||[]),p.name+" 찜"].slice(-20)});return;}
 if(action==="cart"){state.stats.carts++;await recordActivity(c,"add_to_cart",{productId:String(p.id),productName:p.name});log(""+c.name+" · "+p.name+" 장바구니 담고 이탈");await saveProfile(c,{memory:[...(c.memory||[]),p.name+" 장바구니 보관"].slice(-20)});return;}
 if(action==="purchase"||action==="payment_failed"){await createOrder(c,p,{...d,action});return;}
}
function localDayKey(timestamp){const d=new Date(timestamp);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
async function persistClock(){
 await setDoc(doc(db,"shoppingmall_ai_clock","current"),{dayKey:state.dayKey,dailyCount:state.dailyCount,nextVisitAt:state.nextVisitAt||0,updatedAt:Date.now()},{merge:true});
}
function ensureRealDay(){
 const gameNow=now(),key=localDayKey(gameNow);
 state.clock=gameNow;
 if(key!==state.dayKey){state.dayKey=key;state.dailyCount=0;log("날짜 변경 · 오늘 방문 집계 초기화");persistClock().catch(console.error);}
}
function nextDelay(from=now()){
 // 갓 오픈한 가게: 평균 간격만 시간대별로 두고, 실제 간격은 매번 완전 무작위(지수분포)
 const h=new Date(from).getHours();
 // 손님 유입을 확실히 늘리되 평균 2~3분에 한 명씩, 너무 몰리지 않게
 const meanMin=h<8?15:h<12?8:h<18?7:h<23?7:15;
 const f=openFactor(),raw=Math.max(1000,Math.min(Math.min(30*60*1000,30*60*1000/f),(-Math.log(1-Math.random())*meanMin*60*1000)/(customerMultiplier()*f)));return raw; // 현실 시간 기준 방문 간격, 손님 배수만큼 유입 증가
}
// 페이지가 닫혀 있던 동안의 방문을 그 시각 기록으로 채움 (AI 호출 없음)
let simTime=0;
const now=()=>simTime||Date.now();
async function catchUp(){
 let at=Math.max(state.nextVisitAt,Date.now()-48*3600000),count=0;
 const today=localDayKey(Date.now());
 while(state.running&&at<=Date.now()&&count<15){
  simTime=state.clock=at;
  const before=state.dailyCount;
  try{await visit();}catch(e){console.error(e);log("오류: "+(e.message||"고객 행동 처리 실패"));break;}
  finally{simTime=0;}
  if(localDayKey(at)!==today)state.dailyCount=before;
  count++;at+=nextDelay(at);
  state.nextVisitAt=at;await persistClock();render();
 }
 state.clock=Date.now();
 if(count)log("닫혀 있던 동안 방문 "+count+"명 반영");
}
// 하루 문의 제한 상태
let supportToday={key:"",n:0};
// AI 가상 고객의 상품 희망/고객센터 문의 생성 (방문당 1.2%, 하루 최대 8건)
async function postSupportInquiry(){
 const dk=localDayKey(Date.now());
 if(supportToday.key!==dk)supportToday={key:dk,n:0};
 if(!state.customers.length||!chance(0.12))return;
 const c=pick(state.customers);
 const cat=chance(0.7)?"제품 요청":"추천 요청";
 const genres=["진격의 거인", "주술회전", "러브라이브", "귀멸의 칼날", "에반게리온", "스파이 패밀리", "명탐정 코난", "원신", "강철의 연금술사", "원피스", "나루토", "블리치", "헌터x헌터", "드래곤볼", "원펀맨", "체인소 맨", "쿠니가미", "도쿄 구울", "약속의 네버랜드", "소드 아트 온라인", "리제로", "전생했더니 슬라임이었던 건에 대하여", "나의 히어로 아카데미아", "죠죠의 기묘한 모험", "데스노트", "코드 기어스", "퍼스트 건담", "건담 시리즈", "미소녀 전사 세일러문", "프리큐어", "포켓몬스터", "젤다의 전설", "슈퍼 마리오", "모여봐요 동물의 숲", "붕괴 스타레일", "명일방주", "블루 아카이브", "우마무스메", "프로세카", "아이돌마스터", "아이카츠", "니케", "스텔라 블레이드", "블랙 클로버", "페어리 테일", "나츠메 우인장", "은하영웅전설", "하이큐!!", "슬램덩크", "유유백서", "소녀 혁명 유테나", "카드캡터 사쿠라", "산리오 캐릭터즈", "치이카와", "짱구는 못말려", "도라에몽", "고스트 오브 쓰시마", "바이오하자드", "디아블로", "리그 오브 레전드", "발로란트", "오버워치", "스타크래프트", "모두의 마블", "에이펙스 레전드", "오리 앤 더 윌 오브 더 위스프", "젤다 왕국의 눈물", "카우보이 비밥", "공각기동대", "노라가미", "반지의 제왕", "해리 포터", "겨울왕국", "주토피아", "토이 스토리", "슈렉", "드래곤 길들이기", "두근두근 메모리얼", "월드 트리거", "마법사의 약혼자", "종말의 발키리", "도깨비", "오징어 게임", "이상한 변호사 우영우", "더 글로리", "재벌집 막내아들", "사이버펑크 2077", "마인크래프트", "포켓몬 레전즈", "신비아파트", "뽀로로", "키다리 아저씨", "클라나드", "싸이코패스", "스즈메의 문단속", "너의 이름은", "날씨의 아이", "걸즈 앤 판처", "은혼", "바나나 피쉬", "철권", "스트리트 파이터", "메이플스토리", "던전앤파이터", "로스트아크", "카트라이더", "쿠키런", "헬로 키티", "마이 멜로디", "파이널 판타지", "드래곤 퀘스트", "페르소나", "니어 오토마타", "몬스터 헌터", "메탈기어 솔리드", "닌텐도 스위치 젤다", "하츠네 미쿠", "초속 5센티미터", "스즈키 군", "엔젤 비츠", "소라 바다", "슬레이어즈", "그렌라간", "다이의 대모험", "빙과", "안녕 자두야", "스텔라이브", "홀로라이브", "니지산지", "ENA(이니)", "에어 기어", "캐슬 오브 헤븐", "플래닛 크래시", "고블린 슬레이어", "전생 귀족", "어둠의 마법사", "짱구", "요괴워치", "던전 밥", "표백", "관찰 일기", "더 파이널", "비밀의 숲", "이태원 클라쓰", "나 혼자만 레벨업", "전지적 독자 시점", "신의 탑", "템페스트", "화산귀환", "모두의 가족", "진 여신", "사이보그 009", "AKIRA 아키라", "엘프 노래", "용사 파티", "도쿄 리벤저스", "호그와트 레거시", "블랙 미러", "스타워즈", "어벤져스", "마블 시네마틱 유니버스", "DC 유니버스", "스파이더맨", "배트맨", "슈퍼맨", "원더우먼", "캡틴 아메리카", "아이언맨", "가디언즈 오브 갤럭시", "트랜스포머", "쥬라기 공원", "인크레더블", "라푼젤", "모아나", "엔칸토", "겨울왕국 2", "몬스터 주식회사", "업", "코코", "니모를 찾아서"];
 const goods=["아크릴 스탠드","아크릴 키링","캔뱃지","포토카드","인형","피규어","스티커","클리어파일","태피스트리","파우치","안경닦이","머그컵","쿠션","가방","문구류"];
 const prompt=[
  "너는 실제 굿즈 쇼핑몰 고객이야. 고객센터에 자연스러운 요청을 하나 작성해.",
  "반드시 JSON 객체 하나만 반환해. 다른 설명은 쓰지 마.",
  '형식: {"title":"제목 20자 이내","text":"내용 1~2문장 80자 이내"}',
  "문의 유형: "+cat+".",
  cat==="제품 요청"?"요청 내용에는 작품명(장르)을 구체적으로 적어. 예: '진격의 거인 피규어를 더 들여와 주세요', '러브라이브 아크릴 스탠드 종류를 늘려 주세요'. 목록은 예시일 뿐이라 목록에 없는 작품명을 써도 괜찮아. 실존 인물 이름은 쓰지 마. 굿즈 종류는 다음 중 하나만 골라 같이 적어: "+goods.join(", ")+".":"기존 취향을 바탕으로 실제 굿즈 종류나 장르를 추천해 달라고 요청해. 재입고 여부를 묻거나 재입고·입고 알림을 요청하지 마. 특정 작품명이나 캐릭터명은 만들지 마.",
  "요청은 장르 하나 또는 굿즈 종류 하나에만 집중해. 예: 판타지 장르 상품을 더 들여와 주세요 / 아크릴 키링 종류를 더 판매해 주세요.",
  "고객 말투: "+speechOf(c).desc,
  "고객 관심 분류: "+(c.interests||[]).join(", ")+" / 직업: "+c.job
 ].join("\n");
 let out;
 try{out=await callGemini(prompt,{temperature:0.4,maxOutputTokens:80});}
 catch(e){const m=String(e.message||"");log("문의 생성 실패 · "+(/high demand|overload|503|UNAVAILABLE/i.test(m)?"AI 서버가 잠깐 바빠요. 다음 손님 때 다시 시도할게요.":m||"AI 응답 오류"));return;}
 const inquiryText=String(out.text||"").trim().slice(0,300);
 if(!inquiryText)return;
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"support",category:cat,title:String(out.title||cat).slice(0,30),name:c.name,text:inquiryText,rating:0,userId:null,productId:"",productName:"",images:[],image:"",option:"",createdAt:now(),status:"미답변",simulated:true,aiCustomerId:c.id});
 
 supportToday.n++;
 state.stats.questions++;
 await recordActivity(c,"question",{text:inquiryText});
 log(""+c.name+" · "+cat);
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
  "가격 조건이나 최소 수량 같은 구체적인 제안을 한 가지 넣어. 과장된 광고 문구는 쓰지 마." ].join("\n");
 let out;
 try{out=await callGemini(prompt,{temperature:0.4,maxOutputTokens:80});}
 catch(e){log("판매 제안 생성 실패 · "+(e.message||"AI 응답 오류"));return;}
 const offerText=String(out.text||"").trim().slice(0,300);
 if(!offerText)return;
 await addDoc(collection(db,"shoppingmall_reviews"),{type:"offer",category:"판매 제안",title:String(out.title||"판매 제안").slice(0,30),name:role,text:offerText,rating:0,userId:null,productId:"",productName:"",images:[],image:"",option:"",createdAt:now(),status:"미답변",simulated:true});
 log(""+role+" 판매 제안 도착");
}
// 가상 주문 배송 상태 자동 진행 (AI 호출 없음, 5분마다 Firestore 확인)
async function advanceShipping(){
 const CHECK_KEY="shoppingmall_ai_shipping_checked_at";
 const nowMs=Date.now(),last=Number(localStorage.getItem(CHECK_KEY)||0);
 if(nowMs-last<5*1000)return;
 localStorage.setItem(CHECK_KEY,String(nowMs));
 try{
  const snap=await getDocs(query(collection(db,"shoppingmall_orders"),where("status","in",["결제 완료","상품 준비 중","배송 중"])));
  for(const orderDoc of snap.docs){
   const order=orderDoc.data();
   if(order.simulated!==true||order.status==="배송 완료")continue;
   if(!["결제 완료","상품 준비 중","배송 중"].includes(String(order.status||"")))continue;
   const rawAt=order.createdAt;
   const createdAt=typeof rawAt==="number"?rawAt:
    rawAt&&typeof rawAt.toMillis==="function"?rawAt.toMillis():
    rawAt&&typeof rawAt.seconds==="number"?rawAt.seconds*1000:0;
   if(!createdAt||nowMs-createdAt<20*1000)continue;
   await updateDoc(doc(db,"shoppingmall_orders",orderDoc.id),{status:"배송 완료",statusAt:nowMs,updatedAt:nowMs});
   console.info("AI 시뮬레이션 배송 완료:",orderDoc.id);
  }
 }catch(error){
  localStorage.removeItem(CHECK_KEY);
  throw error;
 }
}
async function reputationTick(){
 const RK="object_rep_chk",nw=Date.now();if(nw-Number(localStorage.getItem(RK)||0)<10*60*1000)return;localStorage.setItem(RK,String(nw)); // 읽기 절약: 10분에 한 번
 const snap=await getDocs(collection(db,"shoppingmall_reviews"));let rep=Number(localStorage.getItem("shoppingmall_reputation")||0);const now=Date.now();
 for(const d of snap.docs){const r=d.data();if(!r.aiCustomerId||r.repCounted)continue;
  if(r.status==="답변 완료"){
   let score=2,verdict=null;
   try{const out=await callGemini('너는 굿즈 쇼핑몰의 AI 고객이야. 네가 보낸 글과 운영자의 답변을 읽고 답변에 대한 만족도를 판정해.\n반드시 JSON 객체 하나만 반환: {"score":-2~2 정수,"mood":"만족 또는 보통 또는 불만","reason":"한 문장 40자 이내"}\n구체적이고 친절한 답변이면 +1~+2, 성의 없거나 틀린 답변이면 -1~-2.\n[내 글] '+r.text+'\n[운영자 답변] '+(r.reply||"(내용 없음)"),{temperature:0.3,maxOutputTokens:120});
    verdict={mood:String(out.mood||"").slice(0,10),reason:String(out.reason||"").slice(0,60)};score=Math.max(-2,Math.min(2,Math.round(Number(out.score)||0)));}
   catch(e){log("답변 판정 실패 · 기본 반영");verdict={mood:"판정 실패",reason:""};}
   rep+=score;verdict.score=score;
   await updateDoc(doc(db,"shoppingmall_reviews",d.id),{repCounted:true,aiVerdict:verdict});
   log("AI 고객 판정 · "+verdict.mood+" "+(score>0?"+":"")+score+(verdict.reason?" · "+verdict.reason:""));
  }else if(now-Number(r.createdAt||0)>3*86400000){rep-=2;await updateDoc(doc(db,"shoppingmall_reviews",d.id),{repCounted:true});log("미답변 불만 입소문 · 평판 -2");}
 }
 localStorage.setItem("shoppingmall_reputation",String(Math.max(-20,Math.min(20,rep))));}
async function tickBody(){
 ensureRealDay();
 try{await advanceShipping();}catch(e){console.warn("배송 처리 실패",e);}
 try{await visit();}catch(e){console.error(e);log("오류: "+(e.message||"고객 행동 처리 실패"));}
 try{await fulfillRestocks();}catch(e){console.warn("재입고 구매 처리 실패",e);}
 try{if(state.viral&&viralActive()){const vm=viralMult({id:state.viral.productId});if(vm>1.5&&chance(Math.min(0.8,(vm-1)/8)))await visit();}}catch(e){console.warn("바이럴 방문 실패",e);}
 try{const hm=xHot();if(hm>1.2&&chance(Math.min(0.85,(hm-1)/3)))await visit();}catch(e){console.warn("홍보 방문 실패",e);} // 홍보 효과: 그 상품 쪽으로 손님 추가 유입
 try{await maybeStartViral();}catch(e){console.warn("바이럴 시작 실패",e);}
 try{if(state.flash&&!state.flash.closed&&Number(state.flash.endsAt)<=Date.now())await endFlash();}catch(e){console.warn("특가 종료 실패",e);}
 try{await maybeStartSupplierOffer();}catch(e){console.warn("특가 시작 실패",e);}
 try{if(chance(0.15))await kujiDrawTick();}catch(e){console.warn("쿠지 뽑기 실패",e);}
 try{if(flashActive()&&chance(0.5))await visit();}catch(e){console.warn("특가 방문 실패",e);}
 if(state.viral&&!viralActive()&&!state.viralEndLogged){state.viralEndLogged=true;log("SNS 화제 종료: "+(state.viral.productName||"화제 상품"));}
 try{await postSupportInquiry();}catch(e){console.warn("문의 처리 실패",e);}
 try{await postSellerOffer();}catch(e){console.warn("판매 제안 처리 실패",e);}
 try{await postShippedReviews();}catch(e){console.warn("후기 처리 실패",e);}
 try{await reputationTick();}catch(e){console.warn("평판 처리 실패",e);}
 try{await persistClock();}catch(e){console.error("시뮬레이터 시계 저장 실패",e);}
 try{const c=JSON.parse(localStorage.getItem("object_ai_statscache")||"null");if(c)localStorage.setItem("object_ai_statscache",JSON.stringify({at:c.at,stats:state.stats,logs:state.logs.slice(0,35)}))}catch{}
 render();
}
let tickBusy=false,tickStartedAt=0;
async function tick(){
 if(!state.running)return;
 if(tickBusy&&Date.now()-tickStartedAt<180000){clearTimeout(state.timer);state.timer=setTimeout(tick,30000);return;}
 tickBusy=true;tickStartedAt=Date.now();
 clearTimeout(state.timer);state.nextVisitAt=now()+nextDelay();state.timer=setTimeout(tick,Math.max(1000,state.nextVisitAt-Date.now()));
 try{await tickBody();}catch(e){console.error(e);}finally{tickBusy=false;}
}
async function startSimulation(resume){
 if(state.running)return;
 $("#aiStart").disabled=true;
 try{
  if(!savedKeys().length)log("Gemini 키 없이 기본 규칙으로 손님이 와요. (키를 넣으면 말투가 더 자연스러워져요)");
  await loadData();await loadViral();await loadFlash();await postShippedReviews();await refreshWeather();
  if(!state.products.some(p=>Number(p.stock)>0)){log("판매 가능한 재고가 없어.");return;}
  ensureRealDay();
  state.running=true;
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
 }catch(e){state.running=false;const quota=/quota|resource-exhausted/i.test(String(e.message||e.code||""));log(quota?"오늘 Firestore 한도 초과. 자동 재시도 안 함.":"초기화 실패: "+e.message);if(!quota&&localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"&&savedKeys().length&&!state.retryScheduled){state.retryScheduled=true;setTimeout(()=>{state.retryScheduled=false;startSimulation(resume)},60000);}}
 finally{$("#aiStart").disabled=false;render();}
}
$("#aiStart").onclick=async()=>{
 if(state.running){
  state.running=false;localStorage.removeItem("shoppingmall_ai_simulator_enabled");
  clearTimeout(state.timer);clearInterval(state.weatherTimer);log("영업 종료");render();return;
 }
 await startSimulation(false);
};

// 관리자 페이지를 떠나면(탭 전환, 닫기) AI를 멈추고, 다시 열면 저장된 설정으로 재개
function pauseSimulationForLeave(){
 if(!state.running)return;
 state.running=false;clearTimeout(state.timer);clearInterval(state.weatherTimer);
 persistClock().catch(console.error);
 log("화면을 떠나서 AI 응대를 멈췄어. 다시 열면 재개돼.");
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){pauseSimulationForLeave();return;}if(document.visibilityState==="visible"&&!state.running&&localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"){log("화면으로 돌아와서 AI 응대를 다시 시작할게.");startSimulation(true);}});
window.addEventListener("pagehide",pauseSimulationForLeave);

// AI 모드가 꺼져 있어도, 관리자 페이지를 열 때 밀린 방문을 랜덤 규칙으로 한 번에 채움 (AI 호출 없음)
async function catchUpOnOpen(){
 if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1")return;
 try{
  await loadData();await loadViral();await loadFlash();
  if(!state.nextVisitAt||state.nextVisitAt>Date.now()||!state.products.length)return;
  state.running=true;
  await refreshPopularity();
  await catchUp();
 }catch(e){log("밀린 기록 반영 실패: "+(e.message||e));}
 finally{state.running=false;render();}
}
render();
if(localStorage.getItem("shoppingmall_ai_simulator_enabled")==="1"){
 log("저장된 AI 모드 실행 상태를 확인했어. 자동으로 영업을 재개할게.");
 startSimulation(true);
}
else{catchUpOnOpen();}
