import { ask } from "./dlg.js";
// 알바모아: 직원 구인 공고를 올리고 지원자를 받아 채용한다. (규모가 커진 뒤 설치할 수 있는 앱)
import {jobsEdit,jobsDel,jobsState,jobsPost,jobsHire,jobsPass,jobsImpress,jobsBase,staffView,staffFire,staffRaise,staffPromote,staffTalkInfo,fireQuote,caseState,caseAct} from "./ops.js";
import {ic} from "./icons.js";
import {talk} from "./talk.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SP2=["매니저","MD","물류","마케팅"],toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)};
let role="고객응대",wage=0;const hint={};
function draw(){const s=jobsState();if(!wage||wage<jobsBase[role])wage=jobsBase[role]+200000;
 const left=j=>Math.max(0,Math.ceil((j.until-Date.now())/864e5));
 const cs=caseState();$("#jbBody").innerHTML=(cs.length?'<section class="jb-card" style="border:1px solid #e5484d"><h3 style="color:#e5484d">'+ic("scale",18)+' 노무 이슈 '+cs.length+'건</h3>'+cs.map(c=>'<div class="jb-row" style="display:block"><b>'+esc(c.name)+'</b> · '+esc(c.reason)+'<small>예상 부담 '+money(c.amount)+' · '+(c.status==="pending"?'노무사 대응 중 (결과 '+Math.max(0,Math.ceil((c.resolveAt-Date.now())/864e5))+'일 후)':'대응 기한 '+Math.max(0,Math.ceil((c.deadline-Date.now())/864e5))+'일 남음 · 방치하면 1.5배 지급 + 과태료')+'</small>'+(c.status==="open"?'<div class="jb-act" style="margin-top:8px"><button class="jb-btn sm" data-case="settle|'+c.id+'">합의 ('+money(c.amount)+')</button><button class="jb-btn sm gray" data-case="lawyer|'+c.id+'">노무사 선임 (60만원)</button></div>':'')+'</div>').join("")+'</section>':'')+'<section class="jb-card"><h3>공고 올리기</h3><label>직무</label><select id="jbRole">'+Object.keys(jobsBase).map(r=>'<option'+(r===role?' selected':'')+'>'+r+'</option>').join("")+'</select><label>월급 (최소 '+money(jobsBase[role])+')</label><input id="jbWage" type="number" step="10000" value="'+wage+'"><p class="jb-empty" style="padding:6px 0 0;text-align:left">월급이 높을수록 지원자가 많고 실력자가 올 가능성이 커요. 공고는 7일 동안 올라가요.</p><button class="jb-btn" data-post>공고 등록</button></section>'
 +'<section class="jb-card"><h3>내 공고</h3>'+(s.jobs.length?s.jobs.map(j=>'<div class="jb-row"><span><b>'+j.role+'</b> · '+money(j.wage)+'<small>남은 기간 '+left(j)+'일 · 지원자 '+s.cands.filter(c=>c.job===j.id).length+'명</small></span><span class="jb-act"><button class="jb-btn sm" data-jedit="'+j.id+'|'+j.wage+'">수정</button><button class="jb-btn sm gray" data-jdel="'+j.id+'">삭제</button></span></div>').join(""):'<p class="jb-empty">올라간 공고가 없어요.</p>')+'</section>'
 +'<section class="jb-card"><h3>지원자 '+s.cands.length+'명</h3>'+(s.cands.length?s.cands.map(c=>{hint[c.id]??=jobsImpress(c);return'<div class="jb-row"><span><b>'+esc(c.name)+'</b> · '+c.role+'<small>경력 '+c.months+'개월 · 희망 '+money(c.ask)+' · 면접 인상: '+hint[c.id]+'</small></span><span class="jb-act"><button class="jb-btn sm" data-hire="'+c.id+'">채용</button><button class="jb-btn sm gray" data-pass="'+c.id+'">패스</button></span></div>'}).join(""):'<p class="jb-empty">아직 지원자가 없어요. 월급을 올리거나 조금 기다려 보세요.</p>')+'</section>'
 +'<section class="jb-card"><h3>우리 직원 '+s.staff.length+'명</h3>'+(s.staff.length?staffView().map(e=>{const mr=Math.round(e.morale??70),ld=e.avgLoad,eff=e.cost?(e.tasks/(e.cost/10000)).toFixed(1):"0",err=e.tasks?Math.round(e.st.bad/e.tasks*100):0;
  return'<div class="jb-row" style="display:block"><b>'+esc(e.name)+'</b> · '+e.role+' '+e.rankName+' <small style="display:inline">입사 '+Math.floor((Date.now()-e.hiredAt)/864e5)+'일차</small>'
  +'<div class="jb-stats"><span>능력치<b>'+e.skill+'</b></span><span>결근<b>'+(e.st.abs||0)+'회</b></span><span>월급<b>'+money(e.salary)+'</b></span><span>월 인건비<b>'+money(e.cost)+'</b></span><span>업무량<b class="'+(ld>1?"bad":"")+'">'+(SP2.includes(e.role)?"-":Math.round(ld*100)+"%")+'</b></span><span>실수<b class="'+(err>25?"bad":"")+'">'+e.st.bad+'건'+(e.tasks?' ('+err+'%)':'')+'</b></span><span>효율<b>'+(SP2.includes(e.role)?"-":eff+'건/만원')+'</b></span><span>사기<b class="'+(mr<35?"bad":"")+'">'+mr+'</b></span></div>'
  +(e.role==='마케팅'?'<small>홍보글 '+(e.st.posts||0)+'건 · 최근 한 일</small>'+(e.log||[]).slice(-4).reverse().map(l=>'<small>· '+new Date(l.t).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'})+' '+esc(l.m)+'</small>').join(''):'')+'<small>처리 '+e.tasks+'건 · 시세 월급 '+money(e.market)+(e.salary<e.market?' <b class="bad">(시세보다 낮아요)</b>':'')+'</small>'
  +'<div class="jb-act" style="margin-top:8px"><button class="jb-btn sm" data-talk="'+e.id+'">면담</button><button class="jb-btn sm" data-promo="'+e.id+'">승진</button><button class="jb-btn sm" data-raise="'+e.id+'" data-s="'+e.salary+'">월급 조정</button><button class="jb-btn sm gray" data-fire="'+e.id+'">퇴사 처리</button></div></div>'}).join(""):'<p class="jb-empty">아직 직원이 없어요.</p>')+'</section>';
}
document.addEventListener("change",e=>{if(e.target.id==="jbRole"){role=e.target.value;wage=0;draw()}});
document.addEventListener("input",e=>{if(e.target.id==="jbWage")wage=Number(e.target.value)||0});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-post],[data-jedit],[data-jdel],[data-hire],[data-pass],[data-raise],[data-promo],[data-talk],[data-fire],[data-case]");if(!b)return;
 if(b.dataset.case){const [m,id]=b.dataset.case.split("|");toast(caseAct(id,m));return draw()}
 if(b.dataset.talk){const i=staffTalkInfo(b.dataset.talk);if(!i)return;if(i.wait)return toast("면담은 3일에 한 번만 해요 ("+i.wait+"일 뒤)");return talk(b.dataset.talk,draw)}
 if(b.dataset.promo){toast(staffPromote(b.dataset.promo));return draw()}
 if(b.dataset.raise){const v=await __dlg.text("새 월급을 입력하세요","올리면 사기가 오르고, 내리면 크게 떨어져요",b.dataset.s,"number");if(v!==null)toast(staffRaise(b.dataset.raise,v));return draw()}
 if(b.dataset.fire){const q=fireQuote(b.dataset.fire);if(q&&await ask(q.name+"님 퇴사 처리\n일할 급여 "+money(q.part)+" + "+(q.sev?"퇴직금 "+money(q.sev):"퇴직금 없음(1년 미만)")+" + 해고예고수당 "+money(q.notice)+"\n진행할까요?"))toast(staffFire(b.dataset.fire));return draw()}
 if(b.dataset.jedit){const [id,w]=b.dataset.jedit.split("|"),v=await __dlg.text("공고 월급 수정","지금 "+money(Number(w))+" → 새 월급을 입력하세요",w,"number");if(v!==null){const r=jobsEdit(id,v);toast(r||"공고를 수정했어요")}return draw()}
 if(b.dataset.jdel){if(await ask("이 공고를 내릴까요? 이 공고에 온 지원자도 사라져요."))jobsDel(b.dataset.jdel);return draw()}
 if("post" in b.dataset){const r=jobsPost(role,wage);toast(r||"공고를 올렸어요!")}
 else if(b.dataset.hire){const r=jobsHire(b.dataset.hire);toast(r||"채용했어요! 월급은 매달 나가요.")}
 else jobsPass(b.dataset.pass);draw()});
draw();setInterval(()=>{if(!document.activeElement?.matches("input,select"))draw()},30000);
