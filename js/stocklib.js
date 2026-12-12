// 가상 주식 미니게임: 가짜 종목 6개가 1분 단위로 움직인다. 매수·매도 금액은 현금 장부에 기록. 상태는 이 기기(localStorage).
import {cash} from "./ops.js";
const K="object_stock_v1",MIN=6e4,rn=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],FEE=.003,CAP=1e7;
export const STOCKS=[["OBJ","오브제전자",52000,.012],["STA","별빛엔터",18400,.02],["MON","모노바이오",9800,.035],["HRU","하루푸드",31000,.008],["GCH","가챠모터스",67000,.018],["CAT","고양이증권",4200,.045]];
const NEWS=[["호재! 신제품 공개",.08],["어닝 서프라이즈",.07],["대규모 수주 계약",.09],["임원 횡령 의혹",-.1],["실적 쇼크",-.08],["리콜 사태",-.09],["SNS에서 밈으로 화제",.12],["공장 화재",-.12]];
let S;const sync=()=>{try{S={px:{},hist:{},hold:{},news:[],at:Date.now(),realized:0,watch:["OBJ","STA"],pv:[],...JSON.parse(localStorage.getItem(K)||"{}")}}catch{S={px:{},hist:{},hold:{},news:[],at:Date.now(),realized:0}}for(const [s,,p] of STOCKS)if(!S.px[s]){S.px[s]=p;S.hist[s]=[p]}};sync();
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch{}};
export function stockTick(){sync();const n=Math.min(240,Math.floor((Date.now()-S.at)/MIN));if(n<1)return false;S.at+=n*MIN;
 for(let i=0;i<n;i++){const ev=Math.random()<.004?pick(NEWS):null,tgt=ev?pick(STOCKS):null;for(const [s,nm,base,vol] of STOCKS){let r=rn(-vol,vol)*.5+(S.px[s]<base*.6?.004:S.px[s]>base*1.8?-.004:0);if(ev&&tgt[0]===s){r+=ev[1];S.news=[{at:S.at,s:nm,t:ev[0],d:ev[1]},...S.news].slice(0,6)}S.px[s]=Math.max(100,Math.round(S.px[s]*(1+r)));S.hist[s]=[...S.hist[s],S.px[s]].slice(-60)}}
 S.pv=[...(S.pv||[]),Math.round(Object.entries(S.hold).reduce((t,[k,h])=>t+h.qty*S.px[k],0))].slice(-60);save();return true}
export const stockState=()=>{sync();return S};
export const invested=()=>Object.entries(S.hold).reduce((t,[,h])=>t+h.qty*h.avg,0);
export function stockBuy(sym,qty){sync();qty=Math.floor(qty);const p=S.px[sym];if(!p||qty<1)return"수량을 입력해 주세요";const amt=p*qty,fee=Math.round(amt*FEE);if(invested()+amt>CAP)return"미니게임이라 투자 한도는 1,000만원이에요";
 cash("manual",-(amt+fee),"주식 매수 · "+sym+" "+qty+"주 (수수료 "+fee+"원)");const h=S.hold[sym]||{qty:0,avg:0};h.avg=(h.avg*h.qty+amt)/(h.qty+qty);h.qty+=qty;S.hold[sym]=h;save();return qty+"주 매수했어요"}
export function stockSell(sym,qty){sync();const h=S.hold[sym];qty=Math.floor(qty);if(!h||qty<1)return"수량을 입력해 주세요";if(qty>h.qty)return"보유 수량보다 많아요";const amt=S.px[sym]*qty,fee=Math.round(amt*FEE);
 cash("manual",amt-fee,"주식 매도 · "+sym+" "+qty+"주 (수수료 "+fee+"원)");S.realized+=amt-fee-h.avg*qty;h.qty-=qty;if(h.qty<=0)delete S.hold[sym];save();return qty+"주 매도했어요 ("+(amt-fee>=h.avg*qty?"+":"")+Math.round(amt-fee-h.avg*qty).toLocaleString("ko-KR")+"원)"}
export const CAPMAX=CAP;
export function stockWatch(sym){sync();S.watch=(S.watch||[]).includes(sym)?S.watch.filter(x=>x!==sym):[...(S.watch||[]),sym];save()}
