// 직원 면담: 미연시처럼 선택지를 골라 사기를 올리거나, 잘못하면 퇴사시킨다. 결과 반영은 ops.js.
import {staffTalkInfo,staffTalkApply} from "./ops.js";
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),won=n=>Math.round(n/1e4)+"만원";
// 선택지: [이름, 비용, [[확률,사기,대사,월급인상]...]]
const R1={
 pay:["사장님… 솔직히 월급이 좀 아쉬워요.",[["열심히 하면 언젠가 오른다고 다독인다",0,[[.5,3,"…네, 알겠어요."],[.5,-8,"그 말 벌써 몇 번째예요…"]]],["월급을 10% 올려준다",0,[[.85,12,"정말요? 감사합니다!",.1],[.15,4,"고맙긴 한데… 조금만 더 안 될까요?",.1]]],["시세를 보면 다른 데는 더 적다고 한다",0,[[.25,1,"…그런가요."],[.75,-14,"그럼 거기 가서 일하라는 거죠?"]]]]],
 load:["요즘 일이 너무 많아서 숨이 차요…",[["조금만 더 버텨 달라고 한다",0,[[.35,2,"…알겠어요, 조금만 더 해볼게요."],[.65,-12,"항상 조금만이래요."]]],["일을 줄여 주겠다고 약속한다",0,[[.8,10,"진짜죠? 약속하신 거예요!"],[.2,3,"말로만 아니었으면 좋겠어요."]]],["따뜻한 커피를 건넨다",1e4,[[.6,6,"…커피 맛있네요. 고마워요."],[.4,-3,"커피로 해결될 일은 아닌데요."]]]]],
 low:["요즘 일이 손에 안 잡혀요…",[["무슨 일 있는지 편하게 물어본다",0,[[.7,8,"사실 요즘 좀 지쳤어요… 들어주셔서 고마워요."],[.3,1,"아니에요, 별일 아니에요."]]],["프로답게 하라고 한다",0,[[.2,2,"…죄송합니다."],[.8,-15,"네, 알겠습니다. (한숨)"]]],["간식을 사 준다",3e4,[[.65,7,"우와, 제가 좋아하는 거예요!"],[.35,-2,"…저 이거 안 좋아하는데."]]]]]};
const R2=[["같이 밥 먹으러 간다",5e4,[[.8,8,"맛있게 먹었어요. 힘이 나요!"],[.2,2,"음식은 별로였지만 마음은 고마워요."]]],["그냥 칭찬 한마디 한다",0,[[.55,5,"…그래도 알아봐 주셔서 기뻐요."],[.45,-4,"말로만요?"]]],["하루 쉬게 해 준다",0,[[.7,10,"쉬어도 돼요? 감사합니다!"],[.3,3,"쉬면 일이 밀릴까 봐 오히려 불안해요."]]],["싫으면 나가도 된다고 한다",0,[[.3,4,"…아니에요, 더 해볼게요."],[.7,-20,"…알겠습니다. 생각해 볼게요."]]]];
const roll=a=>{let r=Math.random();for(const o of a){if((r-=o[0])<0)return o}return a[a.length-1]};
export function talk(id,done){const I=staffTalkInfo(id);if(!I)return;
 if(!document.getElementById("tkStyle")){const st=document.createElement("style");st.id="tkStyle";st.textContent=".tk-b{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(#17182b99,#17182bdd);font-family:Pretendard,sans-serif;letter-spacing:-.02em;animation:tki .2s}.tk-a{flex:1;display:grid;place-items:center;align-content:center;gap:10px;color:#fff}.tk-a i{width:84px;height:84px;border-radius:50%;background:linear-gradient(160deg,#8aa0ff,#4a55d6);display:grid;place-items:center;font:800 34px Pretendard,sans-serif;font-style:normal;box-shadow:0 10px 30px #0006}.tk-a b{font-size:15px}.tk-a small{opacity:.7;font-size:12.5px}.tk-d{margin:0 14px 12px;padding:16px 18px;min-height:76px;border-radius:20px;background:#fff;color:#17182b;font-size:16px;line-height:1.55;font-weight:600;animation:tkp .25s}.tk-c{display:grid;gap:8px;margin:0 14px calc(18px + env(safe-area-inset-bottom))}.tk-c button{padding:14px 16px;border:0;border-radius:16px;background:#ffffffee;color:#17182b;font:700 15px Pretendard,sans-serif;text-align:left;cursor:pointer}.tk-c button:active{transform:scale(.98)}.tk-c small{display:block;margin-top:2px;font-weight:500;font-size:12px;color:#7a7d92}.tk-c .go{background:#4a55d6;color:#fff;text-align:center}@keyframes tki{from{opacity:0}}@keyframes tkp{from{opacity:0;transform:translateY(8px)}}";document.head.appendChild(st)}
 const b=document.createElement("div");b.className="tk-b";let M=0,cost=0,raise=0,quit=false,step=0;
 const view=(line,btns)=>{b.innerHTML='<div class="tk-a"><i>'+esc(I.name[0])+'</i><b>'+esc(I.name)+'</b><small>'+esc(I.role)+' · 사기 '+I.morale+'</small></div><div class="tk-d">'+esc(line)+'</div><div class="tk-c">'+btns+'</div>'};
 const choice=(arr,n)=>arr.map((c,i)=>'<button data-c="'+i+'">'+esc(c[0])+(c[1]?'<small>비용 '+won(c[1])+'</small>':'')+'</button>').join("");
 const [open,c1]=R1[I.cause];let cur=c1;view(open,choice(c1));
 b.onclick=e=>{const x=e.target.closest("button");if(!x)return;
  if(x.dataset.end!=null){b.remove();done?.();return}
  const c=cur[+x.dataset.c],o=roll(c[2]);M+=o[1];cost+=c[1];if(o[3])raise+=o[3];step++;
  if(step===1){cur=R2;view(o[2],choice(R2)+'');b.querySelector(".tk-d").insertAdjacentHTML("beforeend",'<br><small style="font-weight:500;color:#7a7d92">사장님은 한마디 더 건넸다.</small>');return}
  const fm=Math.max(0,Math.min(100,I.morale+M));quit=fm<25&&Math.random()<.45;staffTalkApply(id,{m:M,cost,raise,quit});
  view(quit?o[2]+" … 사장님, 그만두겠습니다.":o[2],'<button class="go" data-end>'+(quit?"퇴사 처리됐어요 (확인)":"사기 "+(M>=0?"+":"")+M+" (확인)")+'</button>')};
 document.body.appendChild(b)}
