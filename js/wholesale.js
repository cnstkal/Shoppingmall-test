// 도매몰: 내가 직접 도매 상품을 골라 담고 주문한다. 주문하면 원가만큼 현금이 나가고 쇼핑몰 상품 재고가 바로 늘어난다. 장바구니는 이 기기(localStorage).
import {db} from "./firebase.js";
import {doc,setDoc,increment} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {cash} from "./ops.js";
import {ic} from "./icons.js";
import {ask} from "./dlg.js";
import {catalog} from "./pool.js";
const K="object_wholesale_cart_v1",$=s=>document.querySelector(s);
const money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#wsToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2400)};
const cart=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")}catch{return{}}};
const saveCart=c=>{for(const k of Object.keys(c))if(!c[k])delete c[k];localStorage.setItem(K,JSON.stringify(c))};
// 쇼핑몰 상품 번호: 카탈로그 번호(c46 → 90046). 같은 상품은 항상 같은 문서에 쌓인다.
const pid=x=>90000+Number(String(x.id).slice(1));
const price=x=>Math.round(x.cost*1.8/100)*100; // 손님 판매가 = 원가×1.8 (도매 제안 승인과 같은 규칙)
let ITEMS=[],cat="전체",q="",view="shop",openId=null,pad=null; // pad: 수량 숫자패드 {id,v}
const find=id=>ITEMS.find(x=>x.id===id);

function line(c){const n=Object.values(c).reduce((a,b)=>a+b,0),sum=ITEMS.filter(x=>c[x.id]).reduce((a,x)=>a+x.cost*c[x.id],0);return{n,sum}}

// 상품 카드(2열). 탭하면 상세로 들어간다.
function cardHtml(x,c){const q0=c[x.id]||0;
 return'<div class="ws-c"><div class="ws-t" data-open="'+x.id+'">'+(x.image?'<img src="'+esc(x.image)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'</div>'
 +'<div class="ws-i" data-open="'+x.id+'"><b>'+esc(x.name)+'</b><div class="ws-tags"><i>'+esc(x.category)+'</i>'+(x.maker?'<i>'+esc(x.maker)+'</i>':"")+'</div></div>'
 +'<div class="ws-pr"><strong>'+money(x.cost)+'</strong><button type="button" class="ws-add'+(q0?" on":"")+'" data-pad="'+x.id+'">'+(q0?q0+"개":"담기")+'</button></div></div>'}

function gridHtml(c){const s=q.trim(),f=ITEMS.filter(x=>(cat==="전체"||x.category===cat)&&(!s||x.name.includes(s)||(x.jp||"").includes(s)));
 return f.map(x=>cardHtml(x,c)).join("")||'<p class="ws-e">'+(ITEMS.length?"조건에 맞는 상품이 없어요":"상품 목록을 불러오지 못했어요")+'</p>'}

function shopHtml(c){const {n}=line(c),cats=["전체",...new Set(ITEMS.map(x=>x.category))];
 return'<div class="ws-top"><span class="ws-logo">도매몰</span><button type="button" class="ws-cart" data-go="cart">'+ic("bag",20)+(n?'<b>'+n+'</b>':"")+'</button></div>'
 +'<div class="ws-s">'+ic("search",16)+'<input id="wsQ" placeholder="상품명으로 찾아보세요" value="'+esc(q)+'" autocomplete="off"></div>'
 +'<div class="ws-cats">'+cats.map(k=>'<button type="button" data-cat="'+esc(k)+'" class="'+(k===cat?"on":"")+'">'+esc(k)+'</button>').join("")+'</div>'
 +'<div class="ws-g" id="wsGrid">'+gridHtml(c)+'</div>'}

function detailHtml(x,c){const q0=c[x.id]||0;
 return'<div class="ws-back"><button type="button" data-go="shop">'+ic("back",20)+'</button></div>'
 +'<div class="ws-big">'+(x.image?'<img src="'+esc(x.image)+'" alt="" onerror="this.remove()">':"")+'</div>'
 +'<div class="ws-d"><strong class="ws-dp">'+money(x.cost)+'</strong><h2>'+esc(x.name)+'</h2>'
 +(x.jp?'<p class="ws-jp">'+esc(x.jp)+'</p>':"")
 +'<div class="ws-tags"><i>'+esc(x.category)+'</i>'+(x.maker?'<i>'+esc(x.maker)+'</i>':"")+'</div>'
 +'<p class="ws-note">담은 수량만큼 주문할 수 있어요. 판매가는 원가의 1.8배로 자동 설정돼요.</p></div>'
 +'<div class="ws-sum"><div><small>담은 수량</small><b>'+q0+'개</b></div>'
 +'<button type="button" class="ws-add2" data-pad="'+x.id+'">담기</button>'
 +(q0?'<button type="button" class="ws-add3" data-go="cart">장바구니 보기</button>':"")+'</div>'}

function cartHtml(c){const {n,sum}=line(c),lines=ITEMS.filter(x=>c[x.id]);
 return'<div class="ws-back"><button type="button" data-go="shop">'+ic("back",20)+'</button><span>담은 상품</span></div>'
 +(lines.map(x=>'<div class="ws-line"><div class="ws-t">'+(x.image?'<img src="'+esc(x.image)+'" alt="" onerror="this.remove()">':"")+'</div><span><b>'+esc(x.name)+'</b><small>'+money(x.cost)+' × '+c[x.id]+' = '+money(x.cost*c[x.id])+'</small><div class="ws-q"><button type="button" data-dec="'+x.id+'">−</button><em>'+c[x.id]+'</em><button type="button" data-inc="'+x.id+'">+</button><button type="button" class="ws-del" data-del="'+x.id+'">삭제</button></div></span></div>').join("")||'<p class="ws-e">담은 상품이 없어요. 도매몰에서 골라 담아 보세요</p>')
 +'<div class="ws-sum"><div><small>'+n+'개 · 원가 합계</small><b>'+money(sum)+'</b></div><button type="button" class="ws-add2" data-order="1"'+(n?"":" disabled")+'>주문하기</button></div>'}

// 담기 숫자패드: 수량을 직접 찍고 담기를 눌러야 담겨요
function padHtml(c){const it=find(pad.id),n=Number(pad.v)||0,k=["1","2","3","4","5","6","7","8","9"];
 return'<div class="ws-ov" data-k="x"></div><div class="ws-pd"><div class="ws-pdh"><div><b>'+esc(it.name)+'</b><small>'+money(it.cost)+' · 지금 담김 '+(c[it.id]||0)+'개</small></div><button type="button" class="ws-pdx" data-k="x">닫기</button></div>'
 +'<output class="ws-disp">'+(n||"0")+'<span>개</span></output><div class="ws-kp">'+k.map(d=>'<button type="button" data-k="'+d+'">'+d+'</button>').join("")+'<button type="button" data-k="del">지우기</button><button type="button" data-k="0">0</button><button type="button" class="ws-kok" data-k="ok"'+(n?"":" disabled")+'>'+(n?"담기 "+n+"개":"수량 입력")+'</button></div><small class="ws-pdt">합계 '+money(it.cost*n)+'</small></div>'}

function draw(){const c=cart();$("#wsBody").innerHTML=(view==="cart"?cartHtml(c):view==="detail"&&find(openId)?detailHtml(find(openId),c):shopHtml(c))+(pad&&find(pad.id)?padHtml(c):"")}

function setQty(id,n){const c=cart();c[id]=Math.max(0,Math.min(999,n));saveCart(c)}
function padKey(k){if(!pad)return;
 if(k==="x")pad=null;
 else if(k==="del")pad.v=pad.v.slice(0,-1);
 else if(k==="ok"){setQty(pad.id,Number(pad.v)||0);toast("담았어요");pad=null}
 else{const v=(pad.v==="0"?"":pad.v)+k;if(v.length<=3)pad.v=v.replace(/^0+(?=\d)/,"")}
 draw()}

async function order(){const c=cart(),lines=ITEMS.filter(x=>c[x.id]);if(!lines.length)return;
 const {n,sum}=line(c);
 if(!await ask(lines.length+"종 "+n+"개를 "+money(sum)+"에 주문할까요?\n주문하면 바로 쇼핑몰에 입고돼요","주문"))return;
 try{
  for(const x of lines){const id=pid(x);await setDoc(doc(db,"shoppingmall_products",String(id)),{id,name:x.name,category:x.category,genre:x.genre||"",price:price(x),cost:x.cost,stock:increment(c[x.id]),sold:increment(0),wishCount:increment(0),image:x.image||"",updatedAt:Date.now()},{merge:true})}
  cash("purchase",-sum,"도매몰 주문 · "+lines.length+"종 "+n+"개");
  for(const k of Object.keys(localStorage))if(/^(live_|cat_products_cache)/.test(k))localStorage.removeItem(k);
  saveCart({});view="shop";draw();toast("주문 완료! 쇼핑몰에 입고됐어요");
 }catch(e){toast("주문 실패 ("+(e.code||"E")+"): "+e.message)}
}

document.addEventListener("click",e=>{const t=e.target.closest("[data-go],[data-cat],[data-pad],[data-inc],[data-dec],[data-del],[data-order],[data-open],[data-k]");if(!t)return;const d=t.dataset;
 if(d.k!==undefined)padKey(d.k);
 else if(d.pad){pad={id:d.pad,v:""};draw()}
 else if(d.go){view=d.go;draw()}
 else if(d.open){openId=d.open;view="detail";draw();scrollTo(0,0)}
 else if(d.cat!==undefined){cat=d.cat;draw()}
 else if(d.inc){const c=cart();setQty(d.inc,(c[d.inc]||0)+1);draw()}
 else if(d.dec){const c=cart();setQty(d.dec,(c[d.dec]||0)-1);draw()}
 else if(d.del){setQty(d.del,0);draw()}
 else if(d.order)order()});
// 검색은 목록만 다시 그린다(입력칸이 포커스를 잃지 않게)
document.addEventListener("input",e=>{if(e.target.id!=="wsQ")return;q=e.target.value;const g=$("#wsGrid");if(g)g.innerHTML=gridHtml(cart())});

catalog().then(a=>{ITEMS=a.map(x=>({...x}));draw()});
draw();
