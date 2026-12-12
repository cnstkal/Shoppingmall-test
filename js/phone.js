// 폰 셸: 홈 화면 + 앱(iframe) 전환. 앱은 서로 postMessage로 대화한다.
const $=s=>document.querySelector(s),home=$("#phHome"),frame=$("#phApp");
const APPS={shop:"index.html",messenger:"messenger.html",admin:"admin.html"};
const pad=n=>String(n).padStart(2,"0");
function tick(){const d=new Date();$("#phClock").textContent=pad(d.getHours())+":"+pad(d.getMinutes());$("#phDate").textContent=d.toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"})}
tick();setInterval(tick,20000);
function openApp(name,extra={}){let url=APPS[name];if(!url)return;
 if(name==="messenger"&&extra.room)url+="?room="+encodeURIComponent(extra.room);
 if(name==="admin"&&extra.hash)url+="#"+extra.hash;
 sessionStorage.setItem("ph_app",JSON.stringify({name,extra}));
 frame.src=url;frame.hidden=false;home.hidden=true;frame.classList.remove("pop");void frame.offsetWidth;frame.classList.add("pop");document.body.dataset.app=name}
function goHome(){document.querySelector(".status").style.background="";frame.hidden=true;frame.removeAttribute("src");home.hidden=false;delete document.body.dataset.app;sessionStorage.removeItem("ph_app")}
$(".icons").onclick=e=>{const b=e.target.closest("[data-app]");if(b)openApp(b.dataset.app)};
$("#phHomeBtn").onclick=goHome;
addEventListener("message",e=>{if(e.origin!==location.origin)return;const m=e.data||{};if(m.openApp)openApp(m.openApp,m);if(m.goHome)goHome()});
// 새로고침해도 보던 앱 유지
try{const s=JSON.parse(sessionStorage.getItem("ph_app"));if(s)openApp(s.name,s.extra)}catch{}

// 앱 안의 스크롤바는 숨김 (iOS처럼)
frame.addEventListener("load",()=>{try{const d=frame.contentDocument;d.documentElement.classList.add("in-phone");const c=getComputedStyle(d.body).backgroundColor;document.querySelector(".status").style.background=c==="rgba(0, 0, 0, 0)"?"#fff":c}catch{}});
