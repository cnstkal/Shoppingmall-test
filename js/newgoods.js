// 새 상품 자동 입고: data/catalog.json 에서 아직 없는 상품을 일정 시간마다 하나씩 등록한다 (사진은 assets/goods 의 일러스트).
import {db} from "./firebase.js";
import {doc,setDoc} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const K="object_ng_v1",EVERY=3*36e5,ri=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
export async function newGoodsStep(prods){try{const s=JSON.parse(localStorage.getItem(K)||"{}"),now=Date.now();if(!prods||now-(s.at||0)<EVERY)return;s.at=now;localStorage.setItem(K,JSON.stringify(s));
 const cat=await (await fetch("data/catalog.json",{cache:"no-cache"})).json(),have=new Set(prods.map(p=>p.name)),c=cat.find(x=>!have.has(x.name)&&!(s.bad||[]).includes(x.name));if(!c)return;
 const id=now,p={id,name:c.name,category:c.category,genre:"",price:c.price,salePrice:0,cost:c.cost,stock:ri(15,40),sold:0,desc:c.desc,image:c.image,images:[],tone:"#f4efff",options:[],type:"normal",tag:"NEW",wishCount:0,createdAt:id,updatedAt:id};
 try{await setDoc(doc(db,"shoppingmall_products",String(id)),p)}catch(e){s.at=now-EVERY+10*6e4;localStorage.setItem(K,JSON.stringify(s))}}catch{}}
