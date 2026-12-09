import { db, auth } from "./firebase.js";
import { collection, addDoc, getDocs, getDoc, doc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = n => Number(n || 0).toLocaleString("ko-KR") + "원";
const digits = s => String(s || "").replace(/\D/g, "");
getDocs(collection(db, "shoppingmall_notices")).then(s => {
  const list = s.docs.map(d => d.data()).filter(n => n.active !== false && n.kind !== "banner").sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  $("#noticeBoard").innerHTML = list.length ? list.map(n => "<details><summary>" + esc(n.title) + "</summary><p>" + esc(n.text) + "</p></details>").join("") : '<p class="form-note">등록된 공지가 없어요.</p>';
}).catch(() => { $("#noticeBoard").innerHTML = '<p class="form-note">공지를 불러오지 못했어요.</p>' });
$("#lookupForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(e.target), box = $("#lookupResult");
  box.innerHTML = '<p class="form-note">조회 중입니다.</p>';
  try {
    const s = await getDoc(doc(db, "shoppingmall_orders", String(f.get("id")).trim()));
    const o = s.exists() ? s.data() : null;
    if (!o || digits(o.customer?.phone) !== digits(f.get("phone"))) { box.innerHTML = '<p class="form-note">일치하는 주문이 없어요. 주문번호와 연락처를 확인해 주세요.</p>'; return }
    box.innerHTML = '<div class="lookup-result"><b>주문 ' + esc(s.id) + '</b><p>상태 ' + esc(o.status || "확인 중") + ' · 결제 ' + esc(o.paymentStatus || "확인 중") + '</p><p>' + (o.tracking ? "운송장 " + esc(o.tracking) : "운송장 등록 전") + ' · 합계 ' + won(o.total || o.requestedTotal) + '</p></div>';
  } catch { box.innerHTML = '<p class="form-note">조회에 실패했어요. 잠시 후 다시 시도해 주세요.</p>' }
});
const f = $("#supportForm"), msg = $("#supportFeedback");
f.addEventListener("submit", async e => {
  e.preventDefault();
  const b = f.querySelector("button"), d = new FormData(f);
  b.disabled = true;
  try {
    await addDoc(collection(db, "shoppingmall_reviews"), { type: "support", name: String(d.get("name")).trim(), contact: String(d.get("contact")).trim(), category: d.get("category"), text: String(d.get("message")).trim(), userId: auth.currentUser?.uid || null, status: "미답변", createdAt: Date.now() });
    msg.textContent = "문의가 등록됐어요. 답변은 관리자 페이지에서 처리됩니다.";
    f.reset();
  } catch { msg.textContent = "문의 등록에 실패했어요. 잠시 후 다시 시도해 주세요." } finally { b.disabled = false }
});


const VIEWS=["notice","faq","lookup","inquiry","terms","privacy","shipping"];
function route(){const h=location.hash.slice(1),v=VIEWS.includes(h)?h:"hub";document.querySelectorAll("[data-v]").forEach(s=>s.hidden=s.dataset.v!==v);document.body.classList.toggle("sp-sub",v!=="hub");scrollTo(0,0)}
addEventListener("hashchange",route);route();
