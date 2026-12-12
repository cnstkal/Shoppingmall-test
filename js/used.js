// 줍줍마켓: 희귀 중고 매물을 흥정/경매로 웃돈 주고 사와 우리 쇼핑몰에 웃돈 붙여 판다. 상태는 이 기기(localStorage), 구매 시 상품이 등록되고 현금이 나간다.
import {db} from "./firebase.js";
import {doc,setDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {cash} from "./ops.js";
const K="object_used_v1",MIN=6e4,H=36e5,$=s=>document.querySelector(s),pick=a=>a[Math.floor(Math.random()*a.length)],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),rn=(a,b)=>a+Math.random()*(b-a);
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),r1=n=>Math.round(n/1000)*1000;
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)},left=t=>{const m=Math.max(0,Math.ceil((t-Date.now())/MIN));return m>=60?Math.floor(m/60)+"시간 "+m%60+"분":m+"분"};
const POOL=[["한정판 건담 MG 초회특전판",180000],["단종 애니 오리지널 포스터 세트",90000],["작가 사인 미개봉 아크릴 스탠드",60000],["빈티지 전자음 장난감 로봇",250000],["절판 아트북 초판",120000],["가챠 프로토타입 샘플 세트",400000],["일본 이벤트 한정 피규어",320000],["코믹마켓 한정 회지 풀세트",150000],["단종 카드게임 부스터 박스",500000],["극장 특전 필름 컬렉션",75000],["90년대 비매품 키링 풀컬렉션",210000]];
const SELLERS=[["고집불통 김씨",2],["보통 박씨",3],["느긋한 이씨",5],["급처분 최씨",5],["까칠한 정씨",2]];
let S;const sync=()=>{try{S={list:[],log:[],lastGen:0,seq:0,...JSON.parse(localStorage.getItem(K)||"{}")}}catch{S={list:[],log:[],lastGen:0,seq:0}}};sync();const save=()=>{try{S.list=S.list.slice(-30);localStorage.setItem(K,JSON.stringify(S))}catch{}};
function gen(){const [title,base]=pick(POOL),market=r1(base*rn(.9,1.35)),[seller,pat]=pick(SELLERS),r=Math.random(),now=Date.now(),kind=r<.14?"deal":r<.34?"auction":"normal";
 const l={id:"u"+now+(S.seq++),title,market,est:[r1(market*rn(.75,.95)),r1(market*rn(1.05,1.3))],seller,pat,kind,born:now,msgs:[],status:"open",mine:false,tickAt:now};
 if(kind==="deal"){l.ask=r1(market*rn(.35,.55));l.floor=l.ask;l.exp=now+2*H}
 else if(kind==="auction"){l.cur=r1(market*rn(.4,.6));l.ask=l.cur;l.exp=now+ri(10,45)*MIN}
 else{l.ask=r1(market*rn(1,1.5));l.floor=r1(market*rn(.8,1.02));l.exp=now+ri(6,24)*H;l.msgs=[["s","안녕하세요, 이 물건 구매 원하시면 가격 제안 주세요."]]}
 S.list.push(l)}
function tick(){sync();const now=Date.now();
 const n=Math.min(4,Math.floor((now-S.lastGen)/(25*MIN)));for(let i=0;i<n&&S.list.filter(l=>l.status==="open").length<8;i++)gen();if(n>0||!S.lastGen)S.lastGen=now;if(!S.list.length)for(let i=0;i<4;i++)gen();
 for(const l of S.list){if(l.status!=="open")continue;const steps=Math.floor((now-l.tickAt)/(3*MIN));
  if(steps>0)l.tickAt+=steps*3*MIN;
  if(l.kind==="auction"){for(let i=0;i<Math.min(steps,10)&&now>=0;i++)if(Math.random()<.45&&l.cur<l.market*1.25){l.cur=r1(l.cur*rn(1.04,1.1));l.mine=false}l.ask=l.cur}
  else for(let i=0;i<Math.min(steps,40);i++)if(Math.random()<(l.kind==="deal"?.04:.008)&&!l.deal){l.status="gone";l.msgs.push(["s","죄송해요, 다른 분께 팔렸어요."]);break}
  if(l.status==="open"&&now>=l.exp){if(l.kind==="auction"){if(l.mine)l.status="won";else l.status="lost"}else l.status="gone"}}
 save()}
const find=id=>S.list.find(l=>l.id===id);
function offer(l,p){if(l.kind==="auction"){const min=r1(l.cur*1.05);if(p<min)return"입찰가는 최소 "+money(min)+" 이상이에요";l.cur=p;l.mine=true;l.ask=p;l.msgs.push(["m","입찰 "+money(p)]);return"입찰했어요! 마감까지 지켜봐요"}
 l.msgs.push(["m",money(p)+"에 살게요"]);
 if(p>=l.ask){l.status="deal";l.price=p;l.msgs.push(["s","좋아요! 그 가격에 드릴게요."]);return"거래 성사!"}
 if(l.kind==="deal"){l.msgs.push(["s","특가라 흥정은 안 돼요."]);return"특가 매물은 흥정이 안 돼요"}
 if(p>=l.floor&&Math.random()<.75){l.status="deal";l.price=p;l.msgs.push(["s","음… 알겠어요. 그 가격에 드릴게요."]);return"흥정 성공!"}
 l.pat-=p<l.ask*.5?2:1;if(l.pat<=0){l.status="gone";l.msgs.push(["s","그 가격엔 안 팔아요. 거래 안 할래요."]);return"판매자가 거래를 거절했어요 (포기)"}
 const c=r1(Math.max(l.floor*1.04,(p+l.ask)/2));l.ask=Math.min(l.ask,c);l.msgs.push(["s",pick(["그건 너무 낮아요. ","조금만 더 주세요. "])+money(l.ask)+"까지는 해드릴게요."]);return"역제안: "+money(l.ask)}
async function settle(l,price,sell){try{cash("purchase",-price,"중고거래 매입 · "+l.title+" ("+l.seller+")");const id=Date.now(),p={id,name:l.title+" (희귀매물)",category:"희귀매물",genre:"",price:sell,salePrice:0,cost:price,stock:1,sold:0,desc:"중고 시장에서 어렵게 구한 희귀 매물입니다. 단 1개!",image:"",images:[],tone:"#f4efff",options:[],type:"normal",tag:"RARE",wishCount:0,createdAt:id,updatedAt:id};
  await setDoc(doc(db,"shoppingmall_products",String(id)),p);l.status="bought";l.paid=price;l.sell=sell;S.log.unshift({at:id,t:l.title+" 매입 "+money(price)+" → 판매가 "+money(sell)});S.log=S.log.slice(0,20);save();return l.title+" 구매 완료! 상품 등록됨 (판매가 "+money(sell)+")"}catch(e){return"실패: "+(e.code||e.message)}}
let sel=null,typing=false;
function draw(){if(typing)return;const l=sel&&find(sel);
 if(l){const m=l.kind==="auction"?"현재가":"판매자 희망가",won=l.status==="won";
  $("#jbBody").innerHTML='<div class="cs-room"><div class="cs-rh"><button data-back>‹</button><b>'+esc(l.title)+'</b></div><div class="jb-card"><span class="cs-chip">'+(l.kind==="deal"?"🔥 특가":l.kind==="auction"?"🔨 경매":"일반")+'</span> <small>'+esc(l.seller)+' · '+(l.status==="open"?"마감 "+left(l.exp):"")+'</small><div class="pp-big">'+money(l.ask)+'</div><small>'+m+' · 예상 시세 '+money(l.est[0])+' ~ '+money(l.est[1])+'</small></div>'
  +'<div class="cs-msgs">'+l.msgs.map(x=>'<div class="cs-b '+(x[0]==="m"?"me":"c")+'">'+esc(x[1])+'</div>').join("")+(l.status==="gone"?'<p class="cs-end" style="color:#d33">거래가 끝났어요 (놓쳤어요)</p>':l.status==="lost"?'<p class="cs-end" style="color:#d33">경매에서 졌어요</p>':"")+'</div>'
  +(l.status==="open"?'<div class="cs-chips">'+(l.kind==="auction"?'<button data-bid="'+r1(l.cur*1.05)+'">+5% ('+money(r1(l.cur*1.05))+')</button><button data-bid="'+r1(l.cur*1.15)+'">+15% ('+money(r1(l.cur*1.15))+')</button>':'<button data-of="'+l.ask+'">그 가격에 구매</button>'+(l.kind==="deal"?"":[.9,.8,.7].map(r=>'<button data-of="'+r1(l.ask*r)+'">'+Math.round((1-r)*100)+'% 깎기</button>').join(""))+'')+'</div><form class="cs-in" data-form><input id="usP" type="number" inputmode="numeric" placeholder="'+(l.kind==="auction"?"입찰 금액":"제안 금액")+'"><button>'+(l.kind==="auction"?"입찰":"제안")+'</button></form>'
   :(l.status==="deal"||won)?'<div class="jb-card"><b>'+(won?"낙찰!":"거래 성사")+' '+money(won?l.cur:l.price)+'</b><label>우리 쇼핑몰 판매가 (웃돈 붙이기)</label><input id="usSell" type="number" inputmode="numeric" value="'+r1((won?l.cur:l.price)*1.35)+'"><button class="jb-btn" data-buy>구매 확정 · 상품 등록</button></div>':"")+'</div>';
  const m2=$(".cs-msgs");if(m2)m2.scrollTop=m2.scrollHeight;return}
 const open=S.list.filter(x=>["open","deal","won"].includes(x.status)).sort((a,b)=>a.exp-b.exp);
 $("#jbBody").innerHTML='<div class="cs-top"><span>희귀 매물만 올라와요. 흥정하고, 안 되면 포기!</span></div>'+(open.map(x=>'<div class="cs-li" data-it="'+x.id+'"><i>'+(x.kind==="deal"?"🔥":x.kind==="auction"?"🔨":"🏷")+'</i><span><b>'+esc(x.title)+'</b><small>'+money(x.ask)+(x.kind==="auction"?" (현재가)":"")+' · '+(x.status==="open"?left(x.exp)+" 남음":x.status==="won"?"낙찰! 확정 필요":"거래 성사")+'</small></span></div>').join("")||'<p class="jb-empty">지금은 올라온 매물이 없어요</p>')
  +(S.log.length?'<section class="jb-card"><h3>매입 기록</h3>'+S.log.slice(0,6).map(x=>'<div class="jb-row"><small>'+esc(x.t)+'</small></div>').join("")+'</section>':"")}
document.addEventListener("click",async e=>{const t=e.target,l=sel&&find(sel);let b,msg="";
 if(b=t.closest("[data-it]"))sel=b.dataset.it;else if(t.closest("[data-back]"))sel=null;
 else if(l&&(b=t.closest("[data-of],[data-bid]")))msg=offer(l,Number(b.dataset.of||b.dataset.bid));
 else if(l&&t.closest("[data-buy]")){const sell=Math.round(Number($("#usSell").value));if(!(sell>0))return toast("판매가를 입력해 주세요");msg=await settle(l,l.status==="won"?l.cur:l.price,sell)}else return;
 if(msg){toast(msg);save()}draw()});
document.addEventListener("submit",e=>{e.preventDefault();const l=sel&&find(sel),p=Math.round(Number($("#usP").value));if(!l||!(p>0))return toast("금액을 입력해 주세요");toast(offer(l,p));save();draw()});
document.addEventListener("focusin",e=>{if(e.target.matches("input"))typing=true});document.addEventListener("focusout",()=>{typing=false});
tick();draw();setInterval(()=>{tick();draw()},5000);
