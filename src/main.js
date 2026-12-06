import * as THREE from 'three';
import './style.css';
import './rkp3d.js';
import './lfr3d.js';

document.getElementById('copy').addEventListener('click',function(){const b=this,m=document.getElementById('mail');
 const done=()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy email',1600)};
 const sel=()=>{const r=document.createRange();r.selectNodeContents(m);const s=getSelection();s.removeAllRanges();s.addRange(r)};
 try{navigator.clipboard.writeText(m.textContent).then(done,sel)}catch(e){sel()}});

(async function(){
const root=document.documentElement,cv=document.getElementById('gl');
if(!window.GenesisRKP||!window.GenesisLFR){root.classList.add('nogl');return}
const T=THREE;let renderer;
try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){root.classList.add('nogl');return}
try{await Promise.race([document.fonts.load('800 100px Archivo'),new Promise(r=>setTimeout(r,1800))])}catch(e){}

const C=h=>new T.Color(h).convertSRGBToLinear(),V=(x,y,z)=>new T.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t,bell=x=>Math.exp(-x*x*4);
const small=Math.min(screen.width,screen.height)<700;
renderer.setClearColor(0x0D0520);renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,140);
const add=(m,p)=>{(p||scene).add(m);return m};
const std=(hex,o={})=>new T.MeshStandardMaterial({color:C(hex),roughness:.6,...o});
const flat=(hex,o={})=>new T.MeshBasicMaterial({color:C(hex),toneMapped:false,...o});
const box=(w,h,d,m,x,y,z,p)=>{const b=add(new T.Mesh(new T.BoxGeometry(w,h,d),m),p);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b};
const setCam=(p,t,f)=>{cam.fov=f;cam.position.set(p[0],p[1],p[2]);cam.lookAt(t[0],t[1],t[2]);cam.updateProjectionMatrix();cam.updateMatrixWorld()};

// ---- dithered stage: sky and floor quantised to a five-colour ramp with an ordered dither
const BAYER=`float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
uniform vec3 c[5];uniform float px;
vec3 ramp(float v){float t=clamp(v,0.,.999)*4.+b8(gl_FragCoord.xy/px);if(t<1.)return c[0];if(t<2.)return c[1];if(t<3.)return c[2];if(t<4.)return c[3];return c[4];}`;
const U={c:{value:[0,1,2,3,4].map(()=>new T.Color())},px:{value:3}};
const sky=add(new T.Mesh(new T.SphereGeometry(70,16,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,
 uniforms:{c:U.c,px:U.px,res:{value:new T.Vector2(1,1)},halo:{value:new T.Vector2(.5,.55)},hs:{value:.6},hy:{value:.4}},
 vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:BAYER+`uniform vec2 res;uniform vec2 halo;uniform float hs;uniform float hy;
 void main(){vec2 uv=gl_FragCoord.xy/res;vec2 q=(uv-halo)*vec2(min(res.x/res.y,1.),min(res.y/res.x,1.)*1.);float v=.07+hs*exp(-dot(q,q)/.09)+.3*exp(-abs(uv.y-hy)*7.);gl_FragColor=vec4(ramp(v),1.);}`})));
sky.renderOrder=-10;sky.frustumCulled=false;
const floorU={c:U.c,px:U.px,fc:{value:V(0,0,0)},fr:{value:2.6}};
const floor=add(new T.Mesh(new T.PlaneGeometry(280,280),new T.ShaderMaterial({uniforms:floorU,extensions:{derivatives:true},
 vertexShader:`varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:BAYER+`uniform vec3 fc;uniform float fr;varying vec3 wp;
 void main(){float d=length(wp.xz-fc.xz);float v=.09+.6*exp(-d*d/(fr*fr));float cd=length(wp-cameraPosition);
 vec2 gq=wp.xz/.6;vec2 g=abs(fract(gq-.5)-.5)/fwidth(gq);float ln=1.-min(min(g.x,g.y),1.);v+=ln*.1*(1.-smoothstep(2.5,13.,cd));
 v=mix(v,.37,smoothstep(8.,34.,cd));gl_FragColor=vec4(ramp(v),1.);}`})));
floor.rotation.x=-Math.PI/2;floor.renderOrder=-9;
const shadow=add(new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({color:0x04010c,opacity:.5})));shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;shadow.receiveShadow=true;

// ---- light
{const es=new T.Scene(),bx=(w,h,d,x,y,z,r,g,b)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide}));m.position.set(x,y,z);es.add(m)};
 bx(30,16,30,0,6,0,.05,.02,.12);bx(9,.2,7,0,9,2,5,4.6,5.4);bx(.2,6,10,-9,4,0,1.4,.6,3.2);bx(.2,5,6,9,3,3,2.4,.9,2.2);bx(8,4,.2,0,4,11,1.3,1.2,1.5);bx(8,.2,8,0,-.5,0,.25,.1,.5);
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}
add(new T.HemisphereLight(C('#CFC2FF'),C('#1A0B36'),.5));
const key=add(new T.DirectionalLight(C('#FFF1E0'),1.25));key.position.set(2.6,5.5,5);key.castShadow=true;
key.shadow.mapSize.set(small?1024:2048,small?1024:2048);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:26});key.shadow.bias=-.0004;key.shadow.radius=5;
add(new T.DirectionalLight(C('#8B5CF6'),2.4)).position.set(-3.5,3.5,-5);
add(new T.DirectionalLight(C('#E879F9'),1.0)).position.set(4.5,2.5,-3);

// ---- track
const MX=-.55,HX=.55,WZ=.55;
const lineMat=flat('#F3EEFF',{side:T.DoubleSide});
const ribbon=(pts,w,closed)=>{const cu=new T.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])),!!closed),N=600,sp=cu.getSpacedPoints(N),pos=[],idx=[];
 sp.forEach((p,i)=>{const t=cu.getTangent(i/N),n=V(t.z,0,-t.x).normalize().multiplyScalar(w/2);pos.push(p.x-n.x,.003,p.z-n.z,p.x+n.x,.003,p.z+n.z);if(i){const a=i*2;idx.push(a-2,a-1,a,a-1,a+1,a)}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);add(new T.Mesh(g,lineMat));return{cu,sp,N}};
const main=ribbon([[-3.4,-11],[-1.7,-6],[.8,-2.4],[HX,.5],[.4,1.9],[.15,3.4],[.05,7],[0,14]],.048);
const loop=ribbon([[-3.4,-1.2],[-2.7,-3.6],[-.4,-4.9],[2.2,-4.4],[3.7,-2.6],[3.1,-.9],[1.7,-1.5],[-.2,-1.2],[-2.2,-.6]],.048,true);
const onTrack=z=>{let lo=0,hi=main.N;while(hi-lo>1){const m=(lo+hi)>>1;if(main.sp[m].z<z)lo=m;else hi=m}const t=main.cu.getTangent(lo/main.N);return{p:main.sp[lo],yaw:Math.atan2(t.x,t.z)}};
{const o=onTrack(3.0),g=add(new T.Group());g.position.copy(o.p);g.rotation.y=o.yaw;const dk=flat('#14082B');
 for(let i=0;i<8;i++)for(let j=0;j<2;j++)box(.07,.004,.07,(i+j)%2?lineMat:dk,(i-3.5)*.07,.005,(j-.5)*.07,g).castShadow=false}

// ---- set dressing: a university robotics lab
{const cg=new T.ConeGeometry(.075,.22,24),bg=new T.CylinderGeometry(.032,.047,.045,24),om=std('#FF8A3D',{roughness:.5}),wm=std('#F3EEFF'),dm=std('#1A0B36');
 [[.45,-1.9],[1.35,.0],[.1,2.7],[-1.4,2.55]].forEach(([x,z])=>{const g=add(new T.Group());g.position.set(x,0,z);
  box(.19,.02,.19,dm,0,.01,0,g);const c=add(new T.Mesh(cg,om),g);c.position.y=.13;c.castShadow=true;const b=add(new T.Mesh(bg,wm),g);b.position.y=.125});
 const pm=std('#14082B',{metalness:.6,roughness:.4}),glow=flat('#D8B4FE'),wood=std('#4A3878',{roughness:.8}),white=std('#EDE9FE',{roughness:.5}),vio=std('#6D28D9',{roughness:.5});
 const grp=(x,z,ry)=>{const g=add(new T.Group());g.position.set(x,0,z);g.rotation.y=ry;return g};
 const cyl=(r,h,m,x,y,z,p,rx=0,rz=0,seg=20)=>{const c=add(new T.Mesh(new T.CylinderGeometry(r,r,h,seg),m),p);c.position.set(x,y,z);c.rotation.set(rx,0,rz);c.castShadow=c.receiveShadow=true;return c};
 const screen=(cv,w,h,x,y,z,p,rx=0)=>{const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;const m=add(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false})),p);m.position.set(x,y,z);m.rotation.x=rx;return m};
 const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 [[-3.6,-1.6,.75],[3.7,-1.4,-.8]].forEach(([x,z,ry])=>{const g=grp(x,z,ry);cyl(.018,1.7,pm,0,.85,0,g);box(.5,.03,.5,pm,0,.015,0,g);box(.09,1.25,.05,pm,0,1.75,-.03,g);box(.045,1.15,.03,glow,0,1.75,.01,g).castShadow=false});
 // whiteboard with the team's working notes
 {const g=grp(-2.5,-4.4,.35),c=mkc(1024,640),w=c.getContext('2d');w.fillStyle='#F7F4FF';w.fillRect(0,0,1024,640);w.lineWidth=5;w.lineCap='round';
  w.strokeStyle=w.fillStyle='#D12B55';w.font='italic 600 42px "Segoe Print","Comic Sans MS",cursive';
  w.fillText('BTS7960 → wheels',60,84);w.fillText('12V  5–7A',650,96);w.fillText('buck  5V / 3A',640,300);
  w.strokeRect(70,130,210,110);w.fillText('IR x16',100,200);w.strokeRect(390,130,170,110);w.fillText('MCU',425,200);w.strokeRect(670,130,230,110);w.fillText('N20 x2',700,200);
  w.beginPath();w.moveTo(280,185);w.lineTo(390,185);w.moveTo(560,185);w.lineTo(670,185);w.stroke();
  w.strokeStyle=w.fillStyle='#2E1065';w.fillText('u = Kp·e + Ki∫e + Kd·de/dt',60,370);w.fillText('☐ Meshmerize    ☐ Shaastra',60,470);w.fillText('RoboCup@Home 2027',60,570);
  w.beginPath();w.moveTo(640,560);w.bezierCurveTo(700,400,830,620,950,440);w.stroke();w.beginPath();w.arc(640,560,12,0,7);w.fill();
  box(2.0,1.26,.04,pm,0,1.38,0,g);screen(c,1.9,1.16,0,1.38,.022,g);cyl(.02,1.0,pm,-.85,.5,0,g);cyl(.02,1.0,pm,.85,.5,0,g);box(.1,.03,.5,pm,-.85,.015,0,g);box(.1,.03,.5,pm,.85,.015,0,g);box(1.9,.03,.07,pm,0,.76,.05,g)}
 // workbench: laptop, oscilloscope, 3D printer, soldering station
 {const g=grp(2.35,-2.7,-.38);box(1.9,.05,.75,wood,0,.83,0,g);[[-.9,-.33],[.9,-.33],[-.9,.33],[.9,.33]].forEach(([x,z])=>box(.05,.8,.05,pm,x,.4,z,g));box(1.8,.03,.6,pm,0,.25,0,g);
  box(.34,.018,.24,pm,-.62,.865,.1,g);const lc=mkc(160,100),l=lc.getContext('2d');l.fillStyle='#1A0B36';l.fillRect(0,0,160,100);l.fillStyle='#A78BFA';for(let i=0;i<9;i++)l.fillRect(10+(i%3)*6,10+i*9,40+(i*37%70),4);
  const ls=add(new T.Group(),g);ls.position.set(-.62,.874,-.02);ls.rotation.x=-.3;box(.34,.23,.012,pm,0,.115,0,ls);screen(lc,.31,.2,0,.115,.008,ls);
  const sc=mkc(128,96),s=sc.getContext('2d');s.fillStyle='#06140E';s.fillRect(0,0,128,96);s.strokeStyle='#123524';for(let i=1;i<8;i++){s.beginPath();s.moveTo(i*16,0);s.lineTo(i*16,96);s.moveTo(0,i*12);s.lineTo(128,i*12);s.stroke()}
  s.strokeStyle='#2EE08A';s.lineWidth=2.5;s.beginPath();for(let x=0;x<=128;x+=2)s.lineTo(x,48-28*Math.sin(x/9)*Math.exp(-x/160));s.stroke();
  box(.32,.2,.2,white,-.12,.955,-.12,g);screen(sc,.17,.13,-.17,.965,-.018,g);[0,1,2].forEach(i=>cyl(.014,.02,pm,.0,.91+i*.045,-.015,g,Math.PI/2));
  const pr=add(new T.Group(),g);pr.position.set(.52,.855,-.05);box(.4,.04,.4,pm,0,.02,0,pr);[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]].forEach(([x,z])=>box(.022,.46,.022,pm,x,.27,z,pr));
  box(.4,.022,.022,pm,0,.5,-.18,pr);box(.4,.022,.022,pm,0,.5,.18,pr);box(.022,.022,.4,pm,-.18,.5,0,pr);box(.022,.022,.4,pm,.18,.5,0,pr);box(.28,.01,.28,white,0,.075,0,pr);box(.4,.02,.03,pm,0,.3,0,pr);box(.05,.06,.05,vio,.04,.28,.02,pr);
  cyl(.045,.11,vio,.02,.135,0,pr,0,0,6);cyl(.1,.055,om,0,.6,-.18,pr,Math.PI/2);cyl(.035,.06,pm,0,.6,-.18,pr,Math.PI/2);
  box(.12,.09,.14,pm,.86,.9,.2,g);cyl(.008,.2,white,.8,.93,.26,g,0,-.9,8);box(.16,.06,.11,vio,-.3,.885,.24,g);box(.16,.06,.11,om,-.12,.885,.24,g);
  cyl(.17,.03,pm,-.1,.5,.75,g);cyl(.02,.5,pm,-.1,.25,.75,g);cyl(.16,.02,pm,-.1,.01,.75,g)}
 // parts shelf at the back
 {const g=grp(.6,-5.9,0);[-1.15,1.15].forEach(x=>box(.05,1.9,.42,pm,x,.95,0,g));[0,1,2,3].forEach(i=>box(2.3,.03,.42,pm,0,.2+i*.52,0,g));
  const sp=[vio,om,white,std('#2EE08A'),vio,white];[0,1,2].forEach(r=>[0,1,2,3,4].forEach(k=>{const x=-.9+k*.45,y=.215+r*.52;if((r+k)%2)cyl(.13,.07,sp[(r*2+k)%6],x,y+.13,0,g,Math.PI/2);else box(.3,.2,.3,(r+k)%4?pm:vio,x,y+.1,0,g)}))}
 // tool chest
 {const g=grp(-3.4,-.3,.35);box(.62,.78,.44,vio,0,.47,0,g);[0,1,2,3].forEach(i=>{box(.56,.015,.01,pm,0,.2+i*.18,.225,g);box(.2,.02,.02,white,0,.27+i*.18,.23,g)});[[-.26,-.17],[.26,-.17],[-.26,.17],[.26,.17]].forEach(([x,z])=>cyl(.04,.04,pm,x,.04,z,g,0,Math.PI/2))}
 const cv=document.createElement('canvas');cv.width=2048;cv.height=512;const cx=cv.getContext('2d'),tmp=document.createElement('canvas');tmp.width=2048;tmp.height=512;const tx=tmp.getContext('2d');
 tx.fillStyle='#fff';tx.font='800 430px Archivo, Arial, sans-serif';tx.textAlign='center';tx.textBaseline='middle';tx.fillText('GENESIS',1024,275,2000);
 const d=tx.getImageData(0,0,2048,512).data,B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],q=8;cx.fillStyle='#3F1D8A';
 for(let y=0;y<512;y+=q)for(let x=0;x<2048;x+=q)if(d[((y+4)*2048+x+4)*4+3]>128&&(1.08-y/512*.95)>(B4[(y/q%4)*4+x/q%4]+.5)/16)cx.fillRect(x,y,q,q);
 const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.magFilter=T.NearestFilter;
 const m=add(new T.Mesh(new T.PlaneGeometry(10.4,2.6),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false})));m.position.set(0,2.35,-9);m.renderOrder=-8}



// ---- robots
const rk=GenesisRKP.build(T,{}),lf=GenesisLFR.build(T,{});
if(rk.materials&&rk.materials.face)rk.materials.face.envMapIntensity=.35;
add(rk.group);const lfw=add(new T.Group());lfw.add(lf.group);

const setPose=a=>rk.setPose({headPan:a[0],headTilt:a[1],L:{pitch:a[2],roll:a[3],elbow:a[4],wrist:a[5],jaw:a[6]},R:{pitch:a[7],roll:a[8],elbow:a[9],wrist:a[10],jaw:a[11]}});
const HELLO=[0,.05, 0,.12,0,0,0, 0,2.5,.6,0,.45],SHOW=[-.35,0, .5,0,.9,0,.45, 0,.15,0,0,0];

// ---- blocks
const BW=.36,BH=.2,BD=.18,GAP=.004,BV=.012;
const TONES=['#3B1A7A','#4C1D95','#5B21B6','#C4B5FD'];
const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
const baseGeo=new T.ExtrudeGeometry(rr(BW-GAP-2*BV,BH-GAP-2*BV,.014),{depth:BD-2*BV,bevelEnabled:true,bevelSize:BV,bevelThickness:BV,bevelSegments:2,curveSegments:3});baseGeo.translate(0,0,-(BD-2*BV)/2);
const plainMat=['#4C1D95','#C4B5FD','#FF8A3D','#2EE08A'].map(h=>std(h,{roughness:.62,envMapIntensity:.7}));
const plain=(tone,x,y,z,ry=0,p)=>{const m=add(new T.Mesh(baseGeo,plainMat[tone]),p);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;return m};
{const g=add(new T.Group());g.position.set(-2.1,0,-.55);g.rotation.y=.3;box(.82,.06,.46,std('#2A1454',{roughness:.8}),0,.03,0,g);
 for(let j=0;j<3;j++)for(let i=0;i<2;i++)for(let l=0;l<2;l++)if(!(j==2&&i+l==2))plain(0,(i-.5)*BW,.06+BH/2+j*BH,(l-.5)*BD,0,g)}
const PXS=[1.0,1.8,2.6],PN=[12,10,12],people=[];
PXS.forEach((x,s)=>{for(let i=0;i<PN[s];i++){const m=plain(s+1,x+(i%2?.185:-.185),BH/2+Math.floor(i/2)*BH,1.25);m.visible=false;people.push(m)}});
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

let W=1,H=1,aspect=1,wall=null;
const heroCam=()=>{const port=aspect<1,D=Math.max(3.05,1.9/(.536*aspect));return{D,py:port?1.75:.95,ty:port?1.55:.68}};
function buildWall(){
 if(wall){wall.bricks.forEach(b=>{scene.remove(b.m);b.m.geometry.dispose()});wall.tex.dispose();wall.mat.dispose()}
 const hc=heroCam();setCam([0,hc.py,WZ+hc.D],[0,hc.ty,0],30);
 const ray=(sx,sy)=>{const v=V(sx,sy,.5).unproject(cam).sub(cam.position);return cam.position.clone().addScaledVector(v,(WZ+BD/2-cam.position.z)/v.z)};
 const a=ray(-1,-1),b=ray(1,1),x0=a.x,x1=b.x,y1=b.y,rows=Math.ceil((y1+.3)/BH),xa=x0-.5,xb=x1+.5;
 const tx0=x0-.2,tw=x1-x0+.4,th=rows*BH,PX=Math.min(930,4096/tw,4000/th),CW=Math.ceil(tw*PX),CHH=Math.ceil(th*PX),CH=CHH+64;
 const c=document.createElement('canvas');c.width=CW;c.height=CH;const cx=c.getContext('2d');cx.fillStyle='#14082B';cx.fillRect(0,0,CW,CH);
 TONES.forEach((t,i)=>{cx.fillStyle=t;cx.fillRect(i*64,CHH,64,64)});
 // the sentence, sized to the part of the wall this screen can see
 const LINES=aspect<1?['We are not only','building the next','generation of','humanoid robots']:['We are not only building','the next generation','of humanoid robots'];cx.font='800 100px Archivo, Arial, sans-serif';
 const em=Math.max(...LINES.map(l=>cx.measureText(l).width))/100,fs=Math.min((x1-x0)*.84/em,.2),lh=fs*1.3,bh=lh*LINES.length;
 let cy=(Math.max(a.y,0)+y1)/2+.06;if(aspect<1)cy=Math.max(cy,1.62+bh/2);const ytop=cy+bh/2,tlx=x0+(x1-x0)*.08;
 const bricks=[];
 for(let r=0;r<rows;r++){const off=r%2?0:-BW/2;for(let k=Math.floor((xa-off)/BW);k*BW+off<xb;k++){const bx0=k*BW+off,y0=r*BH,hy=y0+BH/2;
  const inText=hy>ytop-bh-.12&&hy<ytop+.12;bricks.push({r,x0:bx0,y0,hx:bx0+BW/2,hy,tone:!inText&&((r*7+k*13+700)%9==0)?3:(r*2+k*3+300)%3})}}
 bricks.forEach(q=>{const x=(q.x0-tx0)*PX,y=(th-q.y0-BH)*PX,w=BW*PX,h=BH*PX;cx.fillStyle=TONES[q.tone];cx.fillRect(x,y,w,h);
  cx.fillStyle='rgba(255,255,255,.09)';cx.fillRect(x,y,w,h*.08);cx.fillStyle='rgba(0,0,0,.16)';cx.fillRect(x,y+h*.9,w,h*.1)});
 {let s=9;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<20000;i++){cx.fillStyle=R()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';cx.fillRect(R()*CW,R()*CHH,2+R()*3,2+R()*3)}}
 cx.fillStyle='#FBF9FF';cx.font='800 '+(fs*PX)+'px Archivo, Arial, sans-serif';cx.textBaseline='alphabetic';
 LINES.forEach((l,i)=>cx.fillText(l,(tlx-tx0)*PX,(th-(ytop-fs*.95-i*lh))*PX));
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map:tex,roughness:.62,envMapIntensity:.7});
 // order of laying: course by course, back and forth; the block in front of RKP's face goes in last
 const R=rng(7),fp=V(MX,1.326,.08).project(cam);let gap=null,gd=1e9;
 bricks.forEach(q=>{const g=baseGeo.clone(),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,su=(q.tone*64+32)/CW,sv=1-(CHH+32)/CH;
  for(let i=0;i<p.count;i++){if(n.getZ(i)>.2)uv.setXY(i,(p.getX(i)+q.hx-tx0)/tw,1-(th-p.getY(i)-q.hy)*PX/CH);else uv.setXY(i,su,sv)}
  q.m=add(new T.Mesh(g,mat));q.m.castShadow=q.m.receiveShadow=true;q.m.visible=false;
  const pp=V(q.hx,q.hy,WZ+BD/2).project(cam),e=Math.hypot((pp.x-fp.x)*aspect,pp.y-fp.y);if(e<gd){gd=e;gap=q}
  const dx=q.hx-HX,d=Math.hypot(dx,q.hy-.1);q.hit=q.r<3&&Math.abs(dx)<.42;q.delay=q.hit?0:d*.2;
  q.v=q.hit?[dx*3+(R()-.5)*1.2,1+R()*1.6,2.4+R()*2.2]:[(R()-.5)*.5,0,(R()<.6?1:-1)*(.3+R()*1.1)];
  q.w=[(R()-.5)*9,(R()-.5)*6,(R()-.5)*9];q.tl=(q.v[1]+Math.sqrt(q.v[1]*q.v[1]+19.6*(q.hy-.1)))/9.8;
  q.rest=[Math.round(q.w[0]*q.tl/(Math.PI/2))*Math.PI/2,q.w[1]*q.tl,Math.round(q.w[2]*q.tl/Math.PI)*Math.PI];
  q.keep=q.hit||R()<.07;q.spin=[(R()-.5)*3,(R()-.5)*3,(R()-.5)*2]});
 const order=bricks.filter(q=>q!==gap).sort((p,q)=>p.r-q.r||(p.r%2?q.hx-p.hx:p.hx-q.hx));order.forEach((q,i)=>q.i=i);
 wall={bricks,order,gap,tex,mat,aspect,x0,x1,hc};
}

// ---- timeline of the pinned opening
const PB0=.2,PB1=.56,PG=.585,PH=.74,FW=.035;
function wallState(p,rkx){const N=wall.order.length,f=(p-PB0)/(PB1-PB0),Tm=(p-PH)/.16*2.9;
 wall.bricks.forEach(q=>{const m=q.m;let l=q===wall.gap?(p-PG)/.03:(f-q.i/N*(1-FW))/FW;
  if(l<=0){m.visible=false;return}m.visible=true;q.s=1;
  if(l<1){const e=sm(l),k=1-e;m.position.set(lerp(rkx+.28,q.hx,e),lerp(.85,q.hy,e)+Math.sin(Math.PI*l)*.22,lerp(.18,WZ,e));m.rotation.set(q.spin[0]*k,q.spin[1]*k,q.spin[2]*k);return}
  const t=Tm-q.delay;if(t<=0){m.position.set(q.hx,q.hy,WZ);m.rotation.set(0,0,0);return}
  const tt=Math.min(t,q.tl),y=Math.max(.1,q.hy+q.v[1]*tt-4.9*tt*tt),k=sm(tt/q.tl);
  m.position.set(q.hx+q.v[0]*tt,y,WZ+q.v[2]*tt);m.rotation.set(lerp(q.w[0]*tt,q.rest[0],k*k),q.w[1]*tt,lerp(q.w[2]*tt,q.rest[2],k*k));
  q.s=q.keep?1:1-sm((t-q.tl-.2)/.45)})}
const RAMPS={hero:['#0D0520','#1A0B36','#2E1065','#5B21B6','#A78BFA'],violet:['#2E1065','#4C1D95','#6D28D9','#8B5CF6','#DDD6FE'],light:['#B9A6FF','#D6CCFF','#EAE4FF','#F6F3FF','#FFFFFF'],ask:['#3B1A7A','#5B21B6','#7C3AED','#A78BFA','#F3EEFF']};
const TH={};for(const k in RAMPS)TH[k]=RAMPS[k].flatMap(h=>{const c=new T.Color(h);return[c.r,c.g,c.b]});
const LW=C('#F3EEFF').toArray(),LD=C('#14082B').toArray();
const mix=(A,B,t)=>{const o={};for(const k in A)o[k]=A[k].map((v,i)=>lerp(v,B[k][i],t));return o};
const port=()=>aspect<1;
// a shot: camera (position, target, fov), theme, line colour, misc [halo, shadow, debris, people], rkp [x,z,ry,visible], lfr [x,z,ry,scale,visible], focus, pose
function heroShot(p){const hc=wall.hc,N=wall.order.length,f=clamp((p-PB0)/(PB1-PB0)),k=f*(N-1),i0=Math.floor(k),q0=wall.order[i0],q1=wall.order[Math.min(N-1,i0+1)];
 const follow=clamp(lerp(q0.hx,q1.hx,k-i0)-.3,Math.max(wall.x0+.35,-1.5),Math.min(wall.x1-.35,1.2));
 const rkx=lerp(MX,lerp(follow,MX,sm((f-.86)/.14)),sm(f/.05)),rkz=lerp(-2.7,0,sm((p-.035)/.125));
 wallState(p,rkx);
 const wv=bell((p-.17)/.03),bd=sm((p-PB0)/.02)*(1-sm((p-PB1)/.02)),af=sm((p-PH-.01)/.04);
 const pose=[-.5*af,.05-.42*(1-sm(p/.04))-.3*bd-.25*af, bd*(.75+.35*Math.sin(k*6.283)),.12*(1-bd),.3*bd,0,.5*bd, 0,.12+2.4*wv,.6*wv,0,.45*wv];
 const lz=p<PH?lerp(-3.3,.25,Math.pow(clamp((p-.64)/(PH-.64)),2)):lerp(.25,port()?.8:1.25,1-Math.pow(1-clamp((p-PH)/.16),2)),lo=onTrack(lz);
 const push=1.04-.04*sm(p/.6),s=sm((p-.8)/.15);
 const A={cp:[0,hc.py,WZ+hc.D*push],ct:[0,hc.ty,0],fov:[30]},B=port()?{cp:[0,2.7,WZ+hc.D*.9],ct:[0,.8,0],fov:[30]}:{cp:[1.0,1.75,5.0],ct:[.72,.22,.5],fov:[34]},c=mix(A,B,s);
 const fo=[lerp(rkx,lo.p.x,af),lerp(1.15,.2,af),lerp(0,lo.p.z,af)];
 return{...c,th:TH.hero,ln:LW,m:[.62,.5,1,0],rk:[rkx,rkz,lerp(1.0,0,sm((p-.01)/.07)),1],lf:[lo.p.x,lo.p.z,lo.yaw,4,1],fo,pose}}
const SECS=[
 {id:'rkp',shot(t,e){const P=port();return{cp:P?[MX+1.0,1.2,5.4]:[MX+1.5,1.0,3.05],ct:P?[MX,.22,0]:[MX+.93,.77,0],fov:[30],th:TH.violet,ln:LW,m:[.7,.5,0,0],rk:[MX,0,.15+t*.9,1],lf:[.4,3.6,0,4,0],fo:[MX,1.15,0],pose:SHOW}}},
 {id:'lfr',shot(t,e){const P=port(),o=onTrack(2.72).p,yaw=-.75+(t-.5)*1.3;return{cp:P?[o.x-.3,1.55,o.z+2.2]:[o.x-.72,.5,o.z+1.0],ct:P?[o.x,-.5,o.z]:[o.x-.36,.03,o.z],fov:[30],th:TH.light,ln:LD,m:[.5,.3,0,0],rk:[MX,0,1,0],lf:[o.x,o.z,yaw,3,1],fo:[o.x,.1,o.z],pose:SHOW}}},
 {id:'team',shot(t,e){const P=port();return{cp:P?[1.8,2.5,13.5]:[.3,1.55,6.6],ct:P?[1.8,.1,1.25]:[.75,.62,1.2],fov:[26],th:TH.hero,ln:LW,m:[.62,.5,0,clamp(e*2.2-1.1)],rk:[MX,-3,0,0],lf:[.4,3.6,0,3,0],fo:[1.8,.6,1.25],pose:HELLO}}},
 {id:'photos',shot(t,e){const P=port();return{cp:P?[1.8,2.5,13.5]:[.3,1.55,6.6],ct:P?[1.8,.1,1.25]:[.75,.62,1.2],fov:[26],th:TH.hero,ln:LW,m:[.3,.5,0,1],rk:[.95,-3,0,0],lf:[-.05,3,0,4,0],fo:[1.8,.6,1.25],pose:HELLO}}},
 {id:'partner',shot(t,e){const P=port();return{cp:P?[.5,1.35,6.6]:[0,1.1,4.4],ct:P?[.5,.05,0]:[0,.55,0],fov:[30],th:TH.ask,ln:LW,m:[.75,.5,0,0],rk:[.95,0,-.3,1],lf:[-.05,.15,.6,4,1],fo:[.6,1.0,0],pose:HELLO}}}
];


let lastZ=0;
function apply(S,time){
 setCam(S.cp,S.ct,S.fov[0]);
 S.th.forEach((v,i)=>{const c=U.c.value[i/3|0];if(i%3==0)c.r=v;else if(i%3==1)c.g=v;else c.b=v});
 lineMat.color.fromArray(S.ln);sky.material.uniforms.hs.value=S.m[0];shadow.material.opacity=S.m[1];
 rk.group.visible=S.rk[3]>.5;rk.group.position.set(S.rk[0],0,S.rk[1]);rk.group.rotation.y=S.rk[2];setPose(S.pose);
 lfw.visible=S.lf[4]>.5;lfw.position.set(S.lf[0],0,S.lf[1]);lfw.rotation.y=S.lf[2];lf.group.scale.setScalar(S.lf[3]);
 const dz=S.lf[1]-lastZ;lastZ=S.lf[1];lf.wheels.forEach(w=>w.rotation.x+=dz/(.016*S.lf[3]));
 wall.bricks.forEach(q=>{if(q.m.visible){const s=q.s*S.m[2];if(s<.02)q.m.visible=false;else q.m.scale.setScalar(s)}});
 const n=Math.round(S.m[3]*people.length),per=[0,0,0];people.forEach((m,i)=>{const g=i<12?0:i<22?1:2;m.visible=per[g]++<Math.ceil(n*PN[g]/34)});
 rk.status.material.emissiveIntensity=2.4+.6*Math.sin(time*2.2);
 const h=V(S.fo[0],S.fo[1],S.fo[2]).project(cam),hz=V(cam.position.x,0,cam.position.z-90).project(cam);
 sky.position.copy(cam.position);sky.material.uniforms.halo.value.set((h.x+1)/2,(h.y+1)/2);sky.material.uniforms.hy.value=(hz.y+1)/2;floorU.fc.value.set(S.fo[0],0,S.fo[2]);
 renderer.render(scene,cam)}

// the playhead: one unit per panel. It runs toward the panel in view at a fixed pace, so every scene
// change takes the same time however hard the page was flicked.
const HK=[0,.19,.62,1],DUR=[.9,1.1,1.3,.45,.45,.45,.4,.45],tls=[...document.querySelectorAll('.tl')],beats=[...document.querySelectorAll('.beat')];
let m=-1,target=0,hold=0,locked=false;const scroller=document.querySelector('main'),DWELL=[.35,.9,.6,.3,.3,.3,.2,0];
function compose(time){const h=clamp(m+1,0,3),i=Math.min(2,Math.floor(h));let S=heroShot(lerp(HK[i],HK[i+1],h-i));
 SECS.forEach((s,k)=>{const e=clamp(m-2-k);if(e>0)S=mix(S,s.shot(.5+.22*Math.sin(time*.5+k),e),sm(e))});
 apply(S,time);beats.forEach((el,k)=>el.classList.toggle('on',Math.abs(m-k)<.22));
 const o=clamp(2.5-Math.abs(m-5)*5);tls.forEach((el,k)=>{el.style.opacity=o;if(o>0){const v=V(PXS[k],0,1.6).project(cam);el.style.transform='translate('+((v.x+1)/2*W).toFixed(1)+'px,'+((1-v.y)/2*H+6).toFixed(1)+'px) translateX(-50%)'}})}
function seek(dt){let best=0,bd=1e9;beats.forEach((el,k)=>{const d=Math.abs(el.getBoundingClientRect().top);if(d<bd){bd=d;best=k}});target=best;
 const lock=bd<3&&(m!==target||performance.now()<hold);if(lock!==locked){locked=lock;scroller.style.overflowY=lock?'hidden':''}
 if(m===target)return;const dir=target>m?1:-1,seg=Math.max(0,Math.min(7,dir>0?Math.floor(m+1+1e-6):Math.ceil(m+1-1e-6)-1)),gap=Math.abs(target-m);
 m+=dir*dt/DUR[seg]*(dir<0?1.9:1)*(gap>1.15?1+(gap-1)*3:1);if((target-m)*dir<=0){m=target;hold=dt>1?0:performance.now()+DWELL[target]*1000}}

let rebuild=0;
function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const dpr=Math.min(window.devicePixelRatio||1,small?1.6:2);
 renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);W=w;H=h;aspect=w/h;cam.aspect=aspect;sky.material.uniforms.res.value.set(w*dpr,h*dpr);U.px.value=Math.max(2,Math.round(1.6*dpr));
 if(!wall)buildWall();else if(Math.abs(aspect-wall.aspect)/wall.aspect>.04){clearTimeout(rebuild);rebuild=setTimeout(()=>{buildWall();dirty=true},200)}
 dirty=true}
const still=matchMedia('(prefers-reduced-motion: reduce)');let dirty=true,prev=0;
resize();addEventListener('resize',resize);
function tick(ms){requestAnimationFrame(tick);if(document.hidden){prev=ms;return}
 const dt=Math.min(.05,(ms-prev)/1000);prev=ms;seek(still.matches?1e3:dt);compose(still.matches?0:ms/1000)}
requestAnimationFrame(t=>{prev=t;seek(0);if(target>0)seek(1e3);tick(t);root.classList.add('ready')});
})();
