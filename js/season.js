// 시즌 이벤트 + 랜덤 유행 + 작품 방영/극장판 시즌. 상태는 이 기기(localStorage)에만 저장한다.
const KEY="object_season_v1",H=3600000,esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
// m/d 범위(해를 넘어도 됨), all=전체 배수, hit=테마 상품 배수
const SEASONS=[
 {name:"신학기",from:[3,1],to:[3,20],all:1,cat:"문구",catM:1.5},
 {name:"여름 코미케",from:[8,8],to:[8,18],all:1.3},
 {name:"할로윈",from:[10,20],to:[10,31],all:1.15,kw:/할로윈|호박|유령|마녀|halloween/i,kwM:1.8},
 {name:"크리스마스",from:[12,15],to:[12,25],all:1.25,kw:/크리스마스|산타|눈|겨울/,kwM:1.6},
 {name:"연말 결산 세일",from:[12,26],to:[1,5],all:1.35}
];
const inRange=(d,[fm,fd],[tm,td])=>{const v=(d.getMonth()+1)*100+d.getDate(),a=fm*100+fd,b=tm*100+td;return a<=b?v>=a&&v<=b:v>=a||v<=b};
const active=(d=new Date())=>SEASONS.filter(s=>inRange(d,s.from,s.to));
let S;try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch{}
S={trend:null,anime:null,log:[],at:Date.now(),...(S||{})};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},say=t=>{S.log=[{at:Date.now(),t},...S.log].slice(0,20)};
let prods=[];const keyOf=p=>p.genre||p.category||"";
export function seasonSync(ps){prods=(ps||[]).filter(p=>p.type!=="kuji"&&p.type!=="gacha");roll()}
function roll(){
 if(!prods.length)return;const hours=Math.min(24,Math.floor((Date.now()-S.at)/H));if(hours<1)return;S.at+=hours*H;
 const keys=[...new Set(prods.map(keyOf).filter(Boolean))];
 for(let h=0;h<hours&&keys.length;h++){
  const t=Date.now();
  if((!S.trend||t>S.trend.slumpUntil)&&Math.random()<.02){const k=pick(keys),len=rnd(24,72)*H;S.trend={key:k,until:t+len,slumpUntil:t+len+48*H};say("🔥 유행 발생 · "+k+" 관련 굿즈 검색·주문 급증")}
  if((!S.anime||t>S.anime.until)&&Math.random()<.01){const k=pick(keys);S.anime={key:k,kind:pick(["TV 방영","극장판 개봉"]),until:t+rnd(7,21)*24*H};say("📺 "+k+" "+S.anime.kind+" 시즌 시작")}
 }
 if(S.trend&&S.trend.slumpUntil<Date.now()){say("유행 종료 · "+S.trend.key+" 수요 정상화");S.trend=null}
 save();
}
// 상품 하나의 수요 배수 (1 = 영향 없음)
export function seasonMult(p){
 let m=1;const d=new Date();
 for(const s of active(d)){m*=s.all;if(s.cat&&p.category===s.cat)m*=s.catM;if(s.kw&&s.kw.test((p.name||"")+" "+(p.tag||"")+" "+(p.genre||"")))m*=s.kwM}
 const k=keyOf(p),t=Date.now();
 if(S.trend&&S.trend.key===k)m*=t<S.trend.until?2.5:t<S.trend.slumpUntil?.55:1; // 유행 중 폭증, 끝나면 급감
 if(S.anime&&S.anime.key===k&&S.anime.until>t)m*=1.7;
 return Math.max(.3,Math.min(4,m));
}
const fmt=t=>new Date(t).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric"});
export function seasonPanel(products){
 seasonSync(products);const now=Date.now(),ac=active(),next=SEASONS.filter(s=>!ac.includes(s)).map(s=>({s,days:(()=>{for(let i=1;i<=370;i++)if(inRange(new Date(now+i*864e5),s.from,s.to))return i;return 999})()})).sort((a,b)=>a.days-b.days)[0];
 const rows=[];
 ac.forEach(s=>rows.push("🎉 "+esc(s.name)+" 시즌 진행 중 · 전체 수요 ×"+s.all+(s.cat?" · "+esc(s.cat)+" ×"+s.catM:"")));
 if(S.trend)rows.push(now<S.trend.until?"🔥 유행 중 · "+esc(S.trend.key)+" ×2.5 (~"+fmt(S.trend.until)+")":"📉 유행 후 급감 · "+esc(S.trend.key)+" ×0.55 (~"+fmt(S.trend.slumpUntil)+")");
 if(S.anime&&S.anime.until>now)rows.push("📺 "+esc(S.anime.key)+" "+esc(S.anime.kind)+" 시즌 ×1.7 (~"+fmt(S.anime.until)+")");
 const hot=S.trend&&now<S.trend.until?products.filter(p=>keyOf(p)===S.trend.key&&Number(p.stock)<=3).map(p=>p.name):[];
 return '<div class="panel"><h3>시즌 · 유행</h3><p class="form-note">날짜에 따라 시즌 수요가 바뀌고, 가끔 특정 작품/장르 유행과 방영·극장판 시즌이 생겨요. (이 기기에만 저장)</p>'
 +(rows.length?rows.map(r=>'<p style="margin:5px 0">'+r+'</p>').join(""):'<p class="form-note">지금 진행 중인 시즌·유행은 없어요.</p>')
 +(hot.length?'<p style="margin:8px 0;color:#d33">⚠ 유행 상품 재고 부족: '+hot.map(esc).join(", ")+'</p>':'')
 +(next?'<p class="form-note" style="margin-top:10px">다음 시즌: '+esc(next.s.name)+' (약 '+next.days+'일 후)</p>':'')
 +(S.log.length?'<div style="margin-top:10px">'+S.log.map(l=>'<p style="margin:4px 0;font-size:13px"><small style="color:#888">'+fmt(l.at)+'</small> '+esc(l.t)+'</p>').join("")+'</div>':'')+'</div>';
}
