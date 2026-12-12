import { ask } from "./dlg.js";
import { db } from "./firebase.js";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, setDoc, doc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COL = "shoppingmall_notices", CFG_ID = "hero-config";
let heroes = [], seconds = 5;

async function upload(file) {
  const f = new FormData(); f.append("file", file); f.append("upload_preset", "Everything");
  const r = await fetch("https://api.cloudinary.com/v1_1/dbljkloal/image/upload", { method: "POST", body: f }), j = await r.json();
  if (!r.ok) throw Error(j.error?.message || "이미지 업로드 실패");
  return j.secure_url;
}

/* ───────── 쇼핑몰 메인 슬라이더 ───────── */
const slot = $("#heroSlider");
let timer = null, idx = 0, paused = false;

function renderSlider() {
  if (!slot) return;
  const list = heroes.filter(h => h.active !== false && h.image);
  if (!list.length) { slot.classList.remove("hs-on"); slot.innerHTML = slot.dataset.fallback || slot.innerHTML; return; }
  if (!slot.dataset.fallback) slot.dataset.fallback = slot.innerHTML;
  slot.classList.add("hs-on");
  slot.innerHTML = '<div class="hs-track">' + list.map(h => {
    const inner = '<img src="' + esc(h.image) + '" alt="' + esc(h.title) + '" draggable="false">' + (h.title || h.text ? '<div class="hs-cap">' + (h.title ? '<h2>' + esc(h.title) + '</h2>' : "") + (h.text ? '<p>' + esc(h.text) + '</p>' : "") + '</div>' : "");
    return h.link ? '<a class="hs-slide" href="' + esc(h.link) + '">' + inner + '</a>' : '<div class="hs-slide">' + inner + '</div>';
  }).join("") + '</div>' + (list.length > 1 ? '<button class="hs-nav hs-prev" aria-label="이전">‹</button><button class="hs-nav hs-next" aria-label="다음">›</button><div class="hs-dots">' + list.map((_, i) => '<i data-i="' + i + '"></i>').join("") + '</div>' : "");
  const tr = slot.querySelector(".hs-track");
  const go = (i, smooth = true) => { idx = (i + list.length) % list.length; tr.scrollTo({ left: tr.clientWidth * idx, behavior: smooth ? "smooth" : "auto" }); dots(); };
  const dots = () => slot.querySelectorAll(".hs-dots i").forEach((d, k) => d.classList.toggle("on", k === idx));
  dots();
  tr.addEventListener("scroll", () => { const n = Math.round(tr.scrollLeft / tr.clientWidth); if (n !== idx) { idx = n; dots(); } }, { passive: true });
  slot.querySelector(".hs-prev")?.addEventListener("click", () => { go(idx - 1); restart(); });
  slot.querySelector(".hs-next")?.addEventListener("click", () => { go(idx + 1); restart(); });
  slot.querySelector(".hs-dots")?.addEventListener("click", e => { const i = e.target.dataset.i; if (i != null) { go(Number(i)); restart(); } });
  ["pointerdown", "touchstart", "mouseenter"].forEach(ev => slot.addEventListener(ev, () => { paused = true; }, { passive: true }));
  ["pointerup", "touchend", "mouseleave"].forEach(ev => slot.addEventListener(ev, () => { paused = false; restart(); }, { passive: true }));
  function restart() { clearInterval(timer); if (list.length > 1) timer = setInterval(() => { if (!paused && !document.hidden) go(idx + 1); }, Math.max(2, seconds) * 1000); }
  idx = 0; restart();
}

/* ───────── 관리자 메뉴 ───────── */
const nav = $(".admin-sidebar nav");
let panel = null;

function sorted() { return [...heroes].sort((a, b) => Number(a.order ?? a.createdAt ?? 0) - Number(b.order ?? b.createdAt ?? 0)); }

function renderPanel() {
  if (!panel) return;
  const list = sorted();
  panel.innerHTML = '<div class="panel"><h3>메인 히어로 등록</h3><p class="form-note">여러 장 등록할 수 있어요. 개수 제한 없이 옆으로 넘어가요. 손님은 밀어서 넘길 수 있고, 가만히 두면 자동으로 넘어가요.</p>' +
    '<form id="heroForm" class="hero-form"><label>사진 (필수)<input name="file" type="file" accept="image/*" required></label><span id="heroPv"></span><label>제목 (선택)<input name="title" placeholder="사진 위에 큰 글씨로 나와요"></label><label>설명 (선택)<input name="text" placeholder="작은 글씨"></label><label>눌렀을 때 이동할 주소 (선택)<input name="link" placeholder="예: kuji.html 또는 https://..."></label><button class="primary-btn">히어로 추가</button></form></div>' +
    '<div class="panel"><h3>자동 넘김 시간</h3><label>몇 초마다 넘길까요?<select id="heroSec">' + [3, 4, 5, 7, 10].map(s => '<option value="' + s + '"' + (s === seconds ? " selected" : "") + '>' + s + '초</option>').join("") + '</select></label></div>' +
    '<div class="panel"><h3>등록된 히어로 (' + list.length + ')</h3>' + (list.length ? list.map((h, i) => '<div class="hero-item"><img src="' + esc(h.image) + '" alt=""><div class="hero-meta"><b>' + (i + 1) + '. ' + esc(h.title || "(제목 없음)") + '</b><small>' + esc(h.link || "링크 없음") + '</small><div class="hero-btns"><button class="small-btn" data-up="' + h.id + '">↑</button><button class="small-btn" data-down="' + h.id + '">↓</button><button class="small-btn" data-tog="' + h.id + '">' + (h.active === false ? "숨김 → 보이기" : "보이는 중 → 숨기기") + '</button><button class="small-btn danger" data-del="' + h.id + '">삭제</button></div></div></div>').join("") : '<p class="form-note">아직 없어요. 위에서 추가하면 메인 화면 맨 위에 나와요.</p>') + '</div>';

  const form = $("#heroForm");
  form.file.onchange = () => { const f = form.file.files[0]; $("#heroPv").innerHTML = f ? '<img src="' + URL.createObjectURL(f) + '" alt="" class="hero-pv">' : ""; };
  form.onsubmit = async e => {
    e.preventDefault(); const b = e.submitter; b.disabled = true; b.textContent = "업로드 중...";
    try {
      const image = await upload(form.file.files[0]), last = sorted().at(-1);
      await addDoc(collection(db, COL), { kind: "hero", title: form.title.value.trim(), text: form.text.value.trim(), link: form.link.value.trim(), image, active: true, order: Number(last?.order ?? last?.createdAt ?? 0) + 1, createdAt: Date.now() });
      form.reset();
    } catch (err) { alert("등록 실패: " + err.message); }
    b.disabled = false; b.textContent = "히어로 추가";
  };
  $("#heroSec").onchange = e => setDoc(doc(db, COL, CFG_ID), { kind: "heroConfig", seconds: Number(e.target.value), active: false, title: "", text: "", createdAt: 0 });
  panel.onclick = async e => {
    const t = e.target, id = t.dataset.up || t.dataset.down || t.dataset.tog || t.dataset.del; if (!id) return;
    const list = sorted(), i = list.findIndex(h => h.id === id), h = list[i];
    if (t.dataset.del) { if (await ask("이 히어로를 삭제할까요?")) await deleteDoc(doc(db, COL, id)); return; }
    if (t.dataset.tog) return updateDoc(doc(db, COL, id), { active: h.active === false });
    const j = t.dataset.up ? i - 1 : i + 1; if (j < 0 || j >= list.length) return;
    const o = list[j];
    await Promise.all([updateDoc(doc(db, COL, h.id), { order: Number(o.order ?? o.createdAt) }), updateDoc(doc(db, COL, o.id), { order: Number(h.order ?? h.createdAt) })]);
  };
}

if (nav) {
  nav.insertAdjacentHTML("beforeend", '<a href="#hero" id="heroNav">메인 히어로</a>');
  const content = $("#adminContent");
  panel = document.createElement("section"); panel.id = "heroAdmin"; panel.hidden = true; content.after(panel);
  const show = on => { panel.hidden = !on; content.hidden = on; if (on) { $("#adminTitle").textContent = "메인 히어로"; nav.querySelectorAll("a").forEach(a => a.classList.toggle("selected", a.id === "heroNav")); renderPanel(); } };
  $("#heroNav").onclick = e => { e.preventDefault(); show(true); };
  nav.addEventListener("click", e => { const a = e.target.closest("a"); if (a && a.id !== "heroNav") show(false); }, true);
}

onSnapshot(collection(db, COL), snap => {
  const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  heroes = all.filter(n => n.kind === "hero").sort((a, b) => Number(a.order ?? a.createdAt ?? 0) - Number(b.order ?? b.createdAt ?? 0));
  const c = all.find(n => n.kind === "heroConfig"); seconds = Number(c?.seconds) || 5;
  renderSlider();
  if (panel && !panel.hidden) renderPanel();
});
