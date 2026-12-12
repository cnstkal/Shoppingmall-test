/* option-editor.js + draft.js (merged) */
(()=>{
const $=s=>document.querySelector(s),ta=$("#pOptions"),vs=$("#pVariantStock");
if(ta&&vs){
const box=document.createElement("div");box.className="oe";
ta.closest("label").hidden=true;vs.closest("label").hidden=true;ta.closest("details").append(box);
let g=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nm=x=>x.n.trim()||"옵션"+(g.indexOf(x)||"");
function save(){const t=g.filter(x=>x.v.length);
ta.value=t.map(x=>nm(x)+":"+x.v.map(y=>y.v).join(",")).join("\n");
vs.value=t.map(x=>{const a=x.v.filter(y=>y.s!=="").map(y=>y.v+"="+y.s);return a.length?nm(x)+":"+a.join(","):""}).filter(Boolean).join("\n");vs.dispatchEvent(new Event("input",{bubbles:true}))}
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
window.pmOptSync=()=>{box.querySelectorAll(".oe-g").forEach((row,i)=>{const input=row.querySelector(".oe-a"),vals=input?.value.split(",").map(x=>x.trim()).filter(Boolean)||[];vals.forEach(v=>{if(!g[i].v.some(y=>y.v===v))g[i].v.push({v,s:""})});if(input)input.value=""});save();return {options:g.filter(x=>x.v.length).map(x=>({name:nm(x),values:x.v.map(y=>y.v)})),variantStock:Object.fromEntries(g.flatMap(x=>x.v.filter(y=>y.s!=="").map(y=>[nm(x)+":"+y.v,Math.max(0,Number(y.s)||0)])))}};
window.pmOptLoad=()=>{const st={};vs.value.split("\n").forEach(l=>{const k=l.indexOf(":");if(k<0)return;l.slice(k+1).split(",").forEach(p=>{const q=p.split("=");st[l.slice(0,k).trim()+":"+q[0].trim()]=q[1]??""})});
g=ta.value.split("\n").map(l=>{const k=l.indexOf(":");if(k<0)return null;const n=l.slice(0,k).trim();return{n,v:l.slice(k+1).split(",").map(x=>x.trim()).filter(Boolean).map(v=>({v,s:st[n+":"+v]??""}))}}).filter(Boolean);
if(!g.length)g.push({n:"",v:[]});draw()};
window.pmOptLoad();
}

})();
(()=>{
// 상품 등록·수정 중인 내용을 이 기기에 임시저장 (튕김·새로고침 대비)
const $ = s => document.querySelector(s), form = $("#productForm"), modal = $("#productModal");
if (form && modal) {
  const OPEN = "admin_draft_open";
  let key = null, busy = false;
  const dbp = new Promise((ok, no) => { const r = indexedDB.open("admin_draft", 1); r.onupgradeneeded = () => r.result.createObjectStore("d"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idb = async (mode, fn) => { const db = await dbp; return new Promise((ok, no) => { const t = db.transaction("d", mode), r = fn(t.objectStore("d")); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const fields = () => [...form.querySelectorAll("input[id],textarea[id],select[id]")].filter(x => x.type !== "file" && x.id !== "editId");
  const row = r => ({ rem: r.dataset.rem, q0: r.dataset.q0, v: Object.fromEntries([...r.querySelectorAll("[data-f]")].filter(x => x.type !== "file").map(x => [x.dataset.f, x.value])), file: r.querySelector('[data-f="file"]')?.files[0] || null });

  function save() {
    if (!key || busy || !modal.classList.contains("show")) return;
    const img = window.pmImg.get(), last = $("#plLast");
    const d = { fields: Object.fromEntries(fields().map(x => [x.id, x.value])), main: $("#pImageFile").files[0] || null, urls: [...img.urls], files: [...img.files],
      rows: $("#plRows") ? [...document.querySelectorAll("#plRows .pl-row")].map(row) : null, last: last ? row(last) : null };
    idb("readwrite", s => s.put(d, key)).catch(e => console.warn("임시저장 실패", e));
  }

  const setFile = (input, file) => { if (!input || !file) return; const t = new DataTransfer(); t.items.add(file); input.files = t.files; };
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const until = async fn => { for (let i = 0; i < 100; i++) { if (fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  function fillRow(el, r) {
    el.dataset.rem = r.rem; el.dataset.q0 = r.q0;
    Object.entries(r.v).forEach(([k, v]) => { const x = el.querySelector('[data-f="' + k + '"]'); if (x) x.value = v; });
    if (r.file) { const x = el.querySelector('[data-f="file"]'); setFile(x, r.file); fire(x, "input"); }
    else if (r.v.image) el.querySelector(".pl-pv").innerHTML = '<img src="' + r.v.image.replace(/"/g, "&quot;") + '" alt="">';
  }

  async function restore(d) {
    const set = () => Object.entries(d.fields).forEach(([id, v]) => { const x = document.getElementById(id); if (x) x.value = v; });
    set(); fire($("#pType"), "change");
    if (d.rows && !await until(() => $("#plRows"))) throw Error("라인업을 불러오지 못했어요");
    ["pGenre", "pCategory"].forEach(id => { const x = document.getElementById(id); if (x) fire(x, "change"); });
    set(); window.pmOptLoad?.();
    if (d.rows) {
      const rows = () => document.querySelectorAll("#plRows .pl-row");
      while (rows().length < d.rows.length) $("#plAdd").click();
      while (rows().length > d.rows.length) rows()[rows().length - 1].remove();
      d.rows.forEach((r, i) => fillRow(rows()[i], r));
      if (d.last && $("#plLast")) fillRow($("#plLast"), d.last);
      const first = $("#plRows [data-f=quantity]"); if (first) fire(first, "input");
    }
    setFile($("#pImageFile"), d.main); window.pmImg.set(d.urls, d.files);
    fire($("#pPrice"), "input");
  }

  async function opened() {
    key = null; busy = true;
    const k = $("#editId").value || "new";
    localStorage.setItem(OPEN, k);
    try {
      const d = await idb("readonly", s => s.get(k));
      if (d) { await restore(d); window.pmToast("입력하던 내용을 불러왔어요."); }
      key = k;
    } catch (e) { console.warn(e); window.pmToast("임시저장을 불러오지 못했어요. 닫았다가 다시 열어주세요."); }
    busy = false;
  }

  let shown = false;
  new MutationObserver(() => {
    const on = modal.classList.contains("show"); if (on === shown) return; shown = on;
    if (on) opened(); else { key = null; localStorage.removeItem(OPEN); }
  }).observe(modal, { attributes: true, attributeFilter: ["class"] });

  // 입력·선택·삭제할 때마다 저장 (복원 중에는 busy로 막음)
  ["input", "change", "click"].forEach(type => modal.addEventListener(type, e => { if (!e.target.closest("#cancelModal,#modalClose")) setTimeout(save); }));

  window.pmDraftClear = k => { key = null; return idb("readwrite", s => s.delete(k)).catch(() => {}); };
  // 취소 버튼은 임시저장까지 버림 (← 뒤로가기는 남김)
  $("#cancelModal").addEventListener("click", () => window.pmDraftClear($("#editId").value || "new"), true);

  // 입력 중에 새로고침됐으면 그 화면을 다시 열기
  const last = localStorage.getItem(OPEN);
  if (last) until(() => window.pmReady?.(last)).then(ok => {
    if (!ok || modal.classList.contains("show")) return;
    if (location.hash === "#product") history.replaceState(null, "", "#products");
    window.pmOpenProduct(last === "new" ? undefined : last);
  });
}

})();
