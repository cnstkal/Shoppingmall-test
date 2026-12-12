// 알바모아: 직원 구인 공고를 올리고 지원자를 받아 채용한다. (규모가 커진 뒤 설치할 수 있는 앱)
import {jobsState,jobsPost,jobsHire,jobsPass,jobsImpress,jobsBase} from "./ops.js";
const $=s=>document.querySelector(s),money=n=>Math.round(Number(n)||0).toLocaleString("ko-KR")+"원",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const toast=m=>{const t=$("#jbToast");t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,2200)};
let role="고객응대",wage=0;const hint={};
function draw(){const s=jobsState();if(!wage||wage<jobsBase[role])wage=jobsBase[role]+200000;
 const left=j=>Math.max(0,Math.ceil((j.until-Date.now())/864e5));
 $("#jbBody").innerHTML='<section class="jb-card"><h3>공고 올리기</h3><label>직무</label><select id="jbRole">'+Object.keys(jobsBase).map(r=>'<option'+(r===role?' selected':'')+'>'+r+'</option>').join("")+'</select><label>월급 (최소 '+money(jobsBase[role])+')</label><input id="jbWage" type="number" step="10000" value="'+wage+'"><p class="jb-empty" style="padding:6px 0 0;text-align:left">월급이 높을수록 지원자가 많고 실력자가 올 가능성이 커요. 공고는 7일 동안 올라가요.</p><button class="jb-btn" data-post>공고 등록</button></section>'
 +'<section class="jb-card"><h3>내 공고</h3>'+(s.jobs.length?s.jobs.map(j=>'<div class="jb-row"><span><b>'+j.role+'</b> · '+money(j.wage)+'<small>남은 기간 '+left(j)+'일 · 지원자 '+s.cands.filter(c=>c.job===j.id).length+'명</small></span></div>').join(""):'<p class="jb-empty">올라간 공고가 없어요.</p>')+'</section>'
 +'<section class="jb-card"><h3>지원자 '+s.cands.length+'명</h3>'+(s.cands.length?s.cands.map(c=>{hint[c.id]??=jobsImpress(c);return'<div class="jb-row"><span><b>'+esc(c.name)+'</b> · '+c.role+'<small>경력 '+c.months+'개월 · 희망 '+money(c.ask)+' · 면접 인상: '+hint[c.id]+'</small></span><span class="jb-act"><button class="jb-btn sm" data-hire="'+c.id+'">채용</button><button class="jb-btn sm gray" data-pass="'+c.id+'">패스</button></span></div>'}).join(""):'<p class="jb-empty">아직 지원자가 없어요. 월급을 올리거나 조금 기다려 보세요.</p>')+'</section>'
 +'<section class="jb-card"><h3>우리 직원 '+s.staff.length+'명</h3>'+(s.staff.length?s.staff.map(e=>'<div class="jb-row"><span><b>'+esc(e.name)+'</b> · '+e.role+'<small>월급 '+money(e.salary)+'</small></span></div>').join(""):'<p class="jb-empty">아직 직원이 없어요.</p>')+'</section>';
}
document.addEventListener("change",e=>{if(e.target.id==="jbRole"){role=e.target.value;wage=0;draw()}});
document.addEventListener("input",e=>{if(e.target.id==="jbWage")wage=Number(e.target.value)||0});
document.addEventListener("click",e=>{const b=e.target.closest("[data-post],[data-hire],[data-pass]");if(!b)return;
 if("post" in b.dataset){const r=jobsPost(role,wage);toast(r||"공고를 올렸어요!")}
 else if(b.dataset.hire){const r=jobsHire(b.dataset.hire);toast(r||"채용했어요! 월급은 매달 나가요.")}
 else jobsPass(b.dataset.pass);draw()});
draw();setInterval(()=>{if(!document.activeElement?.matches("input,select"))draw()},30000);
