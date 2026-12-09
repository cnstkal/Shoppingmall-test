import { auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
const path = location.pathname.split("/").pop() || "index.html", type = new URLSearchParams(location.search).get("type");
const icon = n => '<svg class="i ni" width="22" height="22" aria-hidden="true"><use href="icons.svg#i-' + n + '"/></svg>';
const link = (href, ic, label, on, extra = "") => '<a href="' + href + '"' + (on ? ' aria-current="page"' : "") + extra + '>' + icon(ic) + label + '</a>';
const nav = document.createElement("nav");
nav.className = "mobile-bottom-nav";
nav.setAttribute("aria-label", "빠른 메뉴");
nav.innerHTML = link("./", "home", "홈", path === "index.html") +
  link("categories.html", "grid", "카테고리", path === "categories.html" && type !== "wish") +
  '<button type="button" id="siteSearchBtn">' + icon("search") + '검색</button>' +
  link("categories.html?type=wish", "heart", "찜", path === "categories.html" && type === "wish") +
  link("account.html", "user", "마이페이지", path === "mypage.html" || path === "account.html", " data-bottom-my");
const sheet = document.createElement("div");
sheet.className = "search-sheet";
sheet.hidden = true;
sheet.innerHTML = '<form role="search"><input type="search" name="q" placeholder="상품 이름으로 검색" aria-label="상품 검색" autocomplete="off"><button class="dark-button">검색</button></form>';
document.body.append(nav, sheet);
document.body.classList.add("has-bottom-nav");
const close = () => { sheet.hidden = true };
nav.querySelector("#siteSearchBtn").onclick = () => { sheet.hidden = false; sheet.querySelector("input").focus() };
sheet.onclick = e => { if (e.target === sheet) close() };
document.addEventListener("keydown", e => { if (e.key === "Escape") close() });
sheet.querySelector("form").onsubmit = e => {
  e.preventDefault();
  const q = sheet.querySelector("input").value.trim();
  if (q) location.href = "categories.html?type=normal&q=" + encodeURIComponent(q);
};
onAuthStateChanged(auth, user => {
  document.querySelectorAll("[data-member-link]").forEach(a => { a.href = user ? "mypage.html" : "account.html"; a.textContent = user ? "마이페이지" : "로그인" });
  const my = nav.querySelector("[data-bottom-my]");
  if (my) my.href = user ? "mypage.html" : "account.html";
});
