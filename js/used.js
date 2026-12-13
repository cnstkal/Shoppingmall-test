// 줍줍마켓: 희귀 중고 매물을 흥정/경매로 웃돈 주고 사와 우리 쇼핑몰에 웃돈 붙여 판다. 상태는 이 기기(localStorage), 구매 시 상품이 등록되고 현금이 나간다.
import {db} from "./firebase.js";
import {doc,setDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {cash} from "./ops.js";
import {ic} from "./icons.js";
import {settleAuction,pushNotif} from "./usedend.js";
import {seller as sSay} from "./talkpool.js";
import {ITEMS} from "./used-items.js?v=6";
const IMG=Object.fromEntries(ITEMS.filter(x=>x[4]).map(x=>[x[0],x[4]]));
const K="object_used_v2",MIN=6e4,H=36e5,$=s=>document.querySelector(s),pick=a=>a[Math.floor(Math.random()*a.length)],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),rn=(a,b)=>a+Math.random()*(b-a);
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),r1=n=>Math.round(n/1000)*1000;
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)},left=t=>{const d=t-Date.now();if(d<MIN)return Math.max(0,Math.ceil(d/1000))+"초";const m=Math.max(0,Math.ceil(d/MIN));return m>=60?Math.floor(m/60)+"시간 "+m%60+"분":m+"분"};
const MAXO=100;
const SELLERS=[["고집불통 김씨",2],["보통 박씨",3],["느긋한 이씨",5],["급처분 최씨",5],["까칠한 정씨",2]];
var held=null;let S;const sync=()=>{try{S={list:[],log:[],lastGen:0,seq:0,...JSON.parse(localStorage.getItem(K)||"{}")}}catch{S={list:[],log:[],lastGen:0,seq:0}}try{if(sel&&held&&held.id===sel&&!S.list.some(l=>l.id===sel))S.list.push(held)}catch{}};sync();const save=()=>{try{S.list=[...S.list.filter(l=>l.status!=="gone"&&l.status!=="lost"||l.id===sel),...S.list.filter(l=>(l.status==="gone"||l.status==="lost")&&l.id!==sel).slice(-30)].sort((a,b)=>a.born-b.born);localStorage.setItem(K,JSON.stringify(S))}catch{}};
function gen(fk){const o=new Set(S.list.filter(l=>l.status==="open").map(l=>l.title)),pool=ITEMS.filter(x=>!o.has(x[0]));if(!pool.length)return;const [title,base,cat,emo]=pick(pool),market=r1(base*rn(.9,1.35)),[seller,pat]=pick(SELLERS),r=Math.random(),now=Date.now(),kind=fk||(r<.14?"deal":r<.34?"auction":"normal");
 const l={id:"u"+now+(S.seq++),title,cat,emo,views:ri(20,300),likes:ri(2,40),market,est:[r1(market*rn(.75,.95)),r1(market*rn(1.05,1.3))],seller,pat,kind,born:now,msgs:[],status:"open",mine:false,tickAt:now};
 if(kind==="deal"){l.ask=r1(market*rn(.35,.55));l.floor=l.ask;l.exp=now+2*H}
 else if(kind==="auction"){l.cur=r1(market*rn(.4,.6));l.ask=l.cur;l.exp=now+rn(.7,2)*MIN;const n=ri(2,4); // 경매는 2분 안에 마감
 l.bids=Array.from({length:n},(_,i)=>({w:pick(NICK),a:r1(l.cur/Math.pow(1.07,n-1-i)),at:now-(n-i)*ri(1,6)*MIN}));l.start=l.bids[0].a;l.ask=l.start}
 else{l.ask=r1(market*rn(1,1.5));l.floor=r1(market*rn(.8,1.02));l.exp=now+ri(6,24)*H;l.msgs=[["s",sSay("hi",l)]]}
 S.list.push(l)}
function tick(){sync();const now=Date.now();
 for(let i=S.list.filter(l=>l.kind==="auction"&&l.status==="open").length;i<2;i++)gen("auction"); // 경매는 항상 2개 이상 열려 있음
 const n=Math.min(12,Math.floor((now-S.lastGen)/(10*MIN)));for(let i=0;i<n&&S.list.filter(l=>l.status==="open").length<MAXO;i++)gen();if(n>0||!S.lastGen)S.lastGen=now;if(S.list.filter(l=>l.status==="open").length<MAXO/2)for(let i=0;i<MAXO;i++)gen();
 for(const l of S.list){if(l.status!=="open")continue;const steps=Math.floor((now-l.tickAt)/(3*MIN));
  if(steps>0)l.tickAt+=steps*3*MIN;
  if(l.kind==="auction"){for(let i=0;i<Math.min(steps,10)&&now>=0;i++)if(Math.random()<.45&&l.cur<l.market*1.25){const nb=r1(l.cur*rn(1.04,1.1));l.bids=l.bids||[];if(l.myMax&&l.myMax>=nb){l.cur=Math.min(l.myMax,r1(nb*1.03));l.mine=true;l.bids.push({w:"나 (자동)",a:l.cur,at:now,me:1})}else{l.cur=nb;l.mine=false;l.bids.push({w:pick(NICK),a:nb,at:now})}l.bids=l.bids.slice(-30)}}
  else for(let i=0;i<Math.min(steps,40);i++)if(Math.random()<(l.kind==="deal"?.04:.008)&&!l.deal){l.status="gone";l.msgs.push(["s",sSay("sold",l)]);break}
  if(l.status==="open"&&now>=l.exp){if(l.kind==="auction"){const n=settleAuction(l,now);n&&pushNotif(n)}else l.status="gone"}}
 save()}
const find=id=>S.list.find(l=>l.id===id);
const st=l=>l.start||(l.bids&&l.bids[0]&&l.bids[0].a)||l.cur;
function offer(l,p){if(l.kind==="auction"){if(l.status!=="open")return"이미 끝난 경매예요";const s0=st(l);if(p<s0)return"입찰가는 시작가 "+money(s0)+" 이상이에요";if(l.myMax&&p<=l.myMax)return"지금 저장된 "+money(l.myMax)+"보다 높게 써 주세요";l.myMax=p;const min=r1(l.cur*1.05);if(!l.mine&&p>=min){l.cur=min;l.mine=true;(l.bids=l.bids||[]).push({w:"나",a:min,at:Date.now(),me:1})}else if(!l.mine)(l.bids=l.bids||[]).push({w:"나",a:p,at:Date.now(),me:1,low:1});return money(p)+" 저장했어요. 다른 사람 입찰가는 마감 때 한꺼번에 공개돼요"}
 l.msgs.push(["m",money(p)+"에 살게요"]);
 l.rounds=(l.rounds||0)+1;if(l.need==null)l.need=ri(2,4); // 판매자는 최소 2~4번은 흥정을 주고받는다
 if(p>=l.ask){l.status="deal";l.price=p;l.msgs.push(["s",sSay("ok",l)]);if(Math.random()<.12)l.msgs.push(["s",sSay("perk",l)]);return"거래 성사!"}
 if(l.kind==="deal"){l.msgs.push(["s",sSay("sp",l)]);return"특가 매물은 흥정이 안 돼요"}
 if(p>=l.floor&&l.rounds<l.need){let c=r1(p+(l.ask-p)*.6);if(c<=p)c=p+1000;l.ask=Math.min(l.ask,c);l.msgs.push(["s",sSay("ctr",l,{p:money(l.ask)})]);return"역제안: "+money(l.ask)+" (아직 더 흥정할 수 있어요)"}
 if(p>=l.floor&&Math.random()<.8){l.status="deal";l.price=p;l.msgs.push(["s",sSay("ok2",l)]);if(Math.random()<.12)l.msgs.push(["s",sSay("perk",l)]);return"흥정 성공!"}
 l.pat-=p<l.ask*.5?2:1;if(l.pat<=0){l.status="gone";l.msgs.push(["s",sSay("end",l)]);return"판매자가 거래를 거절했어요 (포기)"}
 const rr=Math.random();if(rr<.05){l.msgs.push(["s","…"]);return"판매자가 읽고 답이 없어요 (다시 제안해 보세요)"}
 if(rr<.11){l.ask=r1(Math.max(l.floor,l.ask*.9));l.msgs.push(["s",sSay("surge",l,{p:money(l.ask)})]);return"판매자가 먼저 가격을 내렸어요: "+money(l.ask)}
 const k=pick([.5,.3,.7]),c=r1(Math.max(l.floor*1.04,p+(l.ask-p)*k));l.ask=Math.min(l.ask,c);l.msgs.push(["s",sSay("ctr",l,{p:money(l.ask)})]);return"역제안: "+money(l.ask)}
async function settle(l,price,sell){try{cash("purchase",-price,"중고거래 매입 · "+l.title+" ("+l.seller+")");const id=Date.now(),p={id,name:l.title+" (희귀매물)",category:"희귀매물",genre:"",price:sell,salePrice:0,cost:price,stock:1,sold:0,desc:"중고 시장에서 어렵게 구한 희귀 매물입니다. 단 1개!",image:IMG[l.title]||"",images:[],tone:"#f4efff",options:[],type:"normal",tag:"RARE",wishCount:0,createdAt:id,updatedAt:id};
  await setDoc(doc(db,"shoppingmall_products",String(id)),p);l.status="bought";l.paid=price;l.sell=sell;S.log.unshift({at:id,t:l.title+" 매입 "+money(price)+" → 판매가 "+money(sell)});S.log=S.log.slice(0,20);save();return l.title+" 구매 완료! 상품 등록됨 (판매가 "+money(sell)+")"}catch(e){return"실패: "+(e.code||e.message)}}
const NICK=["수집가K","피규어러버","덕후7호","굿즈헌터","레어템사냥꾼","별빛수집","미니어처왕","서랍속보물","한정판러","오타쿠민","굿즈창고","덕질중"];
let view="home",sel=null,cat="전체",q="",typing=false;const liked={};
const TONE={"애니굿즈":["linear-gradient(135deg,#ffe3d6,#ffc2a8)","#d8643a"],"인형":["linear-gradient(135deg,#fff0c9,#ffd98a)","#b9841a"],"피규어":["linear-gradient(135deg,#d9ecff,#a9d0ff)","#2f6fc0"],"종이·카드":["linear-gradient(135deg,#e6e2ff,#c6bdff)","#6a55c8"],"기타":["linear-gradient(135deg,#e7eaee,#c9cfd8)","#68707c"]},CATS=[["전체","grid"],["애니굿즈","star"],["인형","doll"],["피규어","robot"],["종이·카드","cards"],["기타","more"]],CATIC={"애니굿즈":"star","인형":"doll","피규어":"robot","종이·카드":"cards","기타":"gacha"};
const hash=t=>[...t].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),ago=t=>{const m=Math.floor((Date.now()-t)/MIN);return m<1?"방금 전":m<60?m+"분 전":Math.floor(m/60)+"시간 전"};
const tile=(l,big)=>{const t=TONE[l.cat]||TONE["기타"],n=/^[a-z]+$/.test(l.emo||"")?l.emo:(CATIC[l.cat]||"gacha");return'<div class="uj-t'+(big?" big":"")+'" style="background:'+t[0]+';color:'+t[1]+'"><span>'+ic(n,big?96:48)+'</span><img src="'+esc(IMG[l.title]||"assets/used/"+n+".jpg")+'" alt="" loading="lazy" onerror="this.remove()"></div>'};
const stat=l=>l.status==="open"?(l.kind==="auction"?["경매중","a"]:l.kind==="deal"?["특가","c"]:Date.now()-l.born<36e5?["NEW","c"]:["판매중","g"]):["deal","won","bought"].includes(l.status)?["거래중","o"]:["마감","x"];
const badge=l=>{const [t,c]=stat(l);return'<i class="uj-b '+c+'">'+t+'</i>'};
const active=()=>S.list.filter(x=>["open","deal","won"].includes(x.status)).sort((a,b)=>b.born-a.born);
let shown=[],shownAt=0,shownKey="";
const gridHtml=()=>{const f=x=>(cat==="전체"||x.cat===cat)&&(!q||x.title.includes(q)),key=cat+"|"+q;
 if(key!==shownKey||!shown.length||performance.now()-shownAt>=15e5){shownKey=key;shownAt=performance.now();shown=active().filter(f).filter(x=>x.status==="open").sort(()=>Math.random()-.5).slice(0,20).map(x=>x.id)}
 const l=shown.map(find).filter(x=>x&&f(x)&&["open","deal","won"].includes(x.status));return l.map(x=>'<div class="uj-c" data-it="'+x.id+'">'+tile(x)+badge(x)+'<b>'+esc(x.title)+'</b><strong>'+money(x.ask)+(x.kind==="auction"?" <small>시작가</small>":"")+'</strong><small>'+ago(x.born)+(x.status==="open"?" · "+left(x.exp)+" 남음":"")+'</small></div>').join("")||'<p class="uj-e">아직 올라온 매물이 없어요</p>'||'<p class="uj-e">조건에 맞는 매물이 없어요</p>'};
function home(){return'<div class="uj-h"><span class="uj-logo">'+ic("basket",24)+' 줍줍마켓</span></div><div class="uj-s"><input id="ujQ" placeholder="어떤 상품을 찾으세요?" value="'+esc(q)+'" autocomplete="off"></div><div class="uj-cats">'+CATS.map(([c,e])=>'<button data-cat="'+c+'" class="'+(cat===c?"on":"")+'"><i>'+ic(e,22)+'</i>'+c+'</button>').join("")+'</div>'
 +'<div class="uj-ban"><div><b>취향 가득한 중고거래</b><small>마음에 드는 희귀템을 발견해 보세요!</small></div><span>'+ic("bag",46)+'</span></div><h3 class="uj-t3">지금 인기 있는 상품</h3><div class="uj-g" id="ujGrid">'+gridHtml()+'</div>'}
function detail(l){const h=hash(l.seller),others=active().filter(x=>x.id!==l.id).slice(0,4),open=l.status==="open";
 return'<div class="uj-hero">'+tile(l,1)+'<button class="uj-rb" data-back>'+ic("back",24)+'</button><button class="uj-rb r" data-like="'+l.id+'">'+ic("heart",22,liked[l.id])+'</button></div><div class="uj-bd"><i class="uj-chip">'+esc(l.cat)+'</i><h2>'+esc(l.title)+'</h2><div class="uj-pr">'+money(l.ask)+(l.kind==="auction"?" <small>시작가</small>":"")+'</div><small class="uj-m">'+(open?"마감 "+left(l.exp)+" 남음 · ":"")+'관심 '+(l.likes+(liked[l.id]?1:0))+' · 조회 '+l.views+'</small><hr>'
 +'<div class="uj-tags"><i class="g">'+(l.kind==="deal"?ic("fire",14)+" 특가":l.kind==="auction"?ic("gavel",14)+" 경매":"흥정 가능")+'</i><i>직거래 가능</i><i>택배 가능</i></div><h4>상품 설명</h4><p class="uj-p">희귀 매물이에요. 예상 시세는 '+money(l.est[0])+' ~ '+money(l.est[1])+' 정도로 보여요. '+(l.kind==="auction"?"경매 마감 전까지 더 높은 입찰이 들어올 수 있어요.":l.kind==="deal"?"특가라 흥정은 어렵고, 금방 팔릴 수 있어요.":"가격 흥정은 채팅으로 해 주세요.")+'</p><hr>'
 +'<div class="uj-sl"><span class="uj-av">'+ic("user",26)+'</span><span><b>'+esc(l.seller)+'</b><small>서울 마포구</small><small>'+ic("star",12,1)+' '+(4.5+h%5/10).toFixed(1)+' · 거래 '+(10+h%90)+'회</small></span></div>'
 +(others.length?'<h4>판매자의 다른 상품</h4><div class="uj-hs">'+others.map(x=>'<div class="uj-c sm" data-it="'+x.id+'">'+tile(x)+'<b>'+esc(x.title)+'</b><strong>'+money(x.ask)+'</strong></div>').join("")+'</div>':"")+'</div>'
 +'<div class="uj-bar"><button class="uj-lk" data-like="'+l.id+'">'+ic("heart",22,liked[l.id])+'<small>관심 '+(l.likes+(liked[l.id]?1:0))+'</small></button><button class="uj-o" data-'+(l.kind==="auction"?"bidview":"chat")+'="'+l.id+'">'+(l.kind==="auction"?"입찰하기":"채팅하기")+'</button>'+(open&&l.kind!=="auction"?'<button class="uj-k" data-now="'+l.id+'">구매하기</button>':l.status==="deal"||l.status==="won"?'<button class="uj-k" data-chat="'+l.id+'">구매 확정</button>':"")+'</div>'}
function chat(l){const open=l.status==="open",won=l.status==="won",win=l.status==="deal"||won;
 return'<div class="uj-ch"><div class="uj-ct"><button data-back>'+ic("back",24)+'</button><span class="uj-av">'+ic("user",26)+'</span><span><b>'+esc(l.seller)+'</b><small>최근 접속</small></span></div><div class="uj-pb" data-detail="'+l.id+'">'+tile(l)+'<span>'+badge(l)+'<b>'+esc(l.title)+'</b><strong>'+money(l.status==='deal'?l.price:l.status==='won'?l.cur:l.ask)+'</strong></span><em>상품 보기</em></div>'
 +'<div class="cs-msgs uj-ms">'+(l.msgs.length?"":'<p class="uj-e">가격을 제안하며 대화를 시작해 보세요</p>')+l.msgs.map(x=>x[0]==="m"?'<div class="uj-bm me">'+esc(x[1])+'</div>':'<div class="uj-bs"><span class="uj-av s">'+ic("user",20)+'</span><span><small>'+esc(l.seller)+'</small><div class="uj-bm">'+esc(x[1])+'</div></span></div>').join("")+(win?'<p class="uj-ok">'+ic("check",14)+' '+(won?"낙찰":"구매 의사 전달 완료")+'</p>':l.status==="gone"?'<p class="uj-ok" style="color:#d33">거래가 끝났어요 (놓쳤어요)</p>':l.status==="lost"?'<p class="uj-ok" style="color:#d33">경매에서 졌어요</p>':"")+'</div>'
 +(win?'<div class="uj-cf"><b>'+money(won?l.cur:l.price)+'에 거래</b><label>우리 쇼핑몰 판매가 (웃돈 붙이기)</label><input id="usSell" type="number" inputmode="numeric" value="'+r1((won?l.cur:l.price)*1.35)+'"><button class="uj-k" data-buy="'+l.id+'">구매 확정 · 상품 등록</button>'+(l.status==="deal"&&l.kind!=="deal"&&l.kind!=="auction"?'<button class="uj-k" style="background:#eee;color:#444;margin-top:8px" data-rehag="'+l.id+'">더 깎아보기</button>':"")+'</div>'
  :open?'<div class="uj-qc">'+(l.kind==="auction"?'<button data-bid="'+r1(st(l)*1.05)+'">+5% ('+money(r1(st(l)*1.05))+')</button><button data-bid="'+r1(st(l)*1.15)+'">+15% ('+money(r1(st(l)*1.15))+')</button>':'<button data-of="'+l.ask+'">그 가격에 구매</button>'+(l.kind==="deal"?"":[.9,.8,.7].map(r=>'<button data-of="'+r1(l.ask*r)+'">'+Math.round((1-r)*100)+'% 깎기</button>').join("")))+'</div><form class="uj-in" data-form><input id="usP" type="number" inputmode="numeric" placeholder="'+(l.kind==="auction"?"입찰 금액을 입력하세요":"제안 금액을 입력하세요")+'"><button>'+ic("send",18)+'</button></form>':"")+'</div>'}
const bd={};
function bidView(l){const open=l.status==="open",hist=(l.bids||[]).slice().reverse(),min=r1(st(l)),v=bd[l.id]??Math.max(min,l.myMax||0),n=(l.bids||[]).length;
 return'<div class="uj-bp"><div class="uj-bt"><button data-back>'+ic("back",24)+'</button><b>경매</b></div><div class="uj-bs2">'
  +'<div class="uj-bi">'+tile(l)+'<span><b>'+esc(l.title)+'</b><small>예상 시세 '+money(l.est[0])+' ~ '+money(l.est[1])+'</small></span></div>'
  +'<div class="uj-bn"><small>'+(open?"시작가 (다른 입찰가는 비공개)":"낙찰가")+'</small><strong>'+money(open?st(l):l.cur)+'</strong><span>'+(open?"마감 "+left(l.exp)+" 남음":l.status==="won"?"낙찰됐어요":"마감됐어요")+' · 입찰 '+n+'건</span></div>'
  +(!open?'<p class="uj-my '+(l.mine?"up":"dn")+'"><b>'+(l.mine?"낙찰 성공!":"낙찰 실패")+'</b><br>'+(l.mine?"내가 "+money(l.cur)+"에 낙찰받았어요":(((l.bids||[]).slice(-1)[0]||{}).w||"다른 입찰자")+" 님이 "+money(l.cur)+"에 낙찰받았어요")+'</p>':"")
  +(l.myMax?'<p class="uj-my '+(l.mine?"up":"dn")+'">내가 저장한 최고 입찰가 <b>'+money(l.myMax)+'</b><br>'+(open?"결과는 마감 때 공개돼요":l.mine?"내가 1등이었어요":"다른 입찰자에게 밀렸어요")+'</p>':"")
  +(open?'<div class="uj-bx"><h4>내 입찰가</h4><div class="uj-stp"><button data-step="-1" aria-label="내리기">−</button><input id="usB" type="number" inputmode="numeric" value="'+v+'"><button data-step="1" aria-label="올리기">+</button></div><div class="uj-chp"><button data-fill="'+min+'">최소</button><button data-fill="'+r1(min*1.15)+'">+15%</button><button data-fill="'+r1(min*1.3)+'">+30%</button></div><small>다른 사람 입찰가는 안 보여요. 마감 때 제일 높게 쓴 사람이 낙찰이에요.</small></div>':"")
  +'<h4 class="uj-h4">'+(open?"내 입찰 내역":"전체 입찰 내역 (공개)")+'</h4><div>'+((open?hist.filter(b=>b.me):hist).map(b=>'<div class="uj-bh'+(b.me?" me":"")+'"><span class="uj-av s">'+esc(b.w[0])+'</span><b>'+esc(b.w)+'</b><em>'+ago(b.at)+'</em><strong>'+money(b.a)+'</strong></div>').join("")||'<p class="uj-e">아직 입찰이 없어요</p>')+'</div></div>'
  +(open?'<div class="uj-cta"><button data-place>입찰가 저장하기</button></div>':l.status==="won"?'<div class="uj-cta"><button data-chat="'+l.id+'">구매 확정하러 가기</button></div>':"")+'</div>'}
function chats(){const l=S.list.filter(x=>x.msgs.length).sort((a,b)=>b.tickAt-a.tickAt);return'<div class="uj-h"><span class="uj-logo">채팅</span></div>'+(l.map(x=>'<div class="uj-li" data-chat="'+x.id+'"><span class="uj-av">'+ic("user",26)+'</span><span><b>'+esc(x.seller)+'</b><small>'+esc(x.msgs[x.msgs.length-1][1].slice(0,30))+'</small></span>'+tile(x)+'</div>').join("")||'<p class="uj-e">아직 나눈 대화가 없어요</p>')}
function my(){return'<div class="uj-h"><span class="uj-logo">마이</span></div><div class="uj-bd"><h4>매입 기록</h4>'+(S.log.map(x=>'<div class="uj-li"><span><b>'+esc(x.t)+'</b></span></div>').join("")||'<p class="uj-e">아직 산 물건이 없어요</p>')+'</div>'}
function draw(){if(typing)return;try{drawIt()}catch(e){toast("줍줍마켓 오류 U2: "+(e.message||e))}}
function drawIt(){const l=sel&&find(sel);if(l)held=l;if((view==="detail"||view==="chat"||view==="bid")&&!l){toast("매물이 사라졌어요 (U1)");sel=null}let body;
 if(view==="bid"&&l)body=bidView(l);else if(view==="detail"&&l)body=detail(l);else if(view==="chat"&&l)body=chat(l);else if(view==="chats")body=chats();else if(view==="my")body=my();else{view="home";body=home()}
 const nav=view==="detail"||view==="chat"||view==="bid"?"":'<nav class="uj-nav">'+[["home","home","홈"],["chats","chat","채팅"],["my","user","마이"]].map(([k,i,n])=>'<button data-nav="'+k+'" class="'+(view===k?"on":"")+'"><i>'+ic(i,22)+'</i>'+n+'</button>').join("")+'</nav>';
 const sy=scrollY;$("#jbBody").innerHTML='<div class="uj'+(view==="detail"||view==="chat"||view==="bid"?" full":"")+'">'+body+'</div>'+nav;scrollTo(0,sy);const m=$(".uj-ms");if(m)m.scrollTop=m.scrollHeight}
document.addEventListener("click",e=>onClick(e).catch(x=>{toast("줍줍마켓 오류 U3: "+(x.message||x));draw()}));
async function onClick(e){const t=e.target,l=sel&&find(sel);let b,msg="";
 if(b=t.closest("[data-it]")){sel=b.dataset.it;view="detail";const x=find(sel);if(x){x.views++;x.seen=1}}else if(b=t.closest("[data-chat]")){sel=b.dataset.chat;view="chat"}else if(b=t.closest("[data-detail]")){view="detail"}
 else if(b=t.closest("[data-bidview]")){sel=b.dataset.bidview;view="bid";const x=find(sel);if(x)x.seen=1}else if(b=t.closest("[data-fill]")){bd[sel]=Number(b.dataset.fill);const i=$("#usB");if(i)i.value=bd[sel];return}else if(b=t.closest("[data-step]")){const i=$("#usB"),u=Math.max(500,Math.round((l?st(l):10000)*.02/500)*500);bd[sel]=Math.max(0,Math.round((Number(i.value)||0)+Number(b.dataset.step)*u));i.value=bd[sel];return}else if(l&&t.closest("[data-place]")){const val=Math.round(Number($("#usB").value));msg=offer(l,val);if(!msg.startsWith("입찰가는")&&!msg.startsWith("지금"))delete bd[sel]}else if(t.closest("[data-back]")){view=view==="chat"||view==="bid"?"detail":"home"}else if(b=t.closest("[data-nav]")){view=b.dataset.nav}else if(b=t.closest("[data-cat]")){cat=b.dataset.cat}
 else if(b=t.closest("[data-like]")){liked[b.dataset.like]=!liked[b.dataset.like]}
 else if(l&&(b=t.closest("[data-rehag]"))){l.status="open";l.ask=Math.max(l.floor,l.price);l.rounds=0;l.need=ri(1,2);l.pat=Math.min(l.pat,2);l.msgs.push(["m","혹시 조금만 더 깎아주실 수 있나요?"],["s","음… 더 깎는 건 좀 어려운데, 얼마 생각하세요?"]);msg="다시 흥정 시작! 너무 낮게 부르면 거절당할 수 있어요";view="chat"}else if(l&&(b=t.closest("[data-now]"))){msg=offer(l,l.ask);view="chat"}
 else if(l&&(b=t.closest("[data-of],[data-bid]")))msg=offer(l,Number(b.dataset.of||b.dataset.bid));
 else if(l&&(b=t.closest("[data-buy]"))){const sell=Math.round(Number($("#usSell").value));if(!(sell>0))return toast("판매가를 입력해 주세요");msg=await settle(l,l.status==="won"?l.cur:l.price,sell);if(l.status==="bought"){view="home";sel=null}}else return;
 if(msg){toast(msg);save()}draw()}
document.addEventListener("input",e=>{if(e.target.id==="usB"&&sel)bd[sel]=Number(e.target.value);if(e.target.id==="ujQ"){q=e.target.value.trim();$("#ujGrid").innerHTML=gridHtml()}});
document.addEventListener("submit",e=>{e.preventDefault();const l=sel&&find(sel),p=Math.round(Number(($("#usP")||$("#usB")||{}).value));if(!l||!(p>0))return toast("금액을 입력해 주세요");toast(offer(l,p));save();typing=false;draw()});
document.addEventListener("focusin",e=>{if(e.target.matches("input"))typing=true});document.addEventListener("focusout",()=>{typing=false;});
{const m=/^#au:(.+)$/.exec(location.hash);if(m&&find(m[1])){sel=m[1];view="bid"}}tick();draw();setInterval(()=>{tick();if(view!=="home"||performance.now()-shownAt>=15e5)draw()},5000);
