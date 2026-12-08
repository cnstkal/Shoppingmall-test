import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB_KfQuJvnRdCcDzlHae8XcTRz0-dG3pi0",
  authDomain: "shopingmall-f3573.firebaseapp.com",
  projectId: "shopingmall-f3573",
  storageBucket: "shopingmall-f3573.firebasestorage.app",
  messagingSenderId: "493163258563",
  appId: "1:493163258563:web:d591d20c3c54c9220e3876"
};

// 쇼핑몰 전용 Firebase 앱
const app = initializeApp(firebaseConfig, "shoppingmall-demo");
export const db = getFirestore(app);
export const auth = getAuth(app);
