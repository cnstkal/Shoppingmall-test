// X(구 트위터): 장르 트렌드(지속 인기)와 홍보글. 트렌드·홍보는 AI 고객 수요 배수(xMult)로 반영된다. 상태는 이 기기(localStorage).
import {cash,notify} from "./ops.js";
const K="object_x_v1",H=36e5,rn=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원";
export const TONES={official:{n:"공식 홍보",base:.2,v:.25},meme:{n:"밈·드립",base:.1,v:.8},event:{n:"이벤트(리트윗 증정)",base:.35,v:.4},emo:{n:"감성 글",base:.25,v:.35}};
export const LEVELS={post:{n:"그냥 게시",cost:8e4,b:0},collab:{n:"인플루언서 협찬",cost:4e5,b:.25},ad:{n:"광고 부스트",cost:15e5,b:.5}};
const POOL=["로맨스","액션","일상","판타지","스포츠","미스터리"],gk=p=>String(p?.genre||p?.category||"").trim();
let X;const sync=()=>{try{X={heat:{},lastRoll:Date.now(),posts:[],followers:1200,...JSON.parse(localStorage.getItem(K)||"{}")}}catch{X={heat:{},lastRoll:Date.now(),posts:[],followers:1200}}};sync();
const save=()=>{try{X.posts=X.posts.slice(0,20);localStorage.setItem(K,JSON.stringify(X))}catch{}};
export function xSync(ps){sync();const gs=[...new Set((ps||[]).filter(p=>p.type!=="kuji"&&p.type!=="gacha").map(gk).filter(Boolean))].slice(0,8);for(const g of (gs.length?gs:POOL))if(!X.heat[g])X.heat[g]={v:rn(.7,1.3),h:[],d:rn(-.04,.05)};
 let n=0;while(Date.now()-X.lastRoll>=6*H&&n++<6){X.lastRoll+=6*H;for(const o of Object.values(X.heat)){o.h=[...o.h,+o.v.toFixed(2)].slice(-14);if(Math.random()<.12)o.d=rn(-.05,.06);o.v=Math.max(.4,Math.min(2.4,o.v*(1+o.d+rn(-.06,.06))))}}
 xTick(ps);save()}
const promoOf=p=>{const n=Date.now();return X.posts.filter(x=>x.res&&x.pid===String(p.id)&&n<x.until).reduce((m,x)=>m*x.mult,1)};
export function xMult(p){const g=X.heat[gk(p)];return (g?Math.max(.85,Math.min(1.45,1+(g.v-1)*.4)):1)*promoOf(p)}
export const xTrends=()=>Object.entries(X.heat).map(([g,o])=>{const h=[...o.h,o.v],rise=h.length>2&&h.slice(-3).every((v,i,a)=>!i||v>=a[i-1]*.995);return{g,v:o.v,h,rise,steady:h.length>=4&&h.slice(-4).every(v=>v>1.05)}}).sort((a,b)=>b.v-a.v);
export const xState=()=>{sync();return X};
export function xPost({pid,tone,level,text},ps){sync();const p=(ps||[]).find(x=>String(x.id)===String(pid)),L=LEVELS[level],T=TONES[tone];if(!p||!L||!T)return"홍보할 상품을 골라 주세요";if(!(text||"").trim())return"글 내용을 써 주세요";
 if(X.posts.some(x=>!x.res&&x.pid===String(pid)))return"이 상품 홍보 결과를 기다리는 중이에요";
 cash("expense",-L.cost,"X 홍보비 · "+p.name+" ("+L.n+")");X.posts.unshift({id:"x"+Date.now(),at:Date.now(),pid:String(pid),pname:p.name,tone,level,cost:L.cost,text:text.trim().slice(0,140),revealAt:Date.now()+rn(.5,1.5)*H,res:null});save();return"게시했어요! 반응은 곧 나와요 "+money(L.cost)+" 사용"}
export function xTick(ps){let ch=false;const now=Date.now();for(const x of X.posts){if(x.res||now<x.revealAt)continue;ch=true;const p=(ps||[]).find(q=>String(q.id)===x.pid)||{stock:99,genre:""},T=TONES[x.tone],L=LEVELS[x.level],g=X.heat[gk(p)];
  let s=T.base+L.b+(g&&g.v>1.2?.2:g&&g.v<.8?-.15:0)+rn(-T.v,T.v)+Math.min(.2,x.text.length/400);if(Number(p.stock)<8)s-=.35;
  const r=s<0?["flop","역풍! 논란이 번졌어요 😱",.7,72]:s<.4?["quiet","아무도 안 봤어요… 묻혔어요",1,24]:s<.75?["ok","나쁘지 않은 반응이에요 👍",1.3,36]:s<1.05?["hit","인기글 등극! 🔥",2,48]:["viral","대박 떡상!! 🚀",3.5,48];
  x.res=r[0];x.msg=r[1];x.mult=r[2];x.until=now+r[3]*H;X.followers+=r[0]==="viral"?ri(4000,9000):r[0]==="hit"?ri(800,2000):r[0]==="flop"?-ri(300,800):ri(20,200);if(r[0]==="flop")localStorage.setItem("shoppingmall_reputation",String(Number(localStorage.getItem("shoppingmall_reputation")||0)-2));
  notify("X","홍보글 결과: "+x.pname+" — "+r[1],"x","")}
 if(ch)save();return ch}
const ri=(a,b)=>Math.floor(rn(a,b+1));
