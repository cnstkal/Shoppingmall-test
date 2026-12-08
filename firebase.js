import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDt6kg-c0Zqjfna2xuryHoU87EZn9dP0",
  authDomain: "fanfic-228b7.firebaseapp.com",
  projectId: "fanfic-228b7",
  storageBucket: "fanfic-228b7.firebasestorage.app",
  messagingSenderId: "261204619222",
  appId: "1:261204619222:web:50f74e12ee4b86c8fafe77"
};

// 기존 프로젝트의 다른 앱과 앱 이름이 충돌하지 않도록 별도 이름 사용
const app = initializeApp(firebaseConfig, "shoppingmall-demo");
export const db = getFirestore(app);
