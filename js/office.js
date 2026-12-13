// 사무실 도트 뷰: 직원이 자리에 앉아 일하는 모습을 작은 캔버스(176x104)에 그려 확대해서 보여준다
export const OW=176,OH=104;
const OX=88,OY=30,WH=26,P=(x,y,z=0)=>[OX+(x-y)*8,OY+(x+y)*4-z];
const ROLE={고객응대:"#3c8d6e",매니저:"#2b3a67",MD:"#c9a227",물류:"#b5651d",마케팅:"#d1527e"};
export const roleColor=r=>ROLE[r]||"#666";
const HAIR=["#2a2118","#4b3322","#7a4a21","#1d1d28","#8a8a8a"];
const hs=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
function poly(c,pts,col){c.fillStyle=col;const ys=pts.map(p=>p[1]);for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){const yy=y+.5,xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))xs.push(a[0]+(yy-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((p,q)=>p-q);for(let i=0;i+1<xs.length;i+=2){const x0=Math.round(xs[i]),x1=Math.round(xs[i+1]);if(x1>x0)c.fillRect(x0,y,x1-x0,1)}}}
function box(c,x,y,w,d,h,z0,top,left,right){const z1=z0+h;
 poly(c,[P(x,y+d,z0),P(x+w,y+d,z0),P(x+w,y+d,z1),P(x,y+d,z1)],left);
 poly(c,[P(x+w,y,z0),P(x+w,y+d,z0),P(x+w,y+d,z1),P(x+w,y,z1)],right);
 poly(c,[P(x,y,z1),P(x+w,y,z1),P(x+w,y+d,z1),P(x,y+d,z1)],top)}
const px=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
function room(c,t){
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)poly(c,[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],(i+j)%2?"#a8723c":"#b07c44");
 poly(c,[P(0,0),P(0,8),P(0,8,WH),P(0,0,WH)],"#a85f45");
 poly(c,[P(0,0),P(8,0),P(8,0,WH),P(0,0,WH)],"#e6d9bd");
 c.fillStyle="#8a4a35";for(let z=3;z<WH;z+=3){for(let i=0;i<64;i++)c.fillRect(OX-i-1,Math.round(OY+i/2-z),1,1);const o=(z/3)%2?.5:0;for(let y=o;y<8;y+=1){const a=P(0,y,z);c.fillRect(a[0]-1,a[1],1,3)}}
 poly(c,[P(0,8,0),P(0,8,WH),P(0,8.3,WH),P(0,8.3,0)],"#d9c9a4");
 poly(c,[P(0,0,WH),P(8,0,WH),P(8,0.3,WH),P(0,0.3,WH)],"#f3ead2");
 const win=(y0,y1)=>{poly(c,[P(0,y0,9),P(0,y1,9),P(0,y1,21),P(0,y0,21)],"#cfe3ec");const m=(y0+y1)/2,a=P(0,m,9),b=P(0,m,21);c.fillStyle="#7a4a2a";c.fillRect(a[0]-1,b[1],1,a[1]-b[1]);const g=P(0,y0,15),h=P(0,y1,15);for(let i=0;i<=h[0]-g[0]||i<=g[0]-h[0];i++){const xx=Math.min(g[0],h[0])+i;c.fillRect(xx,Math.round(g[1]+(xx-g[0])/(h[0]-g[0])*(h[1]-g[1])),1,1)}poly(c,[P(0,y0,9),P(0,y0+.15,9),P(0,y0+.15,21),P(0,y0,21)],"#7a4a2a");poly(c,[P(0,y1-.15,9),P(0,y1,9),P(0,y1,21),P(0,y1-.15,21)],"#7a4a2a")};
 win(1,3.2);win(4.2,6.4);
 poly(c,[P(2.4,0,10),P(5.6,0,10),P(5.6,0,22),P(2.4,0,22)],"#c9c9d0");poly(c,[P(2.55,0,11),P(5.45,0,11),P(5.45,0,21),P(2.55,0,21)],"#fafafa");
 const n1=P(3,0,18),n2=P(4.2,0,15);px(c,n1[0],n1[1],3,3,"#f4d35e");px(c,n2[0],n2[1],3,3,"#f08cae");px(c,P(3.6,0,19)[0],P(3.6,0,19)[1],8,1,"#9aa");
 const ck=P(6.7,0,18);c.fillStyle="#2d3a4a";c.fillRect(ck[0]-3,ck[1]-3,7,7);c.fillStyle="#f6f6f6";c.fillRect(ck[0]-2,ck[1]-2,5,5);c.fillStyle="#2d3a4a";c.fillRect(ck[0],ck[1]-1,1,2);c.fillRect(ck[0],ck[1],2,1)}
function desk(c,x,y,on,t){
 box(c,x,y,2.6,1,0,4,"#c9955a","#8c6234","#a87a42");
 for(const [lx,ly] of [[x+.1,y+.85],[x+2.35,y+.85]])box(c,lx,ly,.15,.15,4,0,"#555","#444","#3a3a3a");
 box(c,x+.1,y+.85,.15,.15,0,0,"#555","#444","#3a3a3a");
 box(c,x+.8,y+.12,1,.3,.4,4,"#555","#333","#444");
 box(c,x+.9,y+.5,.8,.12,3.6,4.4,"#3a3a42","#2a2a30","#33333a");
 const s=P(x+1.3,y+.56,8.5);if(on&&(t>>1)%2)px(c,s[0]-3,s[1],6,1,"#7fb6e8")}
function chair(c,x,y){box(c,x,y,.8,.8,2.5,2,"#3a3d4a","#2a2c36","#32343f");box(c,x,y-.05,.8,.15,5,4,"#2e3140","#262833","#2a2c36")}
function person(c,x,y,e,t,i){const h=hs(e.id||e.name),[bx,by]=P(x,y,7),sh=ROLE[e.role]||"#667",skin="#f0c9a0",hair=HAIR[h%HAIR.length],a=(t+i)%2;
 px(c,bx-5,by-6,10,3,sh);px(c,bx-3,by-6,6,6,sh);px(c,bx-4,by-5+a,2,4,sh);px(c,bx+2,by-5+(1-a),2,4,sh);px(c,bx-4,by-1+a,2,1,skin);px(c,bx+2,by-1+(1-a),2,1,skin);
 px(c,bx-3,by-11,6,5,skin);px(c,bx-3,by-12,6,2,hair);px(c,bx-4,by-11,1,3,hair);px(c,bx+3,by-11,1,3,hair);
 px(c,bx-2,by-9,1,1,"#222");px(c,bx+1,by-9,1,1,"#222");if(h%3===0){px(c,bx-3,by-10,3,1,"#222");px(c,bx,by-10,3,1,"#222")}
 if((t+i*3)%16<7){px(c,bx+5,by-18,10,6,"#fff");px(c,bx+4,by-13,2,1,"#fff");[0,3,6].forEach(k=>px(c,bx+7+k,by-16,1,1,"#889"))}}
function plant(c,x,y){box(c,x,y,.6,.6,4,0,"#a8553a","#80402b","#93492f");box(c,x-.05,y-.05,.7,.7,8,4,"#3f9a45","#2f7a36","#37873d")}
// 직원 최대 6명까지 자리에 앉는다
export function paint(cv,staff,t){const c=cv.getContext("2d");c.imageSmoothingEnabled=false;c.fillStyle="#3a3633";c.fillRect(0,0,OW,OH);
 room(c,t);const items=[],SL=[];for(const r of [0.9,3.4,5.9])for(const cx of [0.8,4.2])SL.push([cx,r]);
 SL.forEach(([dx,dy],i)=>{const e=staff[i],cx=dx+1.3-.4,cy=dy-.8;
  items.push([cx+cy,()=>{chair(c,cx,cy);if(e)person(c,cx+.4,cy+.4,e,t,i)}]);
  items.push([dx+1.3+dy+.5+.4,()=>desk(c,dx,dy,!!e,t)])});
 items.push([7.5+.4,()=>plant(c,7.1,.3)]);items.push([14,()=>box(c,7,6.6,.7,.7,6,0,"#e8f1f6","#b8c8d2","#cfdde5")]);
 items.sort((a,b)=>a[0]-b[0]).forEach(it=>it[1]())}
