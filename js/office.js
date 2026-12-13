// 사무실 도트 뷰: 직원이 자리에 앉아 일하는 모습을 작은 캔버스에 그려 확대해서 보여준다 (인물은 assets/office/chars.png 스프라이트)
// 직원이 7명 이상이면 방이 한 줄 더 길어진다 (최대 8명)
let OX=102,OY=50,D=8;const WH=44,P=(x,y,z=0)=>[OX+(x-y)*12,OY+(x+y)*6-z];
export const officeSize=n=>{const d=n>6?11:8;return{d,w:(8+d)*12+16,h:OY+(8+d)*6+6}};
const SPR=new Image();SPR.src="assets/office/chars.png?v=1797159686";
const ROLE={고객응대:"#3f9d78",매니저:"#34457d",MD:"#d3a528",물류:"#bd6a22",마케팅:"#d4558a"};
export const roleColor=r=>ROLE[r]||"#667";
const HAIR=["#2a2118","#4b3322","#8a5a2b","#1d1d28","#9a9a9a","#6b3a2a"],SKIN=["#f3cfa9","#e6b58c","#c98f64","#93603f"];
const hs=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgb=a=>"#"+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
const sh=(h,f)=>rgb(hx(h).map(v=>v*f));
function poly(c,pts,col){c.fillStyle=col;const ys=pts.map(p=>p[1]);for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){const yy=y+.5,xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yy&&b[1]>yy)||(b[1]<=yy&&a[1]>yy))xs.push(a[0]+(yy-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((p,q)=>p-q);for(let i=0;i+1<xs.length;i+=2){const x0=Math.round(xs[i]),x1=Math.round(xs[i+1]);if(x1>x0)c.fillRect(x0,y,x1-x0,1)}}}
function line(c,a,b,col){c.fillStyle=col;let x0=Math.round(a[0]),y0=Math.round(a[1]);const x1=Math.round(b[0]),y1=Math.round(b[1]),dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){c.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
const px=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
function box(c,x,y,w,d,h,z0,col,o=1){const z1=z0+h,L=sh(col,.7),R=sh(col,.86),T=sh(col,1.12),K=sh(col,.42);
 poly(c,[P(x,y+d,z0),P(x+w,y+d,z0),P(x+w,y+d,z1),P(x,y+d,z1)],L);
 poly(c,[P(x+w,y,z0),P(x+w,y+d,z0),P(x+w,y+d,z1),P(x+w,y,z1)],R);
 poly(c,[P(x,y,z1),P(x+w,y,z1),P(x+w,y+d,z1),P(x,y+d,z1)],T);
 if(o){line(c,P(x,y+d,z1),P(x+w,y+d,z1),sh(col,1.3));line(c,P(x+w,y,z1),P(x+w,y+d,z1),sh(col,1.25));
  const a=[P(x,y+d,z0),P(x+w,y+d,z0),P(x+w,y,z0)],b=[P(x,y+d,z1),P(x+w,y+d,z1),P(x+w,y,z1)];
  line(c,a[0],a[1],K);line(c,a[1],a[2],K);line(c,a[0],b[0],K);line(c,a[1],b[1],K);line(c,a[2],b[2],K);line(c,b[0],P(x,y,z1),K);line(c,b[2],P(x,y,z1),K)}}
function shadow(c,x,y,w,d){const mx=v=>Math.max(0,Math.min(8,v)),my=v=>Math.max(0,Math.min(D,v));c.globalAlpha=.2;poly(c,[P(mx(x-.1),my(y+.1)),P(mx(x+w+.25),my(y+.1)),P(mx(x+w+.25),my(y+d+.25)),P(mx(x-.1),my(y+d+.25))],"#000");c.globalAlpha=1}
function room(c,t){
 for(let i=0;i<8;i++)for(let j=0;j<D;j++){const v=hs(i*9+j)%3,col=["#b27a42","#a8703a","#bd8450"][(v+(i>>1))%3];poly(c,[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],col);
  line(c,P(i,j),P(i+1,j),"#8e5c2e");if(v===0)line(c,P(i+.5,j+.3),P(i+.5,j+.8),"#9b6633")}
 // 왼쪽 벽돌벽
 poly(c,[P(0,0),P(0,D),P(0,D,WH),P(0,0,WH)],"#a95f45");
 for(let r=0;r<14;r++){const z=r*3,o=r%2?.5:0;for(let j=-1;j<D;j++){const y0=Math.max(0,j+o),y1=Math.min(D,j+o+1);if(y1<=y0)continue;const v=hs(r*13+j)%4,col=["#b36549","#a65a40","#bc6e52","#a05540"][v];poly(c,[P(0,y0,z),P(0,y1,z),P(0,y1,z+3),P(0,y0,z+3)],col);line(c,P(0,y0,z+3),P(0,y1,z+3),"#7f4636");const a=P(0,y1,z);px(c,a[0]-1,a[1]-3,1,3,"#7f4636")}}
 poly(c,[P(0,0,0),P(0,D,0),P(0,D,5),P(0,0,5)],"#6f4a3a");line(c,P(0,0,5),P(0,D,5),"#8b6350");
 // 오른쪽 크림색 벽
 poly(c,[P(0,0),P(8,0),P(8,0,WH),P(0,0,WH)],"#e8dcc0");
 poly(c,[P(0,0,0),P(8,0,0),P(8,0,14),P(0,0,14)],"#ddcdaa");line(c,P(0,0,14),P(8,0,14),"#c9b78e");line(c,P(0,0,15),P(8,0,15),"#f5ecd6");
 poly(c,[P(0,0,0),P(8,0,0),P(8,0,5),P(0,0,5)],"#7a5a3c");line(c,P(0,0,5),P(8,0,5),"#957250");
 poly(c,[P(0,0,WH-3),P(8,0,WH-3),P(8,0,WH),P(0,0,WH)],"#f3ead2");
 poly(c,[P(0,0,WH),P(0,D,WH),P(0,D+.25,WH),P(0,.25,WH)],"#f0dcc4");
 poly(c,[P(0,D,0),P(0,D,WH),P(0,D+.25,WH),P(0,D+.25,0)],"#d8c4a0");
 poly(c,[P(8,0,0),P(8,0,WH),P(8.25,0,WH),P(8.25,0,0)],"#d8c4a0");
 // 창문 + 햇빛
 const win=(y0,y1)=>{const z0=14,z1=36;poly(c,[P(0,y0,z0),P(0,y1,z0),P(0,y1,z1),P(0,y0,z1)],"#7fb4d6");poly(c,[P(0,y0,z0),P(0,y1,z0),P(0,y1,z0+8),P(0,y0,z0+8)],"#7ea46b");poly(c,[P(0,y0,z0+8),P(0,y1,z0+8),P(0,y1,z0+13),P(0,y0,z0+13)],"#a7d0e8");
  poly(c,[P(0,y0+.15,z1-5),P(0,y1-.15,z1-5),P(0,y1-.15,z1-1),P(0,y0+.15,z1-1)],"#d8ecf6");
  const m=(y0+y1)/2;line(c,P(0,m,z0),P(0,m,z1),"#6b4226");line(c,P(0,y0,(z0+z1)/2),P(0,y1,(z0+z1)/2),"#6b4226");
  for(const [a,b] of [[y0,y0+.14],[y1-.14,y1]])poly(c,[P(0,a,z0),P(0,b,z0),P(0,b,z1),P(0,a,z1)],"#6b4226");
  poly(c,[P(0,y0,z1),P(0,y1,z1),P(0,y1,z1-.8),P(0,y0,z1-.8)],"#6b4226");poly(c,[P(0,y0-.2,z0-1),P(0,y1+.2,z0-1),P(0,y1+.2,z0+1),P(0,y0-.2,z0+1)],"#d9c9a4");
  c.globalAlpha=.11;poly(c,[P(0,y0,z0),P(0,y1,z0),P(2.6,Math.min(D,y1+2.6)),P(2.6,Math.min(D,y0+2.6))],"#fff3b0");c.globalAlpha=1};
 win(.9,3.2);win(4.4,6.7);if(D>8)win(7.9,10.2);
 // 화이트보드
 const wb=(a,b,z0,z1)=>poly(c,[P(a,0,z0),P(b,0,z0),P(b,0,z1),P(a,0,z1)],"#fafafa");poly(c,[P(1.9,0,17),P(5.3,0,17),P(5.3,0,36),P(1.9,0,36)],"#aab2bd");wb(2.05,5.15,18.5,34.5);
 for(let k=0;k<4;k++)line(c,P(2.4,0,31-k*3),P(2.4+1.4+(k%2)*.8,0,31-k*3),k%2?"#4c7ad6":"#3a3a3a");
 for(const [yy,zz,col] of [[4.2,31,"#f4d35e"],[4.55,26,"#f08cae"],[3.6,22,"#8fd19e"]]){const a=P(yy,0,zz);px(c,a[0],a[1],5,5,col);px(c,a[0],a[1],5,1,sh(col,.8))}
 poly(c,[P(2.05,0,17),P(5.15,0,17),P(5.15,0,18.5),P(2.05,0,18.5)],"#8c95a1");for(const [yy,col] of [[2.4,"#d24d4d"],[2.8,"#3a6fd0"],[3.2,"#222"]]){const a=P(yy,0,17.6);px(c,a[0],a[1],4,2,col)}
 // 시계 (실제 시각)
 const ck=P(6.5,0,31);c.fillStyle="#2d3a4a";for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)if(a*a+b*b<=36)c.fillRect(ck[0]+a,ck[1]+b,1,1);c.fillStyle="#f8f8f2";for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++)if(a*a+b*b<=25)c.fillRect(ck[0]+a,ck[1]+b,1,1);
 const d=new Date(),ma=d.getMinutes()/60*6.283,ha=(d.getHours()%12+d.getMinutes()/60)/12*6.283;line(c,ck,[ck[0]+Math.sin(ma)*4,ck[1]-Math.cos(ma)*4],"#222");line(c,ck,[ck[0]+Math.sin(ha)*2.5,ck[1]-Math.cos(ha)*2.5],"#222");px(c,ck[0],ck[1],1,1,"#d33");
 // 액자
 poly(c,[P(7,0,22),P(7.9,0,22),P(7.9,0,30),P(7,0,30)],"#6b4226");poly(c,[P(7.1,0,23),P(7.8,0,23),P(7.8,0,29),P(7.1,0,29)],"#8ec5a1");const pa=P(7.3,0,24);px(c,pa[0],pa[1]-2,3,3,"#f6d96b");px(c,pa[0]+1,pa[1]+2,5,2,"#4f8f5f")}
function desk(c,x,y,e,t,i){shadow(c,x,y,2.8,1.1);const dz=11,W=2.8,D=1.1;
 box(c,x+.1,y+.1,.14,.14,dz-2,0,"#7d8590");box(c,x+.1,y+D-.24,.14,.14,dz-2,0,"#7d8590");
 box(c,x+W-.95,y+.05,.9,D-.1,dz-2,0,"#9aa1ab");
 for(const k of [0,1]){const a=P(x+W-.5,y+D-.05,dz-5.2-k*3.5),b=P(x+W-.5,y+D-.05,dz-5.2-k*3.5);px(c,a[0]-2,a[1]-3,5,1,"#566");px(c,a[0]-1,a[1]-2,3,1,"#d8d8d8")}
 box(c,x,y,W,D,2,dz-2,"#cf9a5c");
 // 윗면 나뭇결
 line(c,P(x+.2,y+.3,dz),P(x+1.3,y+.3,dz),"#bd8a4e");line(c,P(x+1.6,y+.75,dz),P(x+2.5,y+.75,dz),"#bd8a4e");
 const h=hs((e&&e.id)||("x"+i)),mon=!!e;
 // 키보드 / 마우스
 box(c,x+.55,y+.22,.95,.32,.6,dz,"#3a3d46",0);const k=P(x+.55,y+.3,dz+.6);for(let q=0;q<5;q++)px(c,k[0]+q*3+3,k[1]+1,2,1,"#8d92a0");
 box(c,x+1.75,y+.28,.2,.26,.6,dz,"#2f323a",0);
 // 모니터(뒷모습) + 받침
 box(c,x+1.55,y+.55,.5,.3,.6,dz,"#2a2c33",0);box(c,x+1.7,y+.62,.2,.16,5,dz,"#33353d",0);box(c,x+1.0,y+.7,1.3,.14,8.5,dz+4,"#24262d");
 if(mon){const g=P(x+1.65,y+.84,dz+9);c.globalAlpha=.55;px(c,g[0]-1,g[1]-2,4,1,"#7fb6e8");c.globalAlpha=1;if((t>>2)%2)px(c,P(x+1.0,y+.7,dz+12)[0]+1,P(x+1.0,y+.7,dz+12)[1]+1,3,1,"#4ab9ff")}
 // 소품(직원마다 다름)
 const it=h%4;if(it===0){const m=P(x+2.3,y+.3,dz);px(c,m[0]-2,m[1]-5,5,5,"#f7f7f7");px(c,m[0]-2,m[1]-5,5,1,"#c9a064");px(c,m[0]+3,m[1]-4,1,3,"#f7f7f7");px(c,m[0]-2,m[1]-3,5,1,"#e5e5e5")}
 else if(it===1)box(c,x+.15,y+.35,.6,.5,3.5,dz,"#c9a064");
 else if(it===2){const p=P(x+2.3,y+.4,dz);px(c,p[0]-3,p[1]-3,6,3,"#fff");px(c,p[0]-3,p[1]-1,6,1,"#cfd3d8");px(c,p[0]-2,p[1]-5,6,3,"#f4f4f0")}
 else{const l=P(x+.3,y+.4,dz);line(c,[l[0],l[1]],[l[0]+3,l[1]-8],"#3a3a3a");line(c,[l[0]+3,l[1]-8],[l[0]+7,l[1]-9],"#3a3a3a");px(c,l[0]+6,l[1]-9,4,2,"#f2c94c");c.globalAlpha=.18;poly(c,[[l[0]+5,l[1]-7],[l[0]+13,l[1]-7],[l[0]+16,l[1]],[l[0]+2,l[1]]],"#fff2a0");c.globalAlpha=1}
 const sn=P(x+1.0,y+.85,dz);px(c,sn[0],sn[1]-1,3,3,"#f4d35e");px(c,sn[0]+3,sn[1],3,3,"#f08cae")}
function chair(c,x,y){const [cx,cy]=P(x+.45,y+.45,0);shadow(c,x,y,.9,.9);
 for(let k=0;k<5;k++){const a=k/5*6.283+.3,ex=cx+Math.cos(a)*7,ey=cy+Math.sin(a)*3.5;line(c,[cx,cy-3],[ex,ey-1],"#2a2c36");px(c,ex-1,ey-1,2,2,"#15161c")}
 px(c,cx-1,cy-9,2,6,"#3a3d4a");
 box(c,x+.05,y-.1,.8,.2,13,6,"#444a5c");
 box(c,x,y,.9,.9,2.5,6,"#4f566b")}
function person(c,x,y,e,t,i,mon){if(SPR.complete&&SPR.naturalWidth)return sprite(c,x,y,e,t,i);return person0(c,x,y,e,t,i,mon)}
// 첨부 디자인(10명)을 상체만 잘라 책상 뒤에 앉힌다. 손은 키보드 위에서 번갈아 움직인다
function sprite(c,x,y,e,t,i){const h=hs(e.id||e.name),k=h%10,[bx,by]=P(x,y,13),bob=(t%18<2)?1:0,low=(e.morale??70)<35,K="#2b1d17";
 c.drawImage(SPR,k*24,0,24,38,bx-12,by-38-bob,24,38);
 const hd=(t>>1)%2,kb=P(x-.3,y+.95,12.5);px(c,kb[0]-6+hd,kb[1]-1,3,2,"#e8c29c");px(c,kb[0]+3-hd,kb[1]-1,3,2,"#e8c29c");
 if(low)px(c,bx+6,by-35,1,3,"#7fc6f0");
 if((t+i*7)%40<14){const ox=bx+11,oy=by-48;px(c,ox,oy,16,9,K);px(c,ox+1,oy+1,14,7,"#fff");px(c,ox+1,oy+9,3,2,K);px(c,ox+2,oy+8,2,2,"#fff");
  if(low){px(c,ox+7,oy+2,2,3,"#d33");px(c,ox+7,oy+6,2,1,"#d33")}else{const q=((t>>2)+i)%3;for(let m=0;m<3;m++)px(c,ox+3+m*4,oy+4-(m===q?1:0),2,2,"#7a8190")}}}
function person0(c,x,y,e,t,i,mon){const h=hs(e.id||e.name),[bx,by]=P(x,y,8),shirt=ROLE[e.role]||"#667",skin=SKIN[h%4],hair=HAIR[(h>>3)%6],sty=(h>>6)%3,a=(t>>1+i%2)%2,bob=(t%18<2)?1:0,low=(e.morale??70)<35,K="#2b1d17";
 // 몸통
 px(c,bx-8,by-13,16,13,shirt);px(c,bx-9,by-12,1,11,sh(shirt,.7));px(c,bx+8,by-12,1,11,sh(shirt,.7));px(c,bx-8,by-14,16,1,sh(shirt,.7));px(c,bx-3,by-14,6,2,"#fff");px(c,bx-1,by-13,2,4,sh(shirt,.78));
 if(e.role==="매니저"){px(c,bx-1,by-12,2,8,"#a8323c")}
 px(c,bx-8,by-13,16,1,sh(shirt,1.15));
 // 팔 (키보드 치는 중)
 px(c,bx-11,by-12+a,4,9,shirt);px(c,bx-11,by-12+a,4,1,sh(shirt,1.15));px(c,bx-11,by-3+a,4,3,skin);
 px(c,bx+7,by-12+(1-a),4,9,shirt);px(c,bx+7,by-12+(1-a),4,1,sh(shirt,1.15));px(c,bx+7,by-3+(1-a),4,3,skin);
 // 목 + 머리
 px(c,bx-2,by-16,4,3,sh(skin,.85));
 const hy=by-27-bob;px(c,bx-6,hy-1,12,13,K);px(c,bx-5,hy,10,11,skin);px(c,bx-5,hy+9,10,2,sh(skin,.92));
 // 머리카락
 px(c,bx-6,hy-3,12,5,K);px(c,bx-5,hy-2,10,4,hair);px(c,bx-6,hy,2,6,hair);px(c,bx+4,hy,2,6,hair);
 if(sty===0){px(c,bx-5,hy+2,10,2,hair);px(c,bx-2,hy+2,3,1,sh(hair,1.4))}
 else if(sty===1){px(c,bx-7,hy+1,2,12,hair);px(c,bx+5,hy+1,2,12,hair);px(c,bx-5,hy+2,10,2,hair)}
 else{px(c,bx-4,hy-5,2,3,hair);px(c,bx+1,hy-5,2,3,hair);px(c,bx-5,hy+2,10,1,hair)}
 px(c,bx-5,hy-2,4,1,sh(hair,1.5));
 // 얼굴
 const blink=(t+i*5)%24<1;
 for(const ex of [bx-3,bx+1]){if(blink)px(c,ex,hy+6,3,1,K);else{px(c,ex,hy+5,3,3,"#fff");px(c,ex+1,hy+5,2,3,K);px(c,ex+2,hy+5,1,1,"#fff")}}
 if(h%3===0){for(const ex of [bx-4,bx]){px(c,ex,hy+4,5,1,K);px(c,ex,hy+8,5,1,K);px(c,ex,hy+4,1,5,K);px(c,ex+4,hy+4,1,5,K)}px(c,bx+1,hy+6,1,1,K)}
 px(c,bx-4,hy+8,2,1,"#f19a8a");px(c,bx+3,hy+8,2,1,"#f19a8a");
 if(low){px(c,bx-1,hy+9,3,1,"#7b3a3a");px(c,bx+5,hy+1,1,2,"#7fc6f0")}else px(c,bx-1,hy+9,3,1,"#c46b5a");
 // 말풍선
 if((t+i*7)%40<14){const ox=bx+9,oy=by-42;px(c,ox,oy,16,9,K);px(c,ox+1,oy+1,14,7,"#fff");px(c,ox+1,oy+9,3,2,K);px(c,ox+2,oy+8,2,2,"#fff");
  if(low){px(c,ox+7,oy+2,2,3,"#d33");px(c,ox+7,oy+6,2,1,"#d33")}else{const q=((t>>2)+i)%3;for(let k=0;k<3;k++)px(c,ox+3+k*4,oy+4-(k===q?1:0),2,2,"#7a8190")}}}
function plant(c,x,y,t){shadow(c,x,y,.7,.7);box(c,x,y,.7,.7,7,0,"#b5593a");const [bx,by]=P(x+.35,y+.35,7),s=Math.round(Math.sin(t/9));
 const L=[[0,-12,5],[-7,-8,4],[7,-8,4],[-4,-16,4],[4,-16,4],[0,-20,3]];for(const [dx,dy,r] of L){const ox=bx+dx+(dy<-12?s:0),oy=by+dy;c.fillStyle="#2d6a35";for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(a*a+b*b<=r*r+1)c.fillRect(ox+a,oy+b,1,1);c.fillStyle="#46a14f";for(let a=-r+1;a<=r-1;a++)for(let b=-r+1;b<=r-2;b++)if(a*a+b*b<=(r-1)*(r-1))c.fillRect(ox+a,oy+b,1,1);px(c,ox-1,oy-2,2,1,"#7dce7f")}}
function cooler(c,x,y,t){shadow(c,x,y,.8,.8);box(c,x,y,.8,.8,15,0,"#e6edf2");box(c,x+.08,y+.08,.64,.64,12,15,"#9fd0ee",0);const b=P(x+.4,y+.4,18);for(let k=0;k<3;k++)px(c,b[0]-3+k*3,b[1]-((t+k*4)%10),1,1,"#e8f6ff");const tp=P(x+.8,y+.4,9);px(c,tp[0]-2,tp[1],2,2,"#3a7bd5");px(c,tp[0]+1,tp[1],2,2,"#d84a4a")}
function coffee(c,x,y,t){shadow(c,x,y,.45,1);box(c,x,y,.45,1,9,0,"#8a6a4a");const m=P(x+.2,y+.35,9);px(c,m[0]-4,m[1]-11,8,11,"#2a2a30");px(c,m[0]-4,m[1]-11,8,2,"#44444c");px(c,m[0]+1,m[1]-8,2,2,(t>>2)%2?"#e24a3a":"#7a2a24");px(c,m[0]-3,m[1]-5,4,5,"#e8d9c6");px(c,m[0]-3,m[1]-5,4,1,"#a8672a");
 const g=P(x+.2,y+.85,9);px(c,g[0]-2,g[1]-5,4,5,"#f3efe4");px(c,g[0]-2,g[1]-5,4,1,"#c9b997");
 c.globalAlpha=.55;for(let k=0;k<3;k++){const o=(t+k*4)%12;px(c,m[0]-2+Math.round(Math.sin((t+k*3)/3)),m[1]-13-o,1,2,"#fff")}c.globalAlpha=1}
function bin(c,x,y){shadow(c,x,y,.6,.6);box(c,x,y,.6,.6,8,0,"#2f9a63");const a=P(x+.6,y+.3,4);px(c,a[0]-4,a[1]-1,3,3,"#dff7e8");px(c,a[0]-3,a[1],1,1,"#2f9a63")}
export function paint(cv,staff,t){const z=officeSize(staff.length);D=z.d;OX=D*12+8;if(cv.width!==z.w||cv.height!==z.h){cv.width=z.w;cv.height=z.h}
 const c=cv.getContext("2d");c.imageSmoothingEnabled=false;c.fillStyle="#2f2c2a";c.fillRect(0,0,z.w,z.h);
 room(c,t);const items=[],SL=[],rows=D>8?4:3;for(let r=0;r<rows;r++)for(const cx of [.5,4.4])SL.push([cx,1+2.5*r]);
 SL.forEach(([dx,dy],i)=>{const e=staff[i],cx=dx+1.0,cy=dy-.8;
  items.push([cx+cy-.2,()=>{chair(c,cx,cy);if(e)person(c,cx+.45,cy+.45,e,t,i)}]);
  items.push([dx+1.4+dy+.6,()=>desk(c,dx,dy,e,t,i)])});
 items.push([7.2+.3+.35,()=>plant(c,7.1,.3,t)]);items.push([.8+D-.9+.8,()=>cooler(c,.3,D-.9,t)]);items.push([.4+2.9+1,()=>coffee(c,.03,2.35,t)]);items.push([7.1+.7+.4,()=>bin(c,7.2,1.9)]);
 items.sort((a,b)=>a[0]-b[0]).forEach(it=>it[1]())}
