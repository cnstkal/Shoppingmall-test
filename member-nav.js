import { auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
onAuthStateChanged(auth,user=>{
 document.querySelectorAll("[data-member-link]").forEach(a=>{a.href=user?"mypage.html":"account.html";a.textContent=user?"마이페이지":"로그인"});
});
