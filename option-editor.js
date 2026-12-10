const $=s=>document.querySelector(s),ta=$("#pOptions"),vs=$("#pVariantStock");
if(ta&&vs){
const box=document.createElement("div");box.className="oe";
ta.closest("label").hidden=true;vs.closest("label").hidden=true;ta.closest("details").append(box);
let g=[];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function save(){const t=g.filter(x=>x.n.trim()&&x.v.length);
ta.value=t.map(x=>x.n.trim()+":"+x.v.map(y=>y.v).join(",")).join("\n");
vs.value=t.map(x=>{const a=x.v.filter(y=>y.s!=="").map(y=>y.v+"="+y.s);return a.length?x.n.trim()+":"+a.join(","):""}).filter(Boolean).join("\n");vs.dispatchEvent(new Event("input",{bubbles:true}))}
function draw(){box.innerHTML=g.map((x,i)=>'<div class="oe-g" data-i="'+i+'"><div class="oe-h"><input class="oe-n" placeholder="옵션명 (예: 색상)" value="'+esc(x.n)+'"><button type="button" data-rg>삭제</button></div><div class="oe-v">'+x.v.map((y,j)=>'<span class="oe-c" data-j="'+j+'"><b>'+esc(y.v)+'</b><input type="number" min="0" inputmode="numeric" placeholder="재고" value="'+esc(y.s)+'"><button type="button" data-rv>×</button></span>').join("")+'</div><input class="oe-a" placeholder="값 입력 후 Enter (쉼표로 여러 개)"></div>').join("")+'<button type="button" class="oe-add">＋ 옵션 추가</button><p class="pm-hint">재고는 비워두면 상품 전체 재고를 사용해요.</p>'}
function addVals(el){const i=el.closest(".oe-g").dataset.i,a=el.value.split(",").map(x=>x.trim()).filter(Boolean);if(!a.length)return;
a.forEach(v=>{if(!g[i].v.some(y=>y.v===v))g[i].v.push({v,s:""})});save();draw();box.querySelector('.oe-g[data-i="'+i+'"] .oe-a').focus()}
box.addEventListener("input",e=>{const t=e.target,gi=t.closest(".oe-g");if(!gi)return;const i=gi.dataset.i;
if(t.classList.contains("oe-n"))g[i].n=t.value;else if(t.closest(".oe-c"))g[i].v[t.closest(".oe-c").dataset.j].s=t.value;else return;save()});
box.addEventListener("keydown",e=>{if(e.target.classList.contains("oe-a")&&(e.key==="Enter"||e.key===",")){e.preventDefault();addVals(e.target)}else if(e.key==="Enter")e.preventDefault()});
box.addEventListener("change",e=>{if(e.target.classList.contains("oe-a"))addVals(e.target)});
box.addEventListener("click",e=>{const t=e.target;
if(t.matches("[data-rg]"))g.splice(t.closest(".oe-g").dataset.i,1);
else if(t.matches("[data-rv]"))g[t.closest(".oe-g").dataset.i].v.splice(t.closest(".oe-c").dataset.j,1);
else if(t.matches(".oe-add"))g.push({n:"",v:[]});else return;
if(!g.length)g.push({n:"",v:[]});save();draw()});
window.pmOptSync=()=>{box.querySelectorAll(".oe-g").forEach((row,i)=>{const input=row.querySelector(".oe-a"),vals=input?.value.split(",").map(x=>x.trim()).filter(Boolean)||[];vals.forEach(v=>{if(!g[i].v.some(y=>y.v===v))g[i].v.push({v,s:""})});if(input)input.value=""});save();return {options:g.filter(x=>x.n.trim()&&x.v.length).map(x=>({name:x.n.trim(),values:x.v.map(y=>y.v)})),variantStock:Object.fromEntries(g.flatMap(x=>x.n.trim()?x.v.filter(y=>y.s!=="").map(y=>[x.n.trim()+":"+y.v,Math.max(0,Number(y.s)||0)]):[]))}};
window.pmOptLoad=()=>{const st={};vs.value.split("\n").forEach(l=>{const k=l.indexOf(":");if(k<0)return;l.slice(k+1).split(",").forEach(p=>{const q=p.split("=");st[l.slice(0,k).trim()+":"+q[0].trim()]=q[1]??""})});
g=ta.value.split("\n").map(l=>{const k=l.indexOf(":");if(k<0)return null;const n=l.slice(0,k).trim();return{n,v:l.slice(k+1).split(",").map(x=>x.trim()).filter(Boolean).map(v=>({v,s:st[n+":"+v]??""}))}}).filter(Boolean);
if(!g.length)g.push({n:"",v:[]});draw()};
window.pmOptLoad();
}
