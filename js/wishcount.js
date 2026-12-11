import { db } from "./firebase.js";
import { doc, updateDoc, increment } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
// 찜 수(인기도)를 상품 문서에 공유 카운트로 저장. 실패해도 화면 동작에는 영향 없음
export function bumpWish(id, delta){
 return updateDoc(doc(db, "shoppingmall_products", String(id)), { wishCount: increment(delta) }).catch(e => console.warn("찜 카운트 실패", e));
}
