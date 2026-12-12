// 게임 시계: Date를 가상 시간으로 바꿔친다. 처음과 초기화 때는 올해 1월 1일 00:00(밤 12시)에서 시작, 현실과 동기화 안 함.
// 배속(sp)만큼 빨리 흐르고, 창을 닫으면 멈췄다가 다음 접속 때 마지막 시간부터 이어간다(2초마다 자동 저장).
(function(){var RD=Date,K="object_gameclock_v2",HB="object_gameclock_hb2",rn=function(){return RD.now()};
 var ls=function(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},put=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
 var a=ls(K),hb=ls(HB),t=rn();
 if(!a||typeof a.vt!=="number"){a={vt:new RD(new RD(t).getFullYear(),0,1).getTime(),rt:t,sp:1};put(K,a)}
 else if(!hb||t-hb.rt>20000){a={vt:hb&&typeof hb.vt==="number"?hb.vt:a.vt,rt:t,sp:a.sp};put(K,a)}
 var vn=function(){return a.vt+(rn()-a.rt)*a.sp};
 function VD(){if(!(this instanceof VD))return new RD(vn()).toString();var n=arguments.length;return n===0?new RD(vn()):n===1?new RD(arguments[0]):new RD(arguments[0],arguments[1],n>2?arguments[2]:1,n>3?arguments[3]:0,n>4?arguments[4]:0,n>5?arguments[5]:0,n>6?arguments[6]:0)}
 VD.prototype=RD.prototype;VD.now=vn;VD.parse=RD.parse;VD.UTC=RD.UTC;window.Date=VD;
 var beat=function(){put(HB,{rt:rn(),vt:vn()})};beat();setInterval(beat,2000);addEventListener("pagehide",beat);
 addEventListener("storage",function(e){if(e.key===K){var n=ls(K);if(n)a=n}});
 window.realNow=function(){return Math.round(performance.timeOrigin+performance.now())};window.__gc={now:vn,speed:function(){return a.sp},set:function(vt,sp){a={vt:vt==null?vn():vt,rt:rn(),sp:sp==null?a.sp:sp};put(K,a);beat()},
  reset:function(){this.set(new RD(new RD(rn()).getFullYear(),0,1).getTime(),1)}}})();
