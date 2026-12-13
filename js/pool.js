// 실존 상품 카탈로그(data/catalog.json). 도매처 신상품 제안·손님 요청에서 사용. 가짜/그림 상품 금지.
let P=null;
export async function catalog(){if(P)return P;try{P=await (await fetch("data/catalog.json?v="+Math.floor(Date.now()/36e5))).json();localStorage.setItem("object_catalog",JSON.stringify(P.map(x=>x.name)))}catch{P=[]}return P}
