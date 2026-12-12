// 깜짝 이벤트: 몇 시간에 한 번 가끔 일어나는 소소한 사건. 현금·평판·X 팔로워에 영향. 상태는 이 기기(localStorage).
import {cash,notify} from "./ops.js";
const K="object_surprise_v1",H=36e5,ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const rep=d=>{try{localStorage.setItem("shoppingmall_reputation",String(Number(localStorage.getItem("shoppingmall_reputation")||0)+d))}catch{}};
const fol=d=>{try{const x=JSON.parse(localStorage.getItem("object_x_v1")||"{}");x.followers=Math.max(0,(x.followers||1200)+d);localStorage.setItem("object_x_v1",JSON.stringify(x))}catch{}};
const EV=[
 ["유명인이 다녀갔어요","지나가던 유명인이 오브제 사진을 올렸어요. 가게가 화제가 됐어요!",()=>{rep(3);fol(ri(500,2500))}],
 ["택배 파손 사고","배송 중 박스가 찌그러졌어요. 보상 비용이 나갔어요.",()=>cash("expense",-ri(30,150)*1e3,"택배 파손 보상")],
 ["길고양이가 가게에 들어왔어요","손님들이 귀엽다고 난리예요. 후기가 따뜻해졌어요.",()=>rep(1)],
 ["바닥에서 지갑 발견","주인을 찾아줬더니 사례금을 주셨어요.",()=>cash("manual",ri(3,8)*1e4,"지갑 찾아준 사례금")],
 ["유튜버 리뷰 영상","작은 유튜버가 오브제 리뷰 영상을 올렸어요. X 팔로워도 늘었어요.",()=>{rep(2);fol(ri(300,1500))}],
 ["정전이 났어요","잠깐 정전으로 주문 몇 건을 놓쳤어요.",()=>cash("expense",-ri(5,20)*1e4,"정전으로 인한 손실")],
 ["단골 손님의 선물","단골 손님이 직접 만든 쿠키를 두고 가셨어요. 마음이 따뜻해요.",()=>rep(1)],
 ["작은 도둑 사건","진열대에서 물건이 몇 개 사라졌어요.",()=>cash("expense",-ri(2,12)*1e4,"물건 분실")],
 ["악플 논란","누군가 근거 없는 악플을 달았어요. 평판이 조금 떨어졌어요.",()=>{rep(-2);fol(-ri(50,300))}],
 ["복권 소액 당첨","재미로 산 복권이 소액 당첨됐어요!",()=>cash("manual",ri(10,40)*1e4,"복권 당첨금")],
 ["소상공인 지원금 선정","지역 소상공인 지원 사업에 뽑혔어요.",()=>cash("manual",ri(30,60)*1e4,"소상공인 지원금")],
 ["지역 신문 인터뷰","동네 신문에서 오브제를 소개했어요.",()=>{rep(2);fol(ri(100,600))}],
 ["화재 경보 오작동","소방 점검 소동으로 영업이 잠깐 멈췄어요.",()=>cash("expense",-ri(5,15)*1e4,"영업 중단 손실")],
 ["손님이 팁을 놓고 갔어요","포장이 마음에 들었대요. 작은 팁이 생겼어요.",()=>cash("manual",ri(1,4)*1e4,"손님 팁")],
 ["옆 가게와 합동 이벤트 제안","옆 가게 사장님과 즉석에서 합동 이벤트를 했어요. 손님이 늘었어요.",()=>{rep(1);fol(ri(100,500))}],
 ["수도관 누수","창고 쪽 수도관이 새서 수리했어요.",()=>cash("expense",-ri(8,25)*1e4,"누수 수리비")]];
export function surpriseTick(){try{const S=JSON.parse(localStorage.getItem(K)||"{}"),now=Date.now();if(now-(S.at||0)<2*H)return;S.at=now;if(Math.random()<.4){const e=pick(EV);e[2]();notify("깜짝 소식",e[0]+" — "+e[1],"admin","")}localStorage.setItem(K,JSON.stringify(S))}catch{}}
