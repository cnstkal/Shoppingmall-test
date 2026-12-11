// 브라우저가 꺼져 있어도 실행되는 자동 틱 (AI 사용 없음, 랜덤 규칙만 사용)
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
initializeApp({ credential: cert(sa) });
const db = getFirestore();

const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const visitors = rand(3, 25);

await db.collection("shoppingmall_sim").doc("clock").set(
  {
    lastTickAt: Date.now(),
    lastVisitors: visitors,
    ticks: FieldValue.increment(1),
    source: "github-actions",
  },
  { merge: true }
);
console.log(`tick ok: visitors=${visitors}`);
