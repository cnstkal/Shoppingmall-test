// 폰 셸: 홈 화면 + 앱(iframe) 전환. 앱은 서로 postMessage로 대화한다.
const $=s=>document.querySelector(s),home=$("#phHome"),frame=$("#phApp");
const APPS={shop:"index.html",messenger:"messenger.html",admin:"admin.html",jobs:"jobs.html",tax:"tax.html",wh:"wh.html",bank:"bank.html",stats:"stats.html",cs:"cs.html",used:"used.html",x:"x.html"};
const syncJobs=()=>{localStorage.setItem("object_app_jobs","1");for(const a of ["jobs","tax"]){const b=document.querySelector(".icons [data-app="+a+"]");if(b)b.hidden=localStorage.getItem("object_app_"+a)!=="1"}};syncJobs();addEventListener("storage",syncJobs);
const pad=n=>String(n).padStart(2,"0");
function tick(){try{const t=JSON.parse(localStorage.getItem("object_shoptier_v1")||"{}");$("#phTier").textContent=(t.name||"동네 가게")+" · "+(t.line||"오늘도 문 열었어요")}catch{}const d=new Date();$("#phClock").textContent=pad(d.getHours())+":"+pad(d.getMinutes());$("#phDate").textContent="D+"+(Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5)+1)+" · "+d.toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"})}
tick();setInterval(tick,20000);
function openApp(name,extra={}){let url=APPS[name];if(!url)return;
 if(name==="messenger"&&(extra.room||extra.supplier))url+="?"+(extra.supplier?"supplier="+encodeURIComponent(extra.supplier)+"&":"")+"room="+encodeURIComponent(extra.room||"");
 if((name==="admin"||name==="used")&&extra.hash)url+="#"+extra.hash;
 sessionStorage.setItem("ph_app",JSON.stringify({name,extra}));
 clearTimeout(outT);outT=0;frame.classList.remove("out");frame.src=url;frame.hidden=false;home.hidden=true;frame.classList.remove("pop");void frame.offsetWidth;frame.classList.add("pop");document.body.dataset.app=name}
let outT;function goHome(){if(frame.hidden||outT)return;frame.classList.add("out");outT=setTimeout(()=>{outT=0;frame.classList.remove("out");goHome2()},190)}
function goHome2(){document.querySelector(".status").style.background="";frame.hidden=true;frame.removeAttribute("src");home.hidden=false;home.classList.remove("back");void home.offsetWidth;home.classList.add("back");delete document.body.dataset.app;sessionStorage.removeItem("ph_app")}
$(".icons").onclick=e=>{const b=e.target.closest("[data-app]");if(b)openApp(b.dataset.app)};
$("#phHomeBtn").onclick=goHome;
addEventListener("message",e=>{if(e.origin!==location.origin)return;const m=e.data||{};if(m.openApp)openApp(m.openApp,m);if(m.goHome)goHome()});
// 새로고침해도 보던 앱 유지
try{const s=JSON.parse(sessionStorage.getItem("ph_app"));if(s)openApp(s.name,s.extra)}catch{}

// 앱 안의 스크롤바는 숨김 (iOS처럼)
frame.addEventListener("load",()=>{if(!document.body.dataset.app)return;try{const d=frame.contentDocument;d.documentElement.classList.add("in-phone");const c=getComputedStyle(d.body).backgroundColor;document.querySelector(".status").style.background=c==="rgba(0, 0, 0, 0)"?"#fff":c}catch{}});

// 재고가 0개가 되면 위챗 알림 배너 (누르면 그 판매자 채팅방으로)
// 잠금화면: 왼쪽 위를 누르면 못 보고 지나간 알림이 모여 있어요
var LK="object_notif_log",lk=$("#phLock"),lkRd=()=>{try{return JSON.parse(localStorage.getItem(LK)||"[]")}catch{return[]}},lkWr=a=>localStorage.setItem(LK,JSON.stringify(a.slice(-40)));
function logN(n){n._at=Date.now()+Math.random();lkWr([...lkRd(),{at:n._at,t:n.title||n.supplier||"알림",x:n.text||"["+n.name+"] 재고가 0개가 됐어요",icon:n.icon||"assets/icon-wechat.webp",app:n.app||"",hash:n.hash||"",sup:n.supplier||"",room:n.room||"",time:Date.now()}])}
function markRead(at){if(!at)return;lkWr(lkRd().map(n=>String(n.at)===String(at)?{...n,read:1}:n))}
function drawLock(){const d=new Date(),L=lkRd().filter(n=>!n.read).reverse();lk.querySelector("[data-lt]").textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");lk.querySelector("[data-ld]").textContent="D+"+(Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5)+1)+" · "+d.toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"});
 lk.querySelector("[data-ll]").innerHTML=L.length?L.map(n=>'<button type="button" class="lk-n" data-at="'+n.at+'"><img src="'+n.icon+'" alt=""><div><b>'+esc2(n.t)+'</b><span>'+esc2(n.x)+'</span></div><small>'+new Date(n.time).toLocaleTimeString("ko-KR",{hour:"numeric",minute:"2-digit"})+'</small></button>').join(""):'<p class="lk-e">놓친 알림이 없어요</p>'}
var esc2=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
$("#phLockHot").onclick=()=>{drawLock();lk.hidden=false;void lk.offsetWidth;lk.classList.add("on")};
const closeLock=()=>{lk.classList.remove("on");setTimeout(()=>{lk.hidden=true},250)};
// 캐시 삭제: 저장된 스크립트·화면 파일을 새로 받고(앱 데이터·게임 진행은 유지), 임시 목록 캐시만 지운 뒤 새로고침
async function clearCache(){try{const urls=new Set();const add=w=>{try{w.performance.getEntriesByType("resource").forEach(r=>{if(r.name.startsWith(location.origin))urls.add(r.name)});urls.add(w.location.href)}catch{}};add(window);const f=document.querySelector("iframe");f&&f.contentWindow&&add(f.contentWindow);
 for(const k of Object.keys(localStorage))if(k.startsWith("live_"))localStorage.removeItem(k);
 if(window.caches)for(const k of await caches.keys())await caches.delete(k);
 if(navigator.serviceWorker)for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();
 await Promise.all([...urls].map(u=>fetch(u,{cache:"reload"}).catch(()=>0)))}catch{}
 location.reload()}
lk.onclick=e=>{if(e.target.closest("[data-lx]"))return closeLock();if(e.target.closest("[data-lcache]")){e.target.closest("[data-lcache]").textContent="새로 받는 중…";return clearCache()}if(e.target.closest("[data-lc]")){lkWr(lkRd().map(n=>({...n,read:1})));return drawLock()}
 const b=e.target.closest(".lk-n");if(!b)return;const n=lkRd().find(x=>String(x.at)===b.dataset.at);markRead(b.dataset.at);closeLock();if(!n)return;if(n.app==="jobs"||n.app==="tax"){localStorage.setItem("object_app_"+n.app,"1");syncJobs()}openApp(n.app||"messenger",n.app?{hash:n.hash}:{supplier:n.sup,room:n.room})};

const nf=$("#phNotif"),NK="object_wc_zero_notified";let nq=[],nt=0,prods=null,procs=null;
const nset=()=>{try{return new Set(JSON.parse(localStorage.getItem(NK)||"[]"))}catch{return new Set}};
function showNext(){if(nt||!nq.length)return;const n=nq.shift();logN(n);nf.querySelector("b").textContent=n.title||n.supplier;nf.querySelector("span").textContent=n.text||"["+n.name+"] 재고가 0개가 됐어요";nf.querySelector("img").src=n.icon||"assets/icon-wechat.webp";nf.dataset.sup=n.supplier||"";nf.dataset.room=n.room||"";nf.dataset.app=n.app||"";nf.dataset.hash=n.hash||"";nf.dataset.at=n._at||"";nf.hidden=false;void nf.offsetWidth;nf.classList.add("on");nt=setTimeout(hideN,5000)}
function hideN(){clearTimeout(nt);nf.classList.remove("on");setTimeout(()=>{nf.hidden=true;nt=0;showNext()},350)}
// 위로 쓸어올리면 바로 닫기 (끌고 가면 배너도 따라 올라감)
let y0=null,moved=false;
nf.onpointerdown=e=>{y0=e.clientY;moved=false;nf.setPointerCapture(e.pointerId);nf.style.transition="none"};
nf.onpointermove=e=>{if(y0===null)return;const dy=Math.min(0,e.clientY-y0);if(dy<-6)moved=true;nf.style.transform="translateY("+dy+"px)"};
nf.onpointerup=nf.onpointercancel=e=>{if(y0===null)return;const dy=e.clientY-y0;y0=null;nf.style.transition="";nf.style.transform="";if(dy<-30)hideN()};
nf.onclick=()=>{if(moved){moved=false;return}markRead(nf.dataset.at);const sup=nf.dataset.sup,room=nf.dataset.room,app=nf.dataset.app,hash=nf.dataset.hash;hideN();if(app==="jobs"||app==="tax"){localStorage.setItem("object_app_"+app,"1");syncJobs()}openApp(app||"messenger",app?{hash}:{supplier:sup,room})};
// 다른 화면(관리자 등)이 남긴 알림을 받아서 배너로 보여준다
const QK="object_notif_queue",ICONS={jobs:"assets/icon-jobs.webp",tax:"assets/icon-tax.webp",wh:"assets/icon-wh.webp",bank:"assets/icon-bank.webp",stats:"assets/icon-stats.webp",cs:"assets/icon-cs.webp",used:"assets/icon-used.webp",x:"assets/icon-x.webp"};function pullQ(){try{const q=JSON.parse(localStorage.getItem(QK)||"[]");if(!q.length)return;localStorage.removeItem(QK);q.forEach(n=>nq.push({...n,icon:ICONS[n.app]}));showNext()}catch{}}
setInterval(pullQ,8000);addEventListener("storage",e=>{if(e.key===QK)pullQ()});pullQ();
function checkZero(){if(!prods||!procs)return;const done=nset(),fresh=[];
 prods.forEach(p=>{const id=String(p.id),z=Number(p.stock)===0;if(!z){done.delete(id);return}if(done.has(id))return;const r=procs.find(x=>String(x.productId)===id);done.add(id);if(r)fresh.push({supplier:r.supplier||"공급처",name:p.name,room:r.id})});
 try{localStorage.setItem(NK,JSON.stringify([...done]))}catch{}
 nq.push(...fresh.slice(0,3));showNext()}
const mkt=()=>{if(prods){import("./newgoods.js").then(m=>m.newGoodsStep(prods)).catch(()=>{});import("./ops.js").then(m=>m.mktStep(prods)).catch(()=>{});import("./xlib.js").then(m=>m.xSync(prods)).catch(()=>{})}};setInterval(mkt,60000);
import("./live.js").then(({watch})=>{watch("shoppingmall_products",v=>{prods=v;checkZero();mkt()});watch("shoppingmall_procurement",v=>{procs=v;checkZero()})}).catch(()=>{});
import("./usedend.js").then(m=>{m.usedSweep();setInterval(m.usedSweep,5000)}).catch(()=>{}); // 줍줍마켓 경매 마감·알림
import("./cslib.js").then(m=>{m.csTick();setInterval(m.csTick,30000)}).catch(()=>{}); // 폰만 켜 둬도 CS 채팅이 들어오고 알림이 온다

// 상품 요청함: 오른쪽 위를 누르면 손님들이 원하는 상품이 모여 있고, 입고했으면 체크한다
const rq=$("#phReq"),rqEsc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function drawReq(){try{const m=await import("./cslib.js"),l=m.csReqs?m.csReqs():[],n=l.filter(q=>!q.done).length;rq.querySelector("[data-rn]").textContent=n?"요청함 · "+n+"건":"요청함";
 rq.querySelector("[data-rl]").innerHTML=l.length?l.map(q=>'<label class="rq-i'+(q.done?" on":"")+'"><input type="checkbox" data-rq="'+rqEsc(q.id)+'"'+(q.done?" checked":"")+'><span>'+rqEsc(q.text)+'</span></label>').join(""):'<p class="rq-e">아직 들어온 상품 요청이 없어요</p>'}catch{rq.querySelector("[data-rl]").innerHTML='<p class="lk-e">불러오지 못했어요. 캐시 삭제 후 다시 열어 주세요</p>'}}
$("#phReqHot").onclick=()=>{drawReq();rq.hidden=false;void rq.offsetWidth;rq.classList.add("on")};
const closeReq=()=>{rq.classList.remove("on");setTimeout(()=>{rq.hidden=true},250)};
rq.onclick=e=>{if(e.target.closest("[data-rx]"))closeReq()};
rq.onchange=async e=>{const c=e.target.closest("[data-rq]");if(c){const m=await import("./cslib.js");m.csReqDone&&m.csReqDone(c.dataset.rq,c.checked);drawReq()}};
