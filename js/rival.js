// 가상 경쟁 굿즈샵: 가격 변동·품절·신상품 출시가 우리 쇼핑몰 수요에 영향을 준다.
// 상태는 이 기기(localStorage)에만 저장해서 Firestore를 쓰지 않는다.
const KEY="object_rival_v1",H=3600000,money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
let S;try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch{}
S={name:"굿즈마루",idx:{},out:{},launch:null,log:[],at:Date.now(),...(S||{})};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}},say=t=>{S.log=[{at:Date.now(),t},...S.log].slice(0,20)};
let prods=[];
export function rivalSync(ps){prods=(ps||[]).filter(p=>p.type!=="kuji"&&p.type!=="gacha");roll()}
function roll(){
 if(!prods.length)return;const hours=Math.min(24,Math.floor((Date.now()-S.at)/H));if(hours<1)return;S.at+=hours*H;
 for(let h=0;h<hours;h++){
  for(const k in S.idx)S.idx[k]+=(1-S.idx[k])*.05; // 가격은 조금씩 원래 수준으로 돌아온다
  if(Math.random()<.15){const p=pick(prods),old=S.idx[p.id]??1,n=Math.max(.7,Math.min(1.3,old*(1+(Math.random()<.6?-1:1)*rnd(.05,.15))));S.idx[p.id]=n;say(p.name+" 경쟁사 가격 "+(n<old?"인하":"인상")+" ("+money(price(p)*n)+")")}
  if(Math.random()<.05){const p=pick(prods);S.out[p.id]=Date.now()+rnd(6,24)*H;say("경쟁사 품절 · "+p.name+" — 우리 쪽 유입 증가")}
  if(!S.launch&&Math.random()<.03){const c=pick([...new Set(prods.map(p=>p.category).filter(Boolean))]);if(c){S.launch={category:c,until:Date.now()+48*H};say("경쟁사 신상품 출시 · "+c+" 판매 감소")}}
 }
 if(S.launch&&S.launch.until<Date.now())S.launch=null;
 for(const k in S.out)if(S.out[k]<Date.now())delete S.out[k];
 save();
}
const price=p=>{const s=Number(p.salePrice||0);return s>0&&s<Number(p.price)?s:Number(p.price||0)};
// 상품 하나의 수요 배수 (1 = 영향 없음)
export function rivalMult(p){
 let m=1;const idx=S.idx[p.id]??1;
 if(idx<1)m*=Math.max(.5,1-(1-idx)*1.5);else if(idx>1)m*=Math.min(1.3,1+(idx-1)*.8);
 if((S.out[p.id]||0)>Date.now())m*=1.6;
 if(S.launch&&S.launch.until>Date.now()&&S.launch.category===p.category)m*=.7;
 return Math.max(.3,Math.min(2,m));
}
export function rivalPanel(products){
 rivalSync(products);const ps=prods,now=Date.now();
 const ev=[];if(S.launch)ev.push("신상품 출시 · "+esc(S.launch.category)+" 판매 감소 (~"+new Date(S.launch.until).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric"})+")");
 ps.filter(p=>(S.out[p.id]||0)>now).forEach(p=>ev.push("경쟁사 품절 · "+esc(p.name)+" 유입 증가"));
 return '<div class="panel"><h3>경쟁 쇼핑몰 · '+esc(S.name)+'</h3><p class="form-note">가상의 경쟁 굿즈샵이에요. 가격·품절·신상품 소식이 가상 고객의 구매 확률에 반영돼요. (이 기기에만 저장)</p>' +'<div style="margin:10px 0">'+(ev.length?ev.map(x=>'<p style="margin:4px 0">'+x+'</p>').join(""):'<p class="form-note">지금 진행 중인 경쟁사 이벤트는 없어요.</p>')+'</div>' +'<div style="display:grid;gap:8px">' +ps.map(p=>{const idx=S.idx[p.id]??1,m=rivalMult(p),d=Math.round((m-1)*100),cl=d<0?"#d33":d>0?"#1a7f37":"#666",box=(l,v,c)=>'<div style="background:#f6f6f8;border-radius:8px;padding:8px 6px;text-align:center"><small style="display:block;color:#888;font-size:11px">'+l+'</small><b style="font-size:14px;'+(c?'color:'+c:'')+'">'+v+'</b></div>';return '<div style="border:1px solid #eee;border-radius:10px;padding:10px"><b style="display:block;margin-bottom:8px;line-height:1.35;word-break:keep-all">'+esc(p.name)+'</b><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">'+box("우리 가격",money(price(p)))+box("경쟁사 가격",money(price(p)*idx)+((S.out[p.id]||0)>now?'<br><small style="color:#d33">품절</small>':''))+box("수요 영향",(d>0?"+":"")+d+"%",cl)+'</div></div>'}).join("")+'</div></div>' +'<div class="panel"><h3>경쟁사 소식</h3>'+(S.log.length?S.log.map(l=>'<p style="margin:5px 0;font-size:13px"><small style="color:#888">'+new Date(l.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric",minute:"2-digit"})+'</small> '+esc(l.t)+'</p>').join(""):'<p class="form-note">아직 소식이 없어요.</p>')+'</div>';
}
