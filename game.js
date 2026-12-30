'use strict';
const T=THREE,$=s=>document.getElementById(s),v=(...p)=>new T.Vector3(...p),PI=Math.PI,TAU=PI*2,{sin,cos,abs,min,max,hypot,atan2,random:R}=Math,clamp=(a,l,h)=>min(h,max(l,a)),lerp=(a,b,t)=>a+(b-a)*t,ang=(a,b)=>atan2(sin(b-a),cos(b-a));
let seed=1229;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.045,560),canvas=$('view'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const mobile=matchMedia('(pointer:coarse)').matches;let W,H,portrait,night=false,clock=0,paused=false,title=true;
function resize(){W=innerWidth;H=innerHeight;portrait=W/H<.82;camera.aspect=W/H;renderer.setPixelRatio(min(mobile?1.5:1.8,devicePixelRatio||1,Math.sqrt(2250000/W/H)));renderer.setSize(W,H,false);camera.updateProjectionMatrix()}
resize();addEventListener('resize',resize);
function group(parent=scene,x=0,y=0,z=0){let m=new T.Group();m.position.set(x,y,z);parent.add(m);return m}
const materials=new Map(),geos={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,32,22),small:new T.SphereGeometry(1,14,10),cyl:new T.CylinderGeometry(1,1,1,18),plane:new T.PlaneGeometry(1,1)};
function mat(c){if(c.isMaterial)return c;if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}));return materials.get(c)}
function mesh(p,geo,m,x=0,y=0,z=0,w=1,h=1,d=1){let a=new T.Mesh(geo,mat(m));a.position.set(x,y,z);a.scale.set(w,h,d);a.castShadow=a.receiveShadow=true;p.add(a);return a}
const box=(p,c,x,y,z,w,h,d)=>mesh(p,geos.box,c,x,y,z,w,h,d),ball=(p,c,x,y,z,w,h,d,lo=false)=>mesh(p,lo?geos.small:geos.ball,c,x,y,z,w,h,d),cyl=(p,c,x,y,z,r,h)=>mesh(p,geos.cyl,c,x,y,z,r,h,r);
function beam(p,c,a,b,r,s=r,n=12){let l=b.clone().sub(a),h=l.length(),q=mesh(p,new T.CylinderGeometry(s,r,h,n),c,...a.clone().lerp(b,.5).toArray());q.quaternion.setFromUnitVectors(v(0,1,0),l.normalize());return q}
function tex(w,h,fn){let el=document.createElement('canvas');el.width=w;el.height=h;let g=el.getContext('2d');fn(g,w,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const lit=c=>new T.MeshBasicMaterial({color:c}),gold=lit(0xffc75e),white=lit(0xfff4dd),rubber=0x18212a;
let sky=new T.Mesh(new T.SphereGeometry(430,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},t:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 d;uniform float night,t;
float hash(vec2 x){x=fract(x*vec2(127.13,311.7));x+=dot(x,x+31.63);return fract(x.x*x.y);}
float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 r=normalize(d);float y=max(.0,r.y);vec3 sun=normalize(vec3(.86,1.65,-1.));float k=max(0.,dot(sun,r));vec3 c=mix(vec3(.90,.937,.972),vec3(.065,.447,.82),pow(y,.54));vec2 uv=r.xz/(y+.095)*2.3+vec2(t*.006,0.);float a=n(uv)*.54+n(uv*2.)*.26+n(uv*4.3)*.14+n(uv*8.)*.06;c=mix(c,vec3(.976,.968,.94),smoothstep(.49,.72,a)*smoothstep(.0,.21,y)*.92);c+=vec3(.22,.15,.09)*pow(k,15.);c=mix(c,vec3(.025,.07,.15)+vec3(.17,.19,.23)*pow(1.-y,5.)+.065*a,night);c+=vec3(1.,.9,.7)*(pow(k,340.)*.43+smoothstep(.99952,.99963,k));gl_FragColor=vec4(c,1.);}`}));
scene.add(sky);scene.fog=new T.FogExp2(0xd0e0e9,.0046);
let sun=new T.DirectionalLight(0xffe8cc,2.01),ambient=new T.HemisphereLight(0xfff9ee,0xb7b1aa,1.32),rim=new T.DirectionalLight(0xfff0c8,0.72);rim.position.set(-8,7,12);scene.add(sun,sun.target,ambient,rim);
sun.castShadow=true;sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:170});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.026;sun.shadow.bias=-.00016;
const contact=new T.MeshBasicMaterial({map:tex(128,128,g=>{let grad=g.createRadialGradient(64,64,0,64,64,63);grad.addColorStop(0,'#151010ac');grad.addColorStop(.55,'#23170e55');grad.addColorStop(1,'#251c1400');g.fillStyle=grad;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false});
function shade(p,w,d){let a=mesh(p,geos.plane,contact,0,.017,0,w,d,1);a.rotation.x=-PI/2;a.castShadow=a.receiveShadow=false;return a}
let player=group(),body=group(player),head=group(body),feet=[],arms=[],blink=[],heel=shade(player,1.9,1.32);
const yellow=new T.MeshStandardMaterial({color:0xffbc14,roughness:.73}),brown=0x77502b,cream=0xffdda0;
function profile(p,rows,col,patch=false){
const spline=new T.CatmullRomCurve3(rows.map(a=>v(...a))),geo=new T.BufferGeometry(),pts=[],indices=[],colors=[];
let N=patch?128:40,M=patch?152:34;
for(let j=0;j<=M;j++){let r=spline.getPoint(j/M),y=r.x,rad=r.y,zc=r.z;
for(let i=0;i<=N;i++){
let u=i/N*TAU,x=rad*sin(u),z=zc+rad*cos(u)*(y<1.34?1.045:1);
pts.push(x,y,z);let q=new T.Color(col),factor=clamp((y-.12)*1.1,0,1);q.lerp(new T.Color(0xffd32d),factor*.38);
if(patch){let k=(x/.473)**2+((y-.996)/.36)**2;let blend=clamp((1.045-k)*14,0,1)*clamp((cos(u)-.19)*6,0,1);q.lerp(new T.Color(cream),blend)}
else q.lerp(new T.Color(brown),clamp((.229-y)*9,0,1));
colors.push(q.r,q.g,q.b);
if(i<N&&j<M){let a=j*(N+1)+i,b=a+N+1;indices.push(a,a+1,b,b,a+1,b+1)}
}}
geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return mesh(p,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide}))
}
profile(body,[[.485,.002,-.018],[.515,.207,-.008],[.60,.352,0],[.71,.441,.008],[.84,.492,.016],[.98,.5,.018],[1.115,.476,0],[1.25,.427,-.021],[1.39,.365,-.027],[1.51,.302,-.008],[1.62,.252,.04],[1.71,.225,.096],[1.775,.229,.135],[1.843,.243,.157],[1.925,.231,.16],[2.01,.19,.158],[2.068,.11,.154],[2.09,.002,.15]],0xffb211,true);
function armSkin(s){
let groupA=group(body,s*.327,1.36,-.008),coords=[[0,0,0],[s*.077,-.105,.032],[s*.11,-.225,.078],[s*.097,-.295,.192],[s*.027,-.343,.327],[-s*.057,-.36,.456]];
let path=new T.CatmullRomCurve3(coords.map(a=>v(...a)));let skin=mesh(groupA,new T.TubeGeometry(path,36,.101,20,false),yellow);
ball(groupA,yellow,0,0,0,.102,.1,.102);let palm=group(groupA,...coords[5]);palm.rotation.y=-s*.43;
ball(palm,brown,0,0,0,.083,.097,.065);
for(let j=-1;j<=1;j++){let f=ball(palm,brown,-s*.070,j*.053,.077,.073,.026,.035);f.rotation.z=-s*j*.2}
ball(palm,brown,s*.008,.084,.058,.044,.056,.036).rotation.z=s*.7;arms.push(groupA)
}
for(let s of [-1,1]){
let leg=group(player,s*.207,.64,0),shin=group(leg,0,-.64,0);
profile(shin,[[.078,.032,-.04],[.136,.045,-.04],[.225,.083,-.03],[.343,.127,-.01],[.5,.156,.001],[.625,.148,.002],[.72,.045,0]],0xffb314);
ball(shin,brown,0,.072,.044,.108,.064,.164);for(let j=-1;j<=1;j++)ball(shin,brown,j*.069,.055,.176-.022*abs(j),.046,.044,.097-j*j*.017);
feet.push(leg);armSkin(s);
let eye=group(head,s*.146,1.938,.339);eye.rotation.y=s*.55;eye.rotation.x=-.24;
ball(eye,0xb2c461,0,0,0,.064,.065,.039);
ball(eye,0x79a257,0,.004,.019,.054,.054,.032);
ball(eye,0x151a0e,-s*.006,-.003,.042,.034,.036,.018);
ball(eye,white,-.013,.013,.059,.007,.007,.004,true);blink.push(eye)
}
let lip=new T.CatmullRomCurve3([v(-.116,1.83,.368),v(-.072,1.816,.389),v(0,1.812,.398),v(.072,1.816,.389),v(.116,1.83,.368)]);
mesh(head,new T.TubeGeometry(lip,26,.0065,7,false),0x512e1d);
const launcher=group(body,-.483,1.18,.14);
function pipe(z,len,r,c){let q=cyl(launcher,c,0,0,z,r,len);q.rotation.x=PI/2}
pipe(0,1.45,.122,0x455449);pipe(-.58,.32,.143,0x242d2c);pipe(-.765,.11,.19,0x424d45);pipe(-.825,.02,.154,0x101718);
pipe(.64,.24,.148,0x243237);pipe(.78,.1,.13,0xc9a239);beam(launcher,0x617358,v(0,0,.83),v(0,0,1.13),.13,.015);for(let i=0;i<6;i++)pipe(-.27+.069*i,.023,.135,0x1f2828);
box(launcher,rubber,0,-.17,.22,.083,.21,.127);box(launcher,rubber,0,.15,.33,.072,.12,.12);
launcher.visible=false;
let playerMix=0,walk=0,faceCam=0,weaponTimer=0,recoil=0;
function animateBody(dt){
let moving=min(1,hypot(P.vx,P.vz)/4),breath=sin(clock*2.2),step=sin(walk);
let drawWeapon=weaponTimer>0&&!title;playerMix=lerp(playerMix,drawWeapon?1:0,min(1,dt*14));
body.position.y=.008*breath+.038*moving*abs(step);body.scale.set(1+.009*breath,1-.004*breath,1+.011*breath);body.rotation.z=step*moving*.057+sin(clock*1.32)*.011;
player.rotation.y=PI-P.a;
for(let i=0;i<2;i++){
let k=i?1:-1;feet[i].rotation.x=k*step*moving*.54;feet[i].position.y=.64+max(0,-k*cos(walk))*.068*moving;
arms[i].rotation.x=lerp(.03*breath-k*step*moving*.35,i?-.36:-.32,playerMix);
arms[i].rotation.z=lerp(k*moving*.17,i?.44:-.14,playerMix);
blink[i].scale.y=1-.94*Math.pow(max(0,cos(clock*1.91)),350)
}
launcher.visible=playerMix>.16;launcher.scale.setScalar(playerMix);launcher.rotation.x=pitch*.87+.04+recoil*.13;launcher.position.z=.11-recoil*.16;
}

const cars=[],blocks=[],lamps=[],trees=[],smears=[],clouds=[],shells=[],trash=[],bursts=[],mapMarks=[];
let P={x:0,y:0,z:72,vx:0,vz:0,vy:0,a:3.65},yaw=0,pitch=.043,camMode=0,car=null;
const metal=new T.MeshStandardMaterial({color:0xc2cbd3,metalness:.38,roughness:.29}),glass=new T.MeshStandardMaterial({color:0x254158,roughness:.16,metalness:.25}),red=lit(0xff3516);
function makeCanvas(w,h,fn){return new T.MeshStandardMaterial({map:tex(w,h,fn),roughness:.77})}
function words(s,w=512,h=128,bg='#344550',fg='#fff4da',size=75){return makeCanvas(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='bold '+size+'px "STKaiti","KaiTi","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#15233499';g.shadowOffsetY=3;g.fillText(s,w/2,h*.51,w*.95)})}
const plate=words('HU · 0407',384,96,'#193672','#f2f3ef',68);
function panel(p,material,points){
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();let m=mat(material);m.side=T.DoubleSide;return mesh(p,geo,m)
}
const carTypes=[['赤焰 GT',45,16,2.20],['云途 S',36,13,1.92],['山岚 X',30,11,1.78]];
function makeCar(x,z,a,kind,col){
let root=group(),b=group(root),wh=[],front=[],su=kind===2,sp=kind===0,paint=new T.MeshPhysicalMaterial({color:col,clearcoat:.98,clearcoatRoughness:.18,roughness:.29,metalness:.18}),belt=su?1.13:sp?.79:.92,high=su?1.89:sp?1.27:1.5;
let r=su?.449:.391;let carObj={x,z,a,kind,col,root,b,wh,front,steer:0,side:0,v:0,lean:0,alive:true,height:high,spin:0};
cars.push(carObj);shade(root,3.6,6.28);
let sections=[[-2.42,.82,.49],[-2.23,1.028,.67],[-1.53,1.135,.855],[-.98,1.073,.83],[.15,1.057,.81],[1.35,1.156,.88],[2.08,1.104,.847],[2.32,.945,.69]];
let prev;
for(let [Z,X,Y] of sections){
Y*=belt/.8;
let line=[[-X*.76,.23,Z],[-X*.954,.32,Z],[-X,Y*.75,Z],[-X*.94,Y,Z],[-X*.65,Y+.046,Z],[0,Y+.061,Z],[X*.65,Y+.046,Z],[X*.94,Y,Z],[X,Y*.75,Z],[X*.954,.32,Z],[X*.76,.23,Z]];
if(prev)for(let i=0;i<line.length-1;i++)panel(b,i===0||i===9?rubber:paint,[prev[i],prev[i+1],line[i+1],line[i]]);
prev=line
}
box(b,paint,0,.39,-2.385,1.675,.34,.12);
box(b,paint,0,belt*.59,2.278,1.88,belt*.65,.12);
box(b,rubber,0,.248,2.322,1.94,.159,.19);
box(b,rubber,0,.228,-2.373,1.81,.092,.235);
box(b,0x10171b,0,.374,-2.457,1.032,.217,.038);
for(let j=0;j<4;j++)box(b,0x343e43,0,.306+j*.042,-2.48,1,.012,.02);
let ta=su?-.79:sp?-.42:-.57,tb=su?1.63:sp?.71:1.01,fa=su?-1.21:-1.12,fb=su?1.99:1.71,tw=su?.898:.77;
panel(b,glass,[[-.926,belt+.068,fa],[.926,belt+.068,fa],[tw,high,ta],[-tw,high,ta]]);
panel(b,glass,[[-tw,high,tb],[tw,high,tb],[.938,belt+.078,fb],[-.938,belt+.078,fb]]);
box(b,paint,0,high,(ta+tb)/2,tw*2+.03,.066,tb-ta+.06);
for(let k of [-1,1]){
panel(b,glass,[[k*.923,belt+.032,fa],[k*tw,high,ta],[k*tw,high,tb],[k*.942,belt+.04,fb]]);
beam(b,paint,v(k*.946,belt+.031,fa),v(k*tw,high,ta),.043);
beam(b,paint,v(k*.939,belt+.03,fb),v(k*tw,high,tb),.106,.069);
beam(b,rubber,v(k*.949,belt,.405),v(k*tw,high,.336),.045);
beam(b,paint,v(k*.956,belt+.048,fa),v(k*.967,belt+.059,fb),.049);
box(b,rubber,k*1.051,.268,0,.091,.107,2.37);
box(b,metal,k*1.067,belt*.81,.429,.024,.039,.224);
ball(b,paint,k*1.108,belt+.13,-.687,.162,.078,.118,true);
box(b,red,k*.599,belt*.749,2.349,.661,.089,.05);
box(b,rubber,k*.711,.364,-2.444,.296,.153,.063);
let headlight=box(b,white,k*.768,belt*.754,-2.288,.501,.086,.22);headlight.rotation.y=-k*.34;headlight.rotation.x=-.38;
box(b,white,k*.66,.549,-2.45,.315,.036,.043);
beam(b,metal,v(k*.644,.265,2.32),v(k*.644,.265,2.52),.092);
beam(b,rubber,v(k*.644,.265,2.511),v(k*.644,.265,2.527),.072);
if(sp){box(b,rubber,k*.67,belt+.225,1.96,.063,.318,.175);box(b,rubber,k*.413,belt+.025,-1.74,.239,.032,.362).rotation.x=-.143}
if(su)box(b,metal,k*.746,high+.073,.34,.07,.09,2.14);
for(let t of [-1,1]){
let axle=group(root,k*1.028,r,t*1.51),wheel=group(axle);wh.push(wheel);if(t<0)front.push(axle);
for(let [x,r1,len,material] of [[0,r,.287,0x131920],[k*.146,r*.73,.016,metal],[k*.16,r*.64,.018,0x29313a],[k*.188,r*.164,.047,metal]]){
let c=cyl(wheel,material,x,0,0,r1,len);c.rotation.z=PI/2
}
for(let j=0;j<7;j++){
let angle=j*TAU/7;box(wheel,metal,k*.179,.13*cos(angle),.13*sin(angle),.022,.245,.042).rotation.x=angle
}
}
}
if(sp){box(b,rubber,0,belt+.394,2.027,2.094,.05,.26);box(b,0x151d24,0,belt*.616,2.35,1.775,.105,.022)}
mesh(b,geos.plane,plate,0,belt*.45,2.382,.52,.143,1);
root.position.set(x,floor(x,z),z);root.rotation.y=-a;
return carObj
}
let envMap=tex(1024,512,(g,w,h)=>{
let a=g.createLinearGradient(0,0,0,h);for(let [p,col] of [[0,'#423f39'],[.39,'#7e837f'],[.45,'#263c49'],[.51,'#fff8ea'],[.58,'#fcf9f3'],[.73,'#95caec'],[1,'#638eaf']])a.addColorStop(p,col);g.fillStyle=a;g.fillRect(0,0,w,h);for(let j=0;j<45;j++){g.fillStyle='#25383e';g.fillRect(rand()*w,h*.43,rand()*65,rand()*64)}});
envMap.mapping=T.EquirectangularReflectionMapping;scene.environment=envMap;
// Local sketch coordinates. North is -Z. The two oblique grids share one ground mesh.
const S=.36,WX=u=>(u-1070)*S,WZ=t=>(t-565)*S,plan=([x,z])=>[WX(x),WZ(z)],startX=WX(1096),startZ=WZ(179);
Object.assign(P,{x:startX,z:startZ,a:.52});yaw=PI;
const L=-.58,HE=.57,uv=(x,y,a,u,t)=>[u+x*cos(a)-y*sin(a),t+x*sin(a)+y*cos(a)],A=(x,y)=>uv(x,y,L,744,550),E=(x,y)=>uv(x,y,HE,1664,684);
const landmarks=[
 [1096,225,'龙翔北门'],[1096,325,'城建广场'],[1096,411,'行政楼'],[1197,348,'城建博物馆'],[1338,388,'五环体育场'],[1284,551,'体育馆'],[1168,681,'球场区'],[1035,591,'筑居楼'],[879,744,'筑美楼'],[977,675,'筑建楼'],[1068,790,'筑雅楼'],
 [744,550,'喷泉广场'],[...A(-94,0),'图书馆'],[602,702,'致用楼'],[511,481,'厚德体育场'],[467,246,'银杏广场'],[537,300,'梅香园'],[359,430,'研芳园'],[239,315,'竹园'],[245,478,'菊园'],[653,318,'梅园'],[752,926,'秋实苑'],
 [...A(285,-84),'教学区北区'],[...A(98,87),'建业楼'],[...A(192,87),'建德楼'],[...A(286,87),'建安楼'],[...A(192,-84),'建工楼'],[...A(245,-84),'建和楼'],[...A(98,-84),'教学区西区'],[1143,537,'廉洁文化园'],
 [1498,565,'兰园'],[...E(-44,-75),'兰馨园'],[1664,684,'和合广场'],[1798,494,'春华苑'],[...E(0,103),'和谐校区大门'],[...E(94,-58),'美盛楼'],[...E(130,39),'美泽楼'],[...E(80,91),'和谐南区'],[1359,628,'大香山路'],[768,163,'龙翔大道'],
 [...A(170,0),'景观大道'],[1400,540,'地下通道'],[458,619,'西门'],[1107,908,'南门'],[556,449,'校园商街'],[...A(-31,-180),'文体中心'],[1588,456,'文学院运动场']
];
const spots=landmarks.map(([x,z,n])=>[WX(x),WZ(z),n]);
const runs=[[1054,215,1096,234,1096,263,1125,276,1148,302,1151,343,1159,408,1186,452,1285,493,1343,536,1407,540,1471,543,1572,607,1635,642,1651,703,1616,761,1590,811,1486,729,1351,640,1287,599,1211,564,1110,636,1052,704,987,775,874,845,728,854,621,818,518,740,458,616,460,414,466,249,596,236,758,245,928,252,1005,218,1054,215]];
const paired=a=>Array.from({length:a.length/2},(_,i)=>[a[i*2],a[i*2+1]]);
let route=paired(runs[0]).map(plan);
const nearCourse=(x,z,range)=>route.some(([X,Z],i)=>{if(!i)return false;let [u,t]=route[i-1],dx=X-u,dz=Z-t,q=clamp(((x-u)*dx+(z-t)*dz)/(dx*dx+dz*dz),0,1);return (x-u-dx*q)**2+(z-t-dz*q)**2<range*range});
const streets=[
 [53,75,130,705,159,1096,179,1541,203,1701,204,2020,413],
 [42,1541,203,1497,351,1440,488,1407,540,1351,640,1222,807,1080,964,1019,1064],
 [39,1351,640,1486,729,1590,811,1817,939,2040,1005],[36,1817,939,2027,548],[36,1515,276,2028,552],
 [25,83,473,234,568,333,662,380,789,384,1058],
 [21,1073,202,1054,215,1096,234,1096,263,1096,274],[21,1125,201,1125,225,1095,252],
 [20,1096,268,1068,276,1046,299,1040,325,1047,352,1069,374,1096,381,1124,375,1146,352,1152,325,1146,297,1123,276,1096,268],
 [21,1149,345,1159,408,1186,452,1285,493,1343,536,1407,540,1471,543,1572,607,1635,642,1651,703,1616,761,1590,811],
 [19,1351,640,1287,599,1211,564,1110,636,1052,704,987,775,874,845,728,854,621,818,518,740,458,616,460,414,466,249,596,236,758,245,928,252,1005,218,1054,215],
 [20,333,660,354,628,458,616,644,493,...A(242,-137),...A(340,-137),1045,295],
 [18,1190,451,1092,517,1045,696],[17,1186,452,1235,431,1242,272,1230,250,1145,224],
 [16,1142,221,1430,243,1456,319,1416,460,1391,490,1325,474,1235,431],
 [14,1353,522,1311,603,1127,847,1106,911,1080,964],[15,1106,911,987,775],
 [17,...A(-52,-137),...A(-52,161),874,845],[16,...A(50,-137),...A(50,161),987,775],
 [14,...A(145,-137),...A(145,159)],[14,...A(239,-137),...A(239,157)],[16,...A(333,-137),...A(333,155),1092,517],
 [16,621,818,...A(-52,157),...A(333,157)],[13,...A(-52,-137),...A(-148,-88),...A(-143,60),...A(-52,90)],
 [15,465,245,188,217,177,381,213,525,334,625],[12,181,292,397,292],[14,177,381,460,392,556,386,706,397],
 [12,277,229,279,381,308,535,335,628],[12,398,230,398,590,420,620],[13,459,533,307,535],
 [14,466,249,539,352,556,386,637,499],[14,686,243,685,396],[12,786,246,786,369],
 [14,470,768,565,796,621,818,625,1009],[14,500,896,886,891,1015,885,1080,912],[12,550,980,977,972],
 [12,760,859,761,1027],[12,873,846,874,1003],[12,409,685,490,865,561,1008,957,1019,1080,939],
 [14,1471,543,1511,466,1637,509,1694,557,1780,538,1905,578,1931,701,1870,799,1782,864,1590,811],
 [14,1454,584,1508,636,...E(-68,37),...E(0,62),...E(98,59),...E(112,0),...E(112,-83),...E(89,-151),1795,544],
 [13,...E(-87,-30),...E(-82,-126),1694,557],[13,...E(18,-69),...E(15,-160),1780,538],
 [12,1486,729,1548,634,1572,607],
 [13,1347,528,1317,568,1287,599],[15,1186,452,1211,564]];
const pitches=[[1338,387,123,180],[511,482,73,148],[1599,461,73,109]];
const plazas=[[1096,325,47],[744,550,50],[1664,684,46],[466,247,22],[755,798,40]];
let terrainCanvas,groundGeo=new T.PlaneGeometry(720,360,360,180);groundGeo.rotateX(-PI/2);
const smooth=(l,h,x)=>{let u=clamp((x-l)/(h-l),0,1);return u*u*(3-2*u)};
function hill(u,t){
 let h=6.2*smooth(760,565,u)*smooth(184,377,t)*smooth(830,590,t)*smooth(120,278,u);
 h+=2.8*smooth(1090,750,u)*smooth(248,499,t)*smooth(1010,780,t);
 let dx=u-1407,dy=t-540-.062*dx;
 return h-4.65*smooth(72,24,abs(dx))*smooth(19,10,abs(dy))
}
const heights=new Float32Array(groundGeo.attributes.position.count);
for(let i=0,p=groundGeo.attributes.position;i<p.count;i++)p.setY(i,heights[i]=hill(p.getX(i)/S+1070,p.getZ(i)/S+565));groundGeo.computeVertexNormals();
let groundMat=makeCanvas(4096,2048,(g,w,h)=>{
 terrainCanvas=g.canvas;g.scale(w/2000,h/1000);g.translate(-70,-65);
 const rect=(x,z,a,b,c)=>{g.fillStyle=c;g.fillRect(x-a/2,z-b/2,a,b)};
 const path=(p,c,n,dash=[])=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.lineWidth=n;g.strokeStyle=c;g.setLineDash(dash);g.stroke();g.setLineDash([])};
 const disk=(x,z,r,c)=>{g.beginPath();g.arc(x,z,r,0,TAU);g.fillStyle=c;g.fill()};
 const arc=(x,y,r,a,b,col,l)=>{g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.arc(x,y,r,a,b);g.stroke()};
 const local=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()};
 const tile=(x,y,a,b,c,s=5)=>{rect(x,y,a,b,c);for(let i=s;i<a;i+=s)rect(x-a/2+i,y,.22,b,'#62443359');for(let i=s;i<b;i+=s)rect(x,y-b/2+i,a,.22,'#62443359')};
 const zig=(x,y,a,n=11,l=10)=>local(x,y,a,()=>{for(let k=-n;k<=n;k++)rect(k*2,0,.92,l,'#f3eee0')});
 rect(1070,565,2000,1000,'#7c965d');g.lineCap='round';g.lineJoin='round';
 for(let j=0;j<6700;j++)disk(70+rand()*2000,65+rand()*1000,rand()*22,rand()<.5?'#2e542222':'#ddd9851e');
 for(let [x,z,a,b] of [[323,390,264,321],[701,313,374,126],[766,925,521,152],[1521,582,115,102],[1100,334,260,149]])rect(x,z,a,b,'#b6b6a3');
 local(744,550,L,()=>{
 for(let k of [-1,1])for(let i=0;i<3;i++){rect(97+94*i,k*86,83,94,'#b6b3a2');rect(97+94*i,k*86,68,75,'#718b54');rect(97+94*i,k*86,19,94,'#d5c7b2')}
 tile(164,0,341,74,'#e3d5bf');rect(166,0,340,41,'#bca67f');
 for(let i=0;i<3;i++){let x=98+94*i;rect(x,0,74,36,'#949651');for(let k of [-1,1]){arc(x+k*14,0,9,k<0?0:PI,k<0?PI:TAU,'#596e34',3);disk(x+k*29,0,3,'#688837');rect(x,k*34,82,2.4,'#b46856')}}
 rect(-97,0,83,167,'#c4bdad');rect(-96,0,32,94,'#72895c');
 });
 local(1664,684,HE,()=>{tile(0,0,224,184,'#c7bfaa');rect(0,97,132,61,'#c5beaa');disk(0,0,47,'#9d9d8b');disk(0,0,31,'#8a9057');rect(0,84,56,94,'#afa790');rect(-55,-84,103,42,'#b4a491')});
 for(let [x,z,a,b] of pitches)local(x,z,x===1599?HE:0,()=>{
 let loop=(r,c,f)=>{g.beginPath();g.roundRect(-a/2+r,-b/2+r,a-r*2,b-r*2,(a-2*r)*.49);if(f){g.fillStyle=c;g.fill()}else{g.lineWidth=.4;g.strokeStyle=c;g.stroke()}};
 loop(-5,'#c8c2b5',1);loop(0,'#b54e42',1);for(let j=0;j<=7;j++)loop(1+j*a*.019,'#f5c4b0');loop(a*.146,'#297751',1);
 let m=a*.293,n=b*.303;for(let j=0;j<12;j++)rect(0,-n+(j+.5)*n/6,m*2,n/6,j%2?'#398557':'#53964f');
 g.lineWidth=.63;g.strokeStyle='#e8f5da';g.strokeRect(-m,-n,2*m,2*n);path([-m,0,m,0],'white',.6);arc(0,0,m*.32,0,TAU,'#e6ecd5',.63);for(let s of [-1,1]){g.strokeRect(-m*.53,s*n,1.06*m,-s*n*.22);g.strokeRect(-m*.25,s*n,.5*m,-s*n*.09)}
 });
 local(1169,688,-.61,()=>{rect(0,0,166,126,'#af5d50');for(let j=-2;j<3;j++)for(let k=-1;k<2;k++){let x=j*32,y=k*41;rect(x,y,28,38,k===1?'#457698':'#559a7e');g.strokeStyle='#faf0de';g.lineWidth=.47;g.strokeRect(x-11,y-17,22,34);path([x-11,y,x+11,y],'#fff3dc',.54);if(k!==1)arc(x,y,3,0,TAU,'#f5f0d8',.56);else g.strokeRect(x-8,y-10,16,20)}});
 for(let [width,...p]of streets)path(p,'#a29f8f',width+10);
 for(let [width,...p]of streets)path(p,'#c9c4b6',width+8);
 for(let [width,...p]of streets)path(p,'#f4f1da',width+1.7);
 for(let [width,...p]of streets)path(p,width>28?'#515865':'#60666b',width);
 g.lineCap='butt';
 for(let [width,...p]of streets)if(width>=18){path(p,'#dace94',.52,[7,6]);if(width>33){path(p,'#efd278',1.3);for(let j=0;j<p.length-2;j+=2){let dx=p[j+2]-p[j],dy=p[j+3]-p[j+1];local(p[j],p[j+1],atan2(dy,dx),()=>{for(let s of [-1,1])for(let i=1;i<=2;i++){let y=s*width*i/6;path([0,y,hypot(dx,dy),y],'#d8d7c9',.43,[8,8])}})}}}
 for(let j=0;j<3;j++){let [x,y]=A(97+j*94,0);local(x,y,L,()=>{for(let s of [-1,1]){for(let i=0;i<5;i++)rect(s*(33+i*1.2),0,.62,65,'#f1e8db');rect(s*37,0,1,35,'#aac479')}})}
 local(744,550,L,()=>{
 disk(0,0,52,'#b9a389');disk(0,0,48,'#e8cfb5');
 for(let i=0;i<8;i++)arc(0,0,15+i*3,PI/2,1.5*PI,'#c36a59',1.38);
 for(let k=0;k<=8;k++){let a=PI/2+PI*k/8;path([cos(a)*13,sin(a)*13,cos(a)*48,sin(a)*48],'#e5d2be',2.3)}
 for(let i=-14;i<15;i++)for(let j=0;j<14;j++)if(hypot(i,j)<15)rect(j*3,i*3,1.4,1.4,'#bf7463');
 arc(0,0,14,PI/2,TAU,'#588f95',4.3);path([0,14,8,15,14,18,16,24,15,30],'#588f95',4.2);
 for(let k=6;k>0;k--)disk(0,0,k*2,k%2?'#dfd6bd':'#928d82');
 });
 local(1096,325,0,()=>{
 disk(0,0,46,'#ada391');disk(0,0,45,'#e7d9be');
 for(let i=0;i<4;i++){let a=PI*i*.5;arc(0,0,21,a+.22,a+PI*.5-.22,'#dad1b8',23);arc(0,0,21,a+.25,a+PI*.5-.25,'#9d9c51',20);arc(0,0,21,a+.25,a+PI*.5-.25,'#596e30',1.5)}
 for(let i=-6;i<=6;i++){let s=Math.sqrt(45*45-i*i*49);rect(0,i*7,2*s,.35,'#88544444');rect(i*7,0,.35,2*s,'#88544444')}
 rect(0,0,16,16,'#ac786a');
 for(let k of [-1,1]){rect(0,k*23,8,43,'#f2e7cb');rect(k*23,0,43,8,'#f2e7cb')}
 });
 rect(1096,229,157,48,'#737679');rect(1096,212,172,13,'#76797b');
 path([1050,204,1096,237,1142,204],'#e5c766',.7);path([1096,207,1096,272],'#e6cb76',.65);
 for(let s of [-1,1]){zig(1096+s*72,215,.02,7,13);zig(1096+s*95,175,.05,5,48);for(let k=0;k<9;k++){let a=k*.154;local(1096+s*cos(a)*72,325+sin(a)*72,s*a,()=>{rect(0,0,12,.59,'#eee8d8');rect(6,5,.55,10,'#eee8d8')})}}
 for(let [x,z,a]of [[1186,452,.35],[1201,558,-.54],[527,747,.68],[460,592,PI/2],[929,252,0],[1545,771,.55],[605,235,0],[683,414,1.0],[1330,512,.39]])zig(x,z,a,5,17);
 local(1407,540,.062,()=>{rect(0,0,108,23,'#545962');for(let s of [-1,1]){rect(0,8.12*s,108,.56,'#dad4bc');rect(0,s*9.16,108,1.46,'#b8af9c')}path([-54,0,54,0],'#efdc96',.58,[6,6])});
 for(let i=0;i<113000;i++)rect(70+rand()*2000,65+rand()*1000,.77,.64,rand()>.5?'#ffffff14':'#00000016');
});
// One high-frequency layer on top of the road atlas preserves the asphalt grain close to the ground.
let grit=tex(512,512,g=>{g.fillStyle='#f6f5f4';g.fillRect(0,0,512,512);for(let i=0;i<28500;i++){g.fillStyle=rand()<.5?'#443f3a37':'#ac98892e';g.fillRect(rand()*512,rand()*512,1+rand()*1.7,1+rand())}});
grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.repeat.set(65,32.5);grit.channel=1;groundGeo.setAttribute('uv1',groundGeo.attributes.uv);groundMat.aoMap=grit;groundMat.aoMapIntensity=.7;groundMat.roughness=1;
let ground=mesh(scene,groundGeo,groundMat);ground.castShadow=false;ground.frustumCulled=false;
function floor(x,z){let a=clamp((x+360)/2,0,359.99),b=clamp((z+180)/2,0,179.99),i=Math.floor(a),j=Math.floor(b),k=i+j*361,q=groundGeo.attributes.position;return lerp(lerp(q.getY(k),q.getY(k+1),a-i),lerp(q.getY(k+361),q.getY(k+362),a-i),b-j)}
function crater(x,z,r){let a=groundGeo.attributes.position;for(let i=0;i<a.count;i++){let d=hypot(a.getX(i)-x,a.getZ(i)-z);if(d<r)a.setY(i,max(heights[i]-2.2,a.getY(i)-1.15*(1-d/r)**1.3))}a.needsUpdate=true;groundGeo.computeVertexNormals()}
const batches=new Map(),dummy=new T.Object3D(),staticRoot=group();
function block(x,y,z,w,h,d,col,type='wall',parent=null){
let q={x,y,z,w,h,d,col,type,live:true,children:[],parts:[],timer:-1};if(parent)parent.children.push(q);blocks.push(q);return q
}
function part(q,m,x,y,z,w,h,d,geo=geos.box,a=0,rx=0){
let material=mat(m),key=material.uuid+geo.uuid;
if(!batches.has(key))batches.set(key,{geo,material,items:[]});
let set=batches.get(key);dummy.position.set(q.x+x,q.y+y,q.z+z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,a,0);dummy.updateMatrix();q.parts.push([set,set.items.length]);set.items.push(dummy.matrix.clone())
}
function solid(q,m=q.col){part(q,m,0,0,0,q.w,q.h,q.d)}
function sign(q,m,z=0){part(q,m,0,0,q.d/2+.014+z,q.w,q.h,1,geos.plane)}
function finishWorld(){
for(let set of batches.values()){
let m=new T.InstancedMesh(set.geo,set.material,set.items.length);set.items.forEach((k,i)=>m.setMatrixAt(i,k));m.receiveShadow=true;m.castShadow=set.geo!==geos.plane&&set.material!==contact;m.frustumCulled=true;staticRoot.add(m);set.m=m
}}
const chalk=0xe1ddd1,trim=0xc5bdb1,pale=0xecf1ee,dark=0x354653,steel=0x617988,sunstone=0xcebb9c,clay=0xab6250,blue=0x28536c;
const facets=new T.IcosahedronGeometry(1,1),pine=new T.ConeGeometry(1,1,8),post=new T.CylinderGeometry(1,1,1,8),pod=new T.SphereGeometry(1,8,5);
const paints=['#dfded5','#ba624e','#d3cdc2','#ddd8c9','#347080','#edebe2','#c9876e','#a99c91','#e4dfd3','#246075','#e5ded0','#dcc8a5','#edeae3'];
let facades=paints.map((base,j)=>makeCanvas(512,320,(g,w,h)=>{
 function rect(x,y,a,b,c){g.fillStyle=c;g.fillRect(x,y,a,b)}
 let curtain=j===4||j===9,dorm=j===1||j===6||j===11,wide=j===3||j===5||j===12,casing=j===12?'#303b47':dorm?'#e6ddd3':'#e7e8e4';
 rect(0,0,w,h,base);
 for(let i=0;i<=16;i++){rect(i*32,0,.95,h,'#483f3821');rect(0,i*32,w,.95,'#44322d1a')}
 if(j===1)for(let i=0;i<40;i++){rect(0,i*8,w,1,'#642f242b');for(let k=0;k<22;k++)rect(k*24+(i%2)*12,i*8,1,8,'#6936291b')}
 for(let i=0;i<5700;i++)rect(rand()*w,rand()*h,rand()*1.9,1,rand()>.5?'#00000018':'#ffffff25');
 let x=curtain?0:wide?7:36,y=curtain?0:dorm?44:39,b=curtain?320:wide?232:186;
 let N=curtain?4:wide?6:4,dx=(w-x*2)/N;
 if(j!==7){
 for(let i=0;i<N;i++){
 let u=x+dx*i+(wide||curtain?0:i>1?14:0),a=dx-(wide||curtain?0:14);
 rect(u-3,y-4,a+7,b+10,'#5d59536b');rect(u,y,a,b,casing);
 let grad=g.createLinearGradient(u,y,u+26,y+b);
 grad.addColorStop(0,curtain?'#1e3f51':'#2f464b');grad.addColorStop(.31,curtain?'#679aaa':'#79939b');grad.addColorStop(.69,'#3f6571');grad.addColorStop(1,curtain?'#285267':'#273c40');
 rect(u+4,y+5,a-8,b-10,grad);
 if(!curtain&&(i+j*3)%5===1)rect(u+6,y+7,a-13,b-17,'#e9ddc099');
 if(i%3===0)rect(u+4,y+4,a-8,b-12,'#12303e5e');
 for(let k=0;k<15;k++)rect(u+5+rand()*(a-13),y+b*(.44+rand()*.3),3,rand()*b*.21,'#adc2b21c');
 rect(u+1,y+b*.29,a-2,5,curtain?'#6a838b':casing);rect(u,y,a,9,'#131f2c61');
 if(curtain){rect(u,y+b*.71,a,3,'#173544');rect(u+4,y,1,b,'#8ab4c2')}
 else rect(u,y+b-1,a,9,'#f4eee3');
 }
 if(dorm){for(let i of [62,324]){rect(i+5,239,80,54,'#4a302c70');rect(i,232,79,50,'#dbd9cc');rect(i+7,239,39,36,'#746d62');for(let t=0;t<8;t++)rect(i+7,240+t*4,39,1,'#afa997');rect(i+58,236,11,5,'#648699')}}
 }
 if(!curtain){rect(0,0,512,19,'#25271920');rect(0,310,512,6,'#54463673');rect(0,316,512,4,'#fff9ee')}
 if(j===6||j===11)rect(0,0,27,320,'#e9dcc4');
}));
const roofMat=makeCanvas(384,384,g=>{g.fillStyle='#989892';g.fillRect(0,0,384,384);g.strokeStyle='#868581';for(let k=0;k<8;k++)g.strokeRect(6+k*48,6,48,372)});
const panelBlue=makeCanvas(128,128,g=>{g.fillStyle='#325473';g.fillRect(0,0,128,128);g.strokeStyle='#7199b0';for(let i=0;i<4;i++)for(let j=0;j<6;j++)g.strokeRect(i*32,j*21,32,21)});
const footprints=[];
function placeBlock(u,t,a,fn,y=floor(WX(u),WZ(t))){
 let base=blocks.length;fn();let c=cos(a),s=sin(a),X=WX(u),Z=WZ(t),tr=new T.Matrix4().makeTranslation(X,y,Z).multiply(new T.Matrix4().makeRotationY(-a));
 for(let i=base;i<blocks.length;i++){
 let b=blocks[i],x=b.x,z=b.z;b.x=X+x*c-z*s;b.z=Z+x*s+z*c;b.angle=a;b.y+=y;
 for(let [set,j] of b.parts)set.items[j].premultiply(tr)
 }}
function piece(x,y,z,w,h,d,c=chalk,type='wall',parent=null,skin=c){
 let b=block(x,y,z,w,h,d,c,type,parent);solid(b,skin);return b
}
function decal(b,m,x,y,z,w,h,angle=0){part(b,m,x-b.x,y-b.y,z-b.z,w,h,1,geos.plane,angle)}
function tag(label,vertical=false,bg='#425b6a',fg='#ffe2a0'){
 let w=vertical?192:768,h=vertical?640:164;
 return makeCanvas(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textBaseline='middle';g.textAlign='center';g.font='bold '+(vertical?112:92)+'px KaiTi,STKaiti,SimSun,serif';g.shadowColor='#132a3488';g.shadowBlur=5;g.shadowOffsetY=4;
 if(vertical)[...label].forEach((l,i)=>g.fillText(l,w/2,(i+.5)*h/label.length,w*.89));else g.fillText(label,w/2,h*.53,w*.93)});
}
function bush(b,x,y,z,r,c=0x456d34,h=r){part(b,c,x-b.x,y-b.y,z-b.z,r,h,r,facets)}
function steps(x,z,w,n,dir=1,dy=.15,len=.43){for(let i=0;i<n;i++)piece(x,(i+1)*dy/2,z+dir*(n-i-.5)*len,w,(i+1)*dy,len+.01,i%2?trim:chalk,'step')}
const HALL=2.82;
function wing(u,t,w,d,h,j,a=0,options={}){
 let {name='',front=1,grid=false,cornice=true,baseY,top=0,portal=false}=options,X=WX(u),Z=WZ(t),Y=baseY??floor(X,Z);
 w*=S;d*=S;
 if(top<2)footprints.push([X,Z,w,d,a,name]);
 placeBlock(u,t,a,()=>{
 let n=max(1,Math.round(w/4.72)),dx=w/n,base=parseInt(paints[j].slice(1),16),cap=h*HALL+top;
 for(let i=0;i<n;i++){
 let x=dx*(i+.5)-w/2,center=abs(x)<dx*.66,par=null;
 if(!top&&!(portal&&center))par=piece(x,-.92,0,dx,1.93,d,trim,'wall',null,facades[7]);
 for(let k=0;k<h;k++){
 if(!k&&portal&&center)continue;
 let y=top+(k+.5)*HALL,glazed=(j===9||j===4||!k&&center&&name),style=glazed?j===9?9:4:j;
 par=piece(x,y,0,dx+.006,HALL+.01,d,base,'wall',par,facades[style]);
 if((j===1||j===6)&&i%3===1)part(par,chalk,-dx/2,.07,0,.22,HALL,d+.33);
 if((i===0||i===n-1||i%3===0)&&j!==9&&j!==1)part(par,j===6?clay:trim,-dx*.48,0,0,.18,HALL,d+.26);
 if(k===0||j===3||j===5||j===9||j===0)part(par,j===9?steel:chalk,0,HALL*.5-.079,0,dx,.18,d+.33);
 if(j===5&&k>0)part(par,chalk,0,-HALL*.39,0,dx,.61,d+.38);
 if((j===1||j===6)&&i%2===0&&k>0)part(par,trim,0,-1.13,0,dx,.13,d+.78);
 if(k===h-1&&name&&i===Math.floor(n*.5)){
 let Y=top+HALL*min(h-.5,2.04),ww=min(9.5,w*.62),zz=front*(d/2+.24);
 let s=piece(0,Y,zz,ww,1.72,.2,dark,'sign',par);decal(s,tag(name),0,Y,zz+front*.11,ww,1.72,front<0?PI:0)
 }
 }
 if(!par)continue;
 let q=piece(x,cap+.13,0,dx+.03,.26,d+.55,trim,'roof',par,roofMat);
 if(cornice)part(q,chalk,0,-.05,0,dx+.02,.12,d+.83);
 if(grid&&abs(x)>w*.155){
 let dep=d+1.38;
 for(let s of [-1,1]){part(q,trim,0,1.15,s*dep*.49,dx+.1,.27,.26);part(q,trim,-dx*.4,.62,s*(d*.42),.24,1.18,.24)}
 for(let k=-1;k<=1;k++)part(q,chalk,0,1.11,k*dep*.245,dx+.07,.21,.2);
 for(let k of [-.4,0,.4])part(q,chalk,dx*k,1.1,0,.24,.25,dep);
 }else if(j===1||j===6){
 if(i%3===0)part(q,pale,0,.68,0,2.1,1.15,1.98);
 if(i%2){part(q,panelBlue,0,.5,0,3.4,.16,2.2,geos.box,0,-.26);part(q,steel,0,.38,-.86,3.3,.62,.1)}
 }else if(i%4===0&&j!==9)part(q,trim,0,.47,0,1.84,.69,1.46);
 }
 if(name&&!top&&!portal&&w>7){let aw=min(w*.53,10);steps(0,front*d/2,aw,4,front);let q=piece(0,3.37,front*(d/2+1.24),aw,.32,2.6,chalk,'roof');for(let s of [-1,1])piece(s*(aw*.46),1.55,front*(d/2+2.19),.34,3.1,.34,trim,'pillar',q)}
 },Y)
}
function quad(x,y,name,dir){
 const baseY=floor(...plan(A(x,y))),sign=dir===1?-1:1;
 for(let s of [-1,1]){
 wing(...A(x,y+s*28),74,18,5,s===sign?0:3,L,{grid:true,baseY,front:s,name:s===sign?name:''});
 wing(...A(x+s*29,y),15,38,4,3,L+PI/2,{baseY,portal:true});
 }
 placeBlock(...A(x,y),L,()=>{
 for(let s of [-1,1]){
 for(let k=1;k<=4;k++)piece(s*10.45,k*HALL,.02,5.6,.22,6.3,chalk,'bridge');
 for(let k of [-1,1])piece(s*8.15,5.78,2.73*k,.32,11.55,.32,chalk,'pillar')
 }
 },baseY)
}
function library(){
 const a=L-PI/2,cen=A(-101,0),U=(x,z)=>uv(x,z,a,...cen),baseY=floor(...plan(cen));
 for(let s of [-1,1]){
 wing(...U(s*64,0),17,67,6,0,a,{baseY,grid:true});
 wing(...U(s*33,24),46,18,6,5,a-s*.106,{baseY,grid:true});
 wing(...U(s*33,-24),46,19,6,5,a,{baseY});
 }
 wing(...cen,30,58,6,9,a,{baseY});
 placeBlock(...cen,a,()=>{
 let b=piece(0,10.2,11.42,10.36,13.75,.83,blue,'wall',null,facades[9]);
 for(let y=0;y<8;y++)part(b,steel,0,-5.97+y*1.68,.46,10.37,.06,.14);
 for(let s of [-1,1])piece(5.85*s,8.6,10.85,1.8,17.2,2.59,chalk,'pillar');
 let name=tag('图书馆',true,'#29576a','#ffcc69');decal(b,name,0,11,12,2.5,8.5);
 piece(0,18.36,0,11.4,3.1,20.9,blue,'wall',b,facades[4]);
 piece(0,19.99,0,20.43,.44,22.6,0x439bb5,'roof',b);
 piece(0,19.71,0,20.98,.16,23.13,pale,'roof',b);
 steps(0,11.64,12.5,6,1,.15,.52);
 for(let s of [-1,1])piece(s*6.6,.5,13,.47,1,3.24,trim,'step')
 },baseY)
}

let leafMats=[];
for(let j=0;j<4;j++){
let m=new T.MeshStandardMaterial({map:tex(512,512,g=>{
function limb(x,y,len,a,n){
let X=x+cos(a)*len,Y=y+sin(a)*len;g.strokeStyle='#483627';g.lineWidth=n*1.6+1;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
if(n>0){limb(X,Y,len*(.62+rand()*.21),a-.21-rand()*.56,n-1);limb(X,Y,len*(.58+rand()*.28),a+.21+rand()*.58,n-1);if(n>2)limb(X,Y,len*.74,a+rand()*.29-.145,n-1)}
if(n<3)for(let i=0;i<95;i++){let s=rand()*TAU,r=rand()*42;g.fillStyle='hsl('+([94,80,37,113][j]+rand()*19)+','+(38+rand()*24)+'%,'+(20+rand()*32)+'%)';g.beginPath();g.ellipse(X+r*cos(s),Y+r*sin(s),rand()*6+1,rand()*3+2,rand()*PI,0,TAU);g.fill()}
}
limb(256,501,124,-1.58,5);limb(256,413,96,-2.19,4);limb(256,413,96,-.92,4);
}),side:T.DoubleSide,alphaTest:.44,roughness:1});leafMats.push(m)
}
function tree(x,z,j=0,scale=1){
let h=(6.3+rand()*3.8)*scale,b=block(x,h/2,z,.7,h,.7,0x674933,'tree');trees.push(b);
part(b,b.col,0,-h*.255,0,.185,h*.49,.185,geos.cyl);
for(let i=0;i<3;i++)part(b,leafMats[j],0,0,0,h*.96,h,1,geos.plane,i*PI/3+.24);
part(b,contact,0,-h/2+.031,0,5,4,1,geos.plane,0,-PI/2)
}
function lamp(x,z){
let q=block(x,3,z,.29,6,.29,0x353f45,'lamp');lamps.push(q);part(q,q.col,0,0,0,.08,6,.08,geos.cyl);part(q,q.col,0,-2.7,0,.18,.6,.18,geos.cyl);part(q,q.col,0,3,.26,.13,.14,1.2);part(q,white,0,2.91,.71,.52,.15,.71)
}
const gridIndex=new Map(),gridCache=new Map();
function spatialKey(x,z){return Math.floor(x/24)*1000+Math.floor(z/24)}
function indexCampus(){
 for(let b of blocks){let k=spatialKey(b.x,b.z);if(!gridIndex.has(k))gridIndex.set(k,[]);gridIndex.get(k).push(b)}
}
function around(x,z){
 if(!gridIndex.size)return blocks;
 let k=spatialKey(x,z);if(gridCache.has(k))return gridCache.get(k);
 let a=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){let cell=gridIndex.get(k+i*1000+j);if(cell)a.push(...cell)}
 gridCache.set(k,a);return a
}
const schoolSign=makeCanvas(2048,324,(g,w,h)=>{
 g.fillStyle='#667480';g.fillRect(0,0,w,h);
 for(let i=0;i<48000;i++){g.fillStyle=rand()<.5?'#13274328':'#faffff36';g.fillRect(rand()*w,rand()*h,rand()*4,2)}
 g.textAlign='center';g.textBaseline='middle';
 for(let [r,c]of [[133,'#d4e0d7'],[127,'#18517e'],[99,'#94b7c6'],[95,'#184e79']]){g.beginPath();g.arc(181,159,r,0,TAU);g.fillStyle=c;g.fill()}
 g.font='bold 60px Georgia';g.fillStyle='#fff9e8';g.fillText('HUUC',181,149,167);g.font='bold 24px Georgia';g.fillText('1983',181,203);
 g.shadowColor='#172330';g.shadowBlur=7;g.shadowOffsetY=6;g.font='bold 174px STXingkai,KaiTi,STKaiti,serif';g.fillStyle='#ffdc87';[...'河南城建学院'].forEach((c,i)=>g.fillText(c,499+264*i,125));
 g.font='bold 41px Georgia';g.fillText('HENAN   UNIVERSITY   OF   URBAN   CONSTRUCTION',1162,262,1590);
});
function gatehouse(){
 placeBlock(1096,208,.025,()=>{
 let q=piece(0,.18,0,17,.36,3.19,trim,'stone');part(q,0x586e39,0,.22,0,16.85,.21,3.1);
 for(let s of [-1,1]){part(q,trim,8.24*s,0,0,1.6,.36,1.6,geos.cyl);part(q,0x587136,8.24*s,.2,0,1.5,.2,1.54,geos.cyl);for(let k=0;k<3;k++)bush(q,(6.03+.91*k)*s,.95,k%2*.31,.8,k===1?0x894934:0x526c33)}
 let b=piece(0,1.32,0,10.84,1.73,.82,0x72818a,'stone',q);
 decal(b,schoolSign,0,1.32,-.421,10.82,1.72,PI);decal(b,schoolSign,0,1.32,.421,10.82,1.72);
 part(b,0x9aa8a8,0,.875,0,10.94,.06,.88);part(b,0x454853,0,-.85,0,11.06,.18,1.03)
 });
 placeBlock(1096,247,0,()=>{
 for(let s of [-1,1]){
 let x=s*7.32,b=piece(x,3.74,0,3.58,7.48,4.06,trim,'gate');
 part(b,0x704038,0,-3.32,0,4.23,.87,4.71);
 for(let k of [-1,1]){part(b,chalk,k*1.52,0,0,.76,7.44,4.57);part(b,0x807468,k*.88,0,0,.21,7.45,4.13)}
 part(b,pale,0,0,0,.93,7.42,4.49);
 for(let j=1;j<=9;j++)part(b,0x978c80,0,-3.52+j*.72,0,3.93,.046,4.6);
 for(let [dy,w,h,d,c]of [[3.59,4.36,.53,4.98,chalk],[4.26,3.7,.85,4.19,trim],[4.86,3.92,.37,4.45,chalk]])part(b,c,0,dy,0,w,h,d);
 piece(s*15,4.29,.51,13.5,.94,3.36,trim,'roof',b);
 piece(s*15,4.86,.51,13.9,.19,3.54,chalk,'roof',b);
 let booth=piece(s*17.6,1.87,.51,7.78,3.74,3.29,blue,'gate',null,facades[9]);
 part(booth,trim,0,-1.49,0,7.86,.79,3.48);
 for(let k=0;k<6;k++)part(booth,steel,k*1.52-3.8,.29,0,.094,2.96,3.36);
 let end=piece(s*22.62,2.9,.51,4.22,5.8,5.21,trim,'gate',null,facades[7]);
 for(let j=0;j<4;j++)part(end,steel,0,j*1.4-2.13,0,4.26,.089,5.26);
 for(let j=0;j<5;j++){let u=s*(9.55+j*.93);let k=piece(u,.65,-.92,.083,1.3,.19,steel,'flower');part(k,steel,0,.6,0,1,.087,.15)}
 for(let j=0;j<7;j++){let q=block(s*(16+j*1.59),.26,-1.7-j*1.24,.58,.52,.58,trim,'flower');part(q,trim,0,.07,0,.34,.34,.34,pod);part(q,steel,0,-.23,0,.34,.1,.34,post)}
 }
 });
 // Broad curved approach. The left wing is stepped forward relative to the middle.
 for(let k of [-1,0,1])wing(1096+k*35,410-abs(k)*3,35,31,k?4:5,0,-k*.17);
 placeBlock(1096,410,0,()=>{
 let b=piece(0,6.71,-6.42,7.5,13.42,2.1,trim,'wall',null,facades[7]);
 for(let k of [-1,1]){part(b,chalk,k*3.53,0,0,.54,13.47,2.56);for(let j=0;j<4;j++)piece(k*(5.89+j*3.1),3.27,-5.99+.31*j,.47,6.54,.63,trim,'pillar')}
 decal(b,tag('行政楼',true,'#546c79','#f4ce72'),0,8.12,-7.485,3.81,7.1,PI);
 piece(0,1.57,-7.55,5.5,3.15,.4,blue,'wall',b,facades[9]);piece(0,3.35,-8.46,7.5,.41,2.91,pale,'roof',b);
 steps(0,-7.71,8.3,5,-1,.14,.48);
 });
 for(let k of [-1,0,1])wing(1193-3*k*k,335+38*k,38,35,k===0?5:4,k?9:4,PI/2+.15*k,{name:k?'':'城建博物馆'});
 placeBlock(1096,325,0,()=>{
 steps(0,-1.7,5.35,3,1,.17,1.14);let b=block(0,7,0,.16,14,.16,steel,'lamp');part(b,metal,0,0,0,.088,14,.088,post);part(b,gold,0,7,0,.13,.13,.13,pod);
 let silk=makeCanvas(384,256,g=>{
 g.fillStyle='#db241f';g.fillRect(0,0,384,256);g.fillStyle='#ffda47';
 for(let [x,y,r] of [[65,64,37],[124,24,11],[152,46,11],[152,82,11],[124,106,11]]){g.beginPath();for(let i=0;i<10;i++){let a=i*PI*.2,k=i%2?r*.4:r;g.lineTo(x+sin(a)*k,y-cos(a)*k)}g.fill()}
 });
 part(b,silk,-1.43,5.98,0,2.87,1.91,.041,geos.box,-.164);

 for(let k=0;k<4;k++){let a=PI/4+PI/2*k,x=cos(a)*7.57,z=sin(a)*7.57;
 let p=block(x,.41,z,1.4,.82,1.4,0x445c32,'flower');bush(p,x,1.29,z,1.69,0x39572c,1.42);
 for(let j=0;j<9;j++)bush(p,x+cos(j*.698)*2.3,.53,z+sin(j*.698)*2.3,.84,0x677829,.67)}
 });
 for(let j=0;j<4;j++)for(let k=0;k<9;k++){let a=j*PI/2+.219+k*.142;placeBlock(1096+31*cos(a),325+31*sin(a),a,()=>piece(0,.28,0,.55,.56,1.69,0x627635,'flower'))}
}
function gardens(){
 // Fountain amphitheatre, facing the long parterre.
 placeBlock(...A(0,0),L,()=>{
 for(let j=0;j<6;j++){let r=(j+1)*.72,b=block(0,.04+(6-j)*.024,0,r*1.42,.08,r*1.42,trim,'step');part(b,j%2?0x9e9989:chalk,0,0,0,r,.08,r,geos.cyl)}
 });
 for(let i=0;i<30;i++){let a=(i+.5)*PI/30+PI/2;
 let c=cos(a),s=sin(a);
 for(let j=0;j<6;j++){
 let r=38+j*2.07;
 placeBlock(...A(r*c,r*s),a+L,()=>{let q=piece(0,.094*(j+1),0,.77,.188*(j+1),r*.0384,j===5?0x96514b:trim,'step');part(q,chalk,0,q.h/2,0,.78,.062,r*.0386)});
 }}
 for(let i=0;i<15;i++){let a=(i+.5)*PI/15+PI/2;
 placeBlock(...A(52*cos(a),52*sin(a)),a+L,()=>{if(i!==7)piece(0,.87,0,.61,1.74,3.92,0x9d564e,'flower');
 let b=block(0,.72,0,.67,1.44,.67,0x4b7d46,'flower');bush(b,0,1.53,0,1.21,0x4e682f,1.36)})
 }
 for(let x of [97,191,285]){
 for(let k of [-1,1]){
 for(let i=0;i<11;i++){let a=k<0?i*.286:i*.286+PI;
 placeBlock(...A(x+k*14+9*cos(a),9*sin(a)),L+a,()=>piece(0,.38,0,1.25,.76,1,0x637e32,'flower'))}
 for(let i of [-1,1])placeBlock(...A(x+k*29,i*12),L,()=>{let b=block(0,.7,0,1.14,1.4,1.14,0x416735,'flower');bush(b,0,.76,0,1.05,0x456536,.98)});
 for(let i=-2;i<=2;i++)placeBlock(...A(x+7*i,k*17.6),L,()=>{let b=block(0,.6,0,.81,1.2,.81,0x6b7531,'flower');bush(b,0,.56,0,.63,0x5e722d,.63)});
 for(let i=0;i<4;i++)placeBlock(...A(x+k*(34+i*1.4),0),L,()=>piece(0,.069*(i+1),0,.514,.138*(i+1),12.13,trim,'step'));
 }
 }
}
function east(){
 // Distinct white loop canopy and twin sandstone piers.
 placeBlock(...E(0,103),HE,()=>{
 for(let s of [-1,1]){
 let q=piece(s*8.35,4.95,0,2.45,9.9,3.68,sunstone,'gate',null,facades[7]);
 part(q,blue,0,0,0,.29,9.91,3.81);
 for(let k=0;k<9;k++)part(q,0xb3a287,0,-4.63+1.125*k,0,2.48,.035,3.73);
 piece(s*12.56,5.31,0,10.9,.67,4.56,pale,'roof',q);
 let b=piece(s*15.34,2.45,0,5.46,4.91,3.87,sunstone,'gate');
 for(let i of [-1,0,1]){part(b,pale,i*1.7,0,0,1.51,4.48,4.15);part(b,blue,i*1.7,0,0,1.29,4.17,4.22)}
 for(let i=0;i<=24;i++){let a=PI*i/24;let u=17.91+2.56*sin(a);part(b,pale,s*(u-15.34),.29+2.56*cos(a),0,.57,.45,4.52)}
 for(let j=0;j<4;j++){let p=block(s*(10.2+j*1.32),.26,2.91+j*1.83,.45,.52,.45,trim,'flower');part(p,trim,0,0,0,.28,.28,.28,pod)}
 }
 piece(0,5.31,0,14.58,.67,4.55,pale,'bridge')
 });
 for(let i=0;i<40;i++){
 let a=TAU*(i+.5)/40,r=39;
 placeBlock(...E(r*cos(a),r*sin(a)),HE+a,()=>{
 let q=piece(0,3.6,0,4.36,.57,2.59,trim,'bridge');
 for(let s of [-1,1]){part(q,steel,s*2.09,.91,0,.06,.08,2.54);part(q,steel,s*2.09,.48,0,.06,.06,2.54);part(q,steel,s*2.09,.63,.01,.074,.84,.08)}
 if(i%4===0){let p=[q.x,q.z];if(abs(cos(a))>.21&&i!==20)piece(p[0],1.74,p[1],.65,3.48,.65,trim,'pillar',q)}
 })
 }
 for(let s of [-1,1])for(let i=0;i<5;i++)placeBlock(...E(s*(45+i*10),0),HE,()=>{
 let b=piece(0,3.6,0,3.64,.57,4.25,trim,'bridge');
 for(let t of [-1,1])part(b,steel,0,.92,t*2.1,3.68,.08,.08);
 if(i%2===0&&!(s===-1&&i===0))piece(0,1.74,1.66,.52,3.48,.52,trim,'pillar',b)
 });
 for(let k=0;k<9;k++)placeBlock(...E(0,-46-7*k),HE,()=>{let y=3.51-k*.41;let p=block(0,y,0,5,.29,2.57,trim,'ramp');part(p,trim,0,0,0,5,.29,2.61,geos.box,0,-.161);p.k=k});
 for(let i of [-1,1])wing(...E(67+20*i,-69),31,35,6,6,HE,{front:1,grid:true});
 wing(...E(66,-69),18,36,6,9,HE,{name:'美盛楼'});
 wing(...E(127,25),76,33,9,5,HE+PI/2,{name:'美泽楼'});
 wing(...E(-56,-79),96,37,3,4,HE,{name:'兰馨园'});
 placeBlock(...E(-56,-79),HE,()=>{for(let s of [-1,1])piece(9.83*s,9,0,14.4,.55,13.6,blue,'roof',null,panelBlue);piece(0,9.6,0,7.6,.6,13.93,steel,'roof')});
 for(let i=0;i<4;i++)wing(...E(-192+i*23,-67),58,18,6,6,HE+PI/2,{name:i===0?'兰园':''});
 wing(...E(-89,61),72,29,6,6,HE,{name:'文学院'});
 for(let [u,t]of [[1746,462],[1800,454],[1796,512]])wing(u,t,29,34,14,11,HE);
 wing(1841,747,39,42,13,4,HE,{name:'和谐校区'});
}

function athletics(){
 for(let [u,t,w,d]of pitches){
 let a=u===1599?HE:0;
 for(let s of [-1,1])placeBlock(...uv(0,s*d*.303,a,u,t),a,()=>{
 let q=piece(0,2.01,0,5.56,.115,.115,pale,'bridge');
 for(let k of [-1,1]){piece(k*2.71,1,0,.116,2,.12,pale,'pillar',q);part(q,steel,k*2.71,-1.94,s*.62,.12,.11,1.38)}
 for(let j=-6;j<=6;j++)part(q,pale,j*.439,-1,s*1.12,.032,1.91,.032);
 for(let j=0;j<6;j++)part(q,pale,0,-.3*j-.2,s*1.12,5.47,.034,.034)
 });
 if(u===1599)continue;
 for(let s of [-1,1])for(let i=0;i<14;i++){
 let z=t+(i-6.5)*8;
 placeBlock(u+s*(w*.5+3),z,0,()=>{
 if(u===511){if(s<0){let q=piece(0,1.44,0,.09,2.88,.09,steel,'lamp');for(let j=0;j<4;j++)part(q,steel,0,-1.1+j*.78,0,.05,.04,2.89)}return}
 for(let j=0;j<7;j++){let b=piece(s*j*.7,(.52+j*.461)/2,0,.71,.52+j*.461,2.9,trim,'step');if(i%5!==0)for(let l=-2;l<=2;l++)part(b,[0x3889b2,0xf5e9c8,0xe4aa3b,0xefe8cf,0x2492b2][Math.floor(i/3)],0,b.h*.5+.12,l*.55,.47,.21,.46)}
 if(i>3&&i<10&&s===-1){let q=piece(s*4.53,4.5,0,.34,9,.4,pale,'pillar');piece(s*2,9.04,0,7.8,.29,2.95,pale,'roof',q)}
 })
 }
 for(let s of [-1,1])for(let k of [-1,1])placeBlock(u+k*w*.491,t+s*d*.38,0,()=>{
 let p=block(0,6.35,0,.32,12.7,.32,steel,'lamp');part(p,steel,0,0,0,.123,12.7,.123,post);part(p,dark,0,6.16,0,2.83,1.13,.36);for(let y of [5.97,6.45])for(let j=-2;j<=2;j++)part(p,white,j*.55,y,0,.4,.34,.44)
 })
 }
 for(let x=-2;x<=2;x++)for(let z of [-1,0,1])for(let s of z===1?[0]:[-1,1])placeBlock(...uv(x*32,z*41+s*17.66,-.61,1169,688),-.61,()=>{
 let p=piece(0,1.4,0,.12,2.8,.12,0x336c5b,'lamp');
 if(s){part(p,pale,0,1.38,-s*.27,1.79,1.13,.13);part(p,0xcd4837,0,1.17,-s*.54,.51,.08,.45)}
 else{for(let j=0;j<5;j++)part(p,j===4?pale:steel,0,-1.3+.239*j,0,8.3,.04,.05)}
 });
 for(let k of [-1,0,1])wing(...uv(k*27,0,.42,1280,548),27,51,3,k?12:9,.42,{name:k?'':'体育馆'});
 placeBlock(1280,548,.42,()=>{for(let k of [-1,0,1])piece(k*9.76,9.17,0,8.91,1.14,19.42,pale,'roof')});
}
function district(){
 for(let i=0;i<3;i++){quad(97+i*94,87,['建业楼','建德楼','建安楼'][i],1);if(i===0)wing(...A(97,-83),69,47,5,5,L,{name:'建工楼',grid:true});else quad(97+i*94,-83,i===1?'建和楼':'建材楼',-1)}
 wing(...A(48,224),163,31,6,0,L,{name:'筑美楼',grid:true,front:-1});
 for(let s of [-1,1])wing(...A(48+s*64,263),52,32,5,3,L+PI/2);
 for(let i=0;i<3;i++)wing(...A(194,190+i*35),72,19,5,3,L,{name:i?'':'筑建楼',grid:true});
 wing(...A(282,191),64,26,5,5,L,{name:'筑居楼'});
 wing(...A(310,222),35,25,4,0,L+PI/2);
 wing(1063,789,64,42,4,5,L+PI/2,{name:'筑雅楼'});wing(599,695,33,16,2,1,L,{name:'致用楼'});
 wing(648,435,76,47,3,12,L,{name:'文体中心'});
 placeBlock(648,435,L,()=>{
 piece(0,4.4,0,27.92,3.01,16.92,blue,'wall',null,facades[4]);piece(0,8.95,0,28.51,1.08,17.82,chalk,'roof');
 for(let k of [-1,1])piece(k*6.88,9.68,0,13.92,.45,17.86,pale,'roof')
 });
 for(let j=0;j<3;j++)for(let [x,z]of [[229,260],[642,278],[735,286]])wing(x,z+j*37,x===229?74:66,19,5,1,.038,{name:j===0?(x===229?'竹园':x===642?'梅园':''):''});
 for(let j=0;j<4;j++)wing(252,406+j*35,76,19,5,1,.04,{name:j===0?'菊园':''});
 for(let j=0;j<3;j++)for(let x of [326,365])wing(x,246+j*55,26,19,5,6,0);
 for(let j=0;j<5;j++)wing(426,311+j*58,35,19,5,1,PI/2);
 wing(355,434,55,58,3,6,0,{name:'研芳园'});wing(353,496,58,32,3,1,0,{name:'生活服务区'});
 wing(537,295,67,41,3,1,.18,{name:'梅香园'});placeBlock(537,295,.18,()=>piece(0,8.76,0,23.9,.51,14.9,0x388dbc,'roof'));
 wing(559,447,39,13,2,1,PI/2,{name:'校园商街'});
 for(let i=0;i<3;i++)for(let j=0;j<5;j++)wing(563+115*j,869+i*51,79,16,5,j%2?11:6,0);
 for(let x of [607,709,821,922])wing(x,1000,77,15,5,6,0);
 for(let x of [396,425,449])for(let t of [660,704])wing(x,t,23,18,6,11,0);
 for(let [x,z,a,name]of [[1104,910,-.57,'南门'],[364,636,-.36,'西门']])placeBlock(x,z,a,()=>{
 for(let s of [-1,1])piece(s*6.74,3,0,1.17,6,2.5,trim,'gate');let b=piece(0,5.82,0,15,1.25,2.66,steel,'bridge');decal(b,tag(name),0,5.82,1.34,5.1,1.15)
 });
 for(let s of [-1,1])for(let j=-6;j<=6;j++){
 let delta=j*6.47,u=1407+delta,t=540+.062*delta;
 placeBlock(u-.68*s,t+s*(11.3+max(0,abs(j)-4)*1.57),.062+(abs(j)>4?.24*Math.sign(j)*s:0),()=>{
 let y=hill(u,t),h=Math.max(.79,.44-y),p=piece(0,y+h*.5-.25,0,2.63,h+.61,.45,trim,'wall',null,facades[7]);
 p.trench=true;part(p,0x486279,0,h*.5-.55,0,2.66,.18,.5);
 part(p,pale,0,h*.5+.34,0,2.68,.17,.59);
 part(p,steel,0,-h*.5+.63,0,2.66,.26,.52);
 if(j%2===0&&abs(j)<6)part(p,white,0,h*.5-1.11,-.244*s,1.25,.14,.12);
 },0)
}
 // Elevated crossing over a recessed connecting path.
 placeBlock(1407,540,.535,()=>{
 for(let j=-2;j<=2;j++){let b=piece(0,-.27,j*4.32,15.3,.54,4.37,0x60666b,'bridge');b.street=true;
 for(let s of [-1,1]){part(b,trim,s*7.48,.64,0,.23,.83,4.42);part(b,pale,s*7.48,1.12,0,.12,.11,4.41)}
 part(b,0xead49e,0,.28,0,.13,.012,4.35)}
 },0);
}
const nearLine=(x,z,gap)=>streets.some(([width,...p])=>{
 for(let i=0;i<p.length-2;i+=2){let a=p[i],b=p[i+1],c=p[i+2]-a,d=p[i+3]-b;
 let t=clamp(((x-a)*c+(z-b)*d)/(c*c+d*d),0,1);
 if((x-a-t*c)**2+(z-b-t*d)**2<(width*.5+gap)**2)return true}return false});
function plant(u,t,k=0,scale=1,force=false){
 let X=WX(u),Z=WZ(t);if((abs(u-1096)<85&&abs(t-247)<16)||((u-1608)**2+(t-771)**2<55**2)||insideHall(X,Z,.43)||nearCourse(X,Z,3.76)||(!force&&nearLine(u,t,3.4)))return;
 placeBlock(u,t,0,()=>{
 if(k===4){let h=(5.2+rand()*1.9)*scale,b=block(0,h/2,0,.44,h,.44,0x44563e,'tree');trees.push(b);part(b,0x403532,0,-h*.28,0,.16,h*.52,.16,post);for(let i=0;i<3;i++)part(b,[0x214e37,0x315739,0x395f44][i],0,(i-1)*h*.18,0,(1.18-i*.22)*scale,h*.63,(1.15-i*.19)*scale,pine)}
 else if(k===5)lamp(0,0);
 else tree(0,0,k,scale)
 })
}
function landscape(){
 function row(a,b,c,d,n,K,sz=1,force=false){for(let i=0;i<=n;i++)plant(lerp(a,c,i/n),lerp(b,d,i/n),K===9?(i%6?0:5):K,sz,force)}
 for(let r of [[197,186,967,223,48,9],[1020,270,1044,374,9,4,.68,true],[1047,386,1079,383,4,4,.79,true],[1114,384,1146,390,4,4,.86,true],[1182,213,1471,241,18,9],[193,102,1583,156,64,0],[431,252,437,603,22,9],[478,246,476,382,9,0],[468,641,569,786,13,9],[569,786,726,830,11,1],[1436,264,1410,453,19,4],[1117,841,1307,609,19,4],[1383,636,1570,761,14,9],[1674,767,1817,888,16,9],[1876,529,1922,745,14,4],[1223,271,1228,416,10,9],[1226,458,1367,517,10,1],[472,424,472,553,20,4,.74,true],[479,402,544,403,9,0],[1257,283,1424,285,18,1],[482,570,563,561,7,1],[1123,451,1173,461,5,0],[1019,302,1045,390,5,4],[1137,363,1146,390,4,4],[1061,393,1083,388,3,4,.81],[1112,388,1133,393,3,4,.82]])row(...r);
 for(let s of [-1,1]){
 for(let i=0;i<19;i++)plant(...A(49+15.1*i,33.5*s),i%6===3?5:i%5?1:0,.63);
 for(let i=0;i<=9;i++)plant(1096+s*(74+13*i),232+i*1.7,i%4?0:5,.82);
 for(let i=0;i<6;i++)plant(1096+s*(77+14*i),202,0,.7,true);
 for(let j=0;j<9;j++)plant(...A(-48,s*(8+9*j)),0,.68);
 for(let j=0;j<12;j++)plant(...A(49+22*j,139*s),j%3?4:1,.78);
 }
 for(let [x,z,r] of [[546,646,82],[674,738,65],[1149,514,43],[1372,259,26],[1703,500,47],[811,811,33],[436,821,61],[635,561,38],[1169,262,30],[1028,240,31],[1618,855,58],[1836,577,44],[827,335,29],[965,293,23],[1025,346,27],[1776,840,51]])for(let i=0;i<32;i++){let u=x+(rand()-.5)*r*1.85,t=z+(rand()-.5)*r*1.85;plant(u,t,i%4,.56+rand()*.53)}
 for(let j=0;j<3;j++)for(let k of [-1,1])for(let s of [-1,1]){let [x,z]=A(97+j*94+26*k,s*26);
 placeBlock(x,z,L+PI/2,()=>{let q=piece(0,.51,0,1.86,.13,.58,0x925437,'bench');part(q,0x8d5940,0,.36,.27,1.86,.45,.085);for(let i of [-1,1])part(q,steel,i*.69,-.26,0,.085,.53,.53)})}
 for(let k of [-1,1]){
 for(let i=0;i<13;i++)plant(...A(-50+i*6.5,k*(51+rand()*12)),i%4===1?1:0,.65+rand()*.42,true);
 for(let i=0;i<7;i++){let a=PI+k*(.42+i*.146);plant(...A(58*cos(a),58*sin(a)),i%3,.7,true)}
 for(let j=0;j<3;j++)for(let i=0;i<6;i++)plant(...A(58+94*j+i*14,k*32),i%2?1:0,.62+rand()*.24,true);
 for(let i=0;i<12;i++)plant(...E(k*63,49+i*6),i%2?0:1,.74);
 for(let i=0;i<12;i++)plant(...E(k*(60+i*8),-122),0,.87);
 for(let i=0;i<8;i++)plant(...E(86+k*14,2+i*9),i%2, .68);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++)plant(...A(78+94*j+(i%2)*35,k*(77+21*Math.floor(i/2))),i%2,.83)
}
for(let [x,z,a,name]of [[1047,264,PI,'图书馆  ↗'],[1154,268,PI,'体育场  ↖'],[1188,430,.12,'北 门  ↑'],[613,523,L,'厚德体育场'],[1307,545,.46,'和谐校区'],[1571,641,HE,'和合广场']]){
 placeBlock(x,z,a,()=>{let p=piece(0,1.56,0,.104,3.12,.104,steel,'sign');let b=piece(0,2.76,0,3.63,.91,.14,blue,'sign',p);decal(b,tag(name,false,'#195874','#f4fbfd'),0,2.76,.083,3.61,.89)})}
}
function skyline(){
 let cl=makeCanvas(256,768,g=>{g.fillStyle='#c2aea4';g.fillRect(0,0,256,768);
 for(let i=0;i<24;i++)for(let j=0;j<6;j++){g.fillStyle=i%4?'#d6cabe':'#ddd5ca';g.fillRect(j*43,i*32,42,29);g.fillStyle=rand()>.25?'#637784':'#a7b0ad';g.fillRect(j*43+7,i*32+6,28,18)}});
 for(let i=0;i<2;i++)for(let j=0;j<39;j++){
 let u=110+j*51,t=i===0?52-rand()*100:1081+rand()*123;
 if((j>20&&j<25||j<5)&&i===1)continue;
 let y=13+rand()*39,x=WX(u),z=WZ(t),b=block(x,y/2,z,12,y,9,trim,'wall');solid(b,cl);part(b,chalk,0,y*.5,0,12.38,.67,9.37)
 }
 for(let side of [-1,1])for(let k=0;k<21;k++){
 let x=side*(373+rand()*31),z=-190+k*19,y=16+rand()*36;
 let b=block(x,y*.5,z,13,y,12,trim,'wall');solid(b,cl);part(b,chalk,0,y*.5,0,13.54,1.32,12.47);
 if(k%3===0)part(b,steel,0,y*.5+.81,0,8.86,1.5,7.63)
}
for(let j=0;j<32;j++){let a=j/32*TAU;let m=ball(scene,0x779295,459*cos(a),-42,324*sin(a),111,44+rand()*15,79,true);m.castShadow=false}
}
function campus(){
 gatehouse();gardens();library();athletics();district();east();indexCampus();landscape();skyline();
 gridIndex.clear();gridCache.clear();indexCampus();
 let carSites=[[1030,164],[1210,204],[473,304],[660,486],[789,700],[1180,469],[1288,614],[1659,708],[1081,186],[1133,216],[1136,377],[502,743],[1346,498],[753,855],[1816,695],[580,263],[1308,480],[888,845],[959,978],[1380,595]];
carSites.forEach(([x,z],i)=>{let [X,Z]=findClear(WX(x),WZ(z),2.5);if(i!==8&&nearCourse(X,Z,5.6)){let ok=false;for(let k=0;k<30&&!ok;k++)for(let j=0;j<22;j++){let A=X+cos(j*TAU/22)*(4+k),B=Z+sin(j*TAU/22)*(4+k);if(!nearCourse(A,B,5.6)&&valid(A,B,2.65)){X=A;Z=B;ok=true;break}}if(!ok)throw new Error('No roadside parking')};makeCar(X,Z,i===8?3.913:[1.62,2.58,.965][i%3],i===8?0:i%3,i===8?0xf55916:[0x476581,0x993632,0xdbd0b6,0x3d6057][i%4])});
 finishWorld()
}
campus();
const gate=group();for(let s of [-1,1])box(gate,gold,s*4.55,1.92,0,.106,3.84,.106);box(gate,gold,0,3.85,0,9.19,.073,.076);
let glow=new T.PointLight(0xff7620,0,14);scene.add(glow);
const homes=cars.map(b=>[b.x,b.z,b.a]);


let camDir=v(),camRight=v(),aimTarget=v(),cameraPivot=v(),sway=0;
function ray(o,d,b){
if(b.angle){let c=cos(b.angle),s=sin(b.angle),x=o.x-b.x,z=o.z-b.z;o={x:b.x+c*x+s*z,z:b.z+c*z-s*x,y:o.y};d={x:c*d.x+s*d.z,z:c*d.z-s*d.x,y:d.y}}

let ex=b.type==='tree'?.42:b.w/2,ez=b.type==='tree'?.42:b.d/2;
let start=0,end=220;
for(let k of ['x','y','z']){let t=o[k]-b[k],h=k==='x'?ex:k==='y'?b.h/2:ez;
if(abs(d[k])<1e-6){if(abs(t)>h)return 999;continue}
let a=(-t-h)/d[k],e=(h-t)/d[k];start=max(start,min(a,e));end=min(end,max(a,e));if(start>end)return 999}
return start
}
function carRay(o,d,b){let local=o.clone().sub(b.root.position).applyAxisAngle(v(0,1,0),b.a),dir=d.clone().applyAxisAngle(v(0,1,0),b.a);return ray(local,dir,{x:0,y:b.height/2,z:0,w:2.24,h:b.height,d:4.79})}
let chase=0,lookBack=false,lastLook=0;
function cameraMove(dt){
let a=yaw+(car&&lookBack?PI:0),p=pitch,dist,offset,height;
if(title){
a=PI+.238+.012*sin(clock*.26);p=portrait?-.095:-.041;
dist=portrait?4.85:4.79;offset=portrait?-.38:-2.055;height=portrait?1.16:1.43;
}else{
chase=lerp(chase,car?1:0,1-Math.exp(-dt*6));dist=lerp([4.73,3.21,7.24][camMode],7.65+abs(car?.v||0)*.041,chase)+(portrait?1.85:0);
height=lerp(1.57,1.68,chase);offset=(portrait?.83:.76)*(1-chase);
}
camera.fov=(portrait?70:title?48:58)+(car?abs(car.v)*.24:0);camera.updateProjectionMatrix();
camDir.set(sin(a)*cos(p),-sin(p),-cos(a)*cos(p));camRight.set(cos(a),0,sin(a));
cameraPivot.set(P.x,P.y+height,P.z);
let move=camDir.clone().multiplyScalar(-dist).addScaledVector(camRight,offset),length=move.length();move.normalize();
if(!title)for(let b of around(P.x,P.z))if(b.live&&abs(b.x-P.x)<16&&abs(b.z-P.z)<16&&!['tree','lamp','step','bridge'].includes(b.type)){
let h=ray(cameraPivot,move,b);if(h>.1)length=min(length,max(.55,h-.21))
}
camera.position.copy(cameraPivot).addScaledVector(move,length);camera.position.y=max(camera.position.y,floor(camera.position.x,camera.position.z)+.28);
camera.position.y+=(R()-.5)*sway;camera.position.x+=(R()-.5)*sway;
camera.lookAt(aimTarget.copy(camera.position).add(camDir));camera.updateMatrixWorld();
sky.position.copy(camera.position);player.visible=!car&&length>1.02;
sun.position.set(P.x+31,58,P.z-36);sun.target.position.set(P.x,0,P.z)
}
let lastShadow=-1;
function render(dt){
for(let c of cars)if(c!==car)c.root.visible=c.alive&&abs(c.x-P.x)<115&&abs(c.z-P.z)<115;
player.position.set(P.x,P.y,P.z);animateBody(dt);cameraMove(dt);clearSight();headlight();
if(lastShadow<0||!title&&clock-lastShadow>(downgrade===2?.48:mobile?.2:.10)){renderer.shadowMap.needsUpdate=true;lastShadow=clock}
sky.material.uniforms.t.value=clock;renderer.render(scene,camera)
}
function titleFrame(dt){
P.a=.68+.14*sin(clock*.82);render(dt)
}
const stops=[
 ['龙翔北门',1096,160,11.8,1096,252,.245,1096,179],
 ['城建广场',1120,248,21,1090,368,.392,1096,273],
 ['教学中轴',...A(330,0),27,...A(-82,0),.278,...A(267,0)],
 ['喷泉 · 图书馆',...A(90,-11),29,...A(-81,0),.422,...A(33,0)],
 ['山顶操场',608,475,29,421,482,.349,536,491],
 ['和谐校门',...E(0,177),12,...E(0,84),.24,...E(0,130)],
 ['和合环廊',...E(-42,72),23,...E(0,-20),.44,...E(0,31)]
];
let sight=-1,viewA=0,viewP=0,viewZoom=0;
let nearFoliage=new Set();
function clearSight(reset=false){
 let next=new Set();
 if(!reset){
 let c=camera.position,dx=c.x-P.x, dz=c.z-P.z,ds=dx*dx+dz*dz;
 if(ds>.01)for(let b of around(P.x,P.z))if(b.type==='tree'&&b.live){
 let t=clamp(((b.x-P.x)*dx+(b.z-P.z)*dz)/ds,.04,1);
 let r=b.h*.37;
 if((P.x+t*dx-b.x)**2+(P.z+t*dz-b.z)**2<r*r&&c.y<b.y+b.h*.65&&P.y<b.y+b.h*.6){next.add(b);if(!nearFoliage.has(b))setBlock(b,blank)}
 }
 }
 for(let b of nearFoliage)if(b.live&&!next.has(b))setBlock(b,null);
 nearFoliage=next
}
function surface(x,z,level){
 let y=floor(x,z);
 if(level>=-.49&&abs(x-WX(1407))<16&&abs(z-WZ(540))<16){
 for(let b of around(x,z))if(b.street&&b.live&&overlaps(x,z,b,.09))y=max(y,0)
 }
 return y;
}
function tour(i){clearSight(true);
 sight=(i+7)%7;let [n,x,z,h,u,t,p]=stops[sight];viewA=atan2(u-x,z-t);viewP=p;viewZoom=0;
 menu(null);$('title').style.display='none';$('ui').style.display='none';$('nav').style.display='none';$('tour').style.display='flex';
 $('where').textContent=n;$('count').textContent='0'+(sight+1)+'  /  07';gate.visible=false;
 if(rpm)rpm.gain.value=0;lastShadow=-1;
}
function endTour(land=false){
 let [,x,z,h,u,t,p,X,Z]=stops[sight];sight=-1;release();$('tour').style.display='none';$('nav').style.display='flex';
 if(land){if(title)start();warp(WX(X),WZ(Z));yaw=viewA;P.a=yaw-PI+.48;pitch=.048;minimap();chime()}
 $('title').style.display=title?'block':'none';$('ui').style.display=title?'none':'block';lastShadow=-1;
}
function see(){
 let [n,x,z,h]=stops[sight],c=cos(viewP),Y=floor(WX(x),WZ(z))+h;
 camera.position.set(WX(x),Y,WZ(z));camDir.set(sin(viewA)*c,-sin(viewP),-cos(viewA)*c);
 camera.lookAt(aimTarget.copy(camera.position).add(camDir));camera.fov=(portrait?77:59)+viewZoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 sky.position.copy(camera.position);player.visible=false;headLamp.intensity=0;
 let X=camera.position.x+camDir.x*29,Z=camera.position.z+camDir.z*29;
 sun.position.set(X+31,58,Z-36);sun.target.position.set(X,0,Z);
 for(let c of cars)c.root.visible=c.alive&&hypot(camera.position.x-c.x,camera.position.z-c.z)<95;
 if(lastShadow<0||dragging&&clock-lastShadow>.21){renderer.shadowMap.needsUpdate=true;lastShadow=clock}
 renderer.render(scene,camera)
}
$('fly').onclick=$('air').onclick=()=>tour(0);$('nextV').onclick=()=>tour(sight+1);$('prevV').onclick=()=>tour(sight-1);$('closeV').onclick=()=>endTour();$('land').onclick=()=>endTour(true);

let prev=performance.now(),mapClock=0;
let avgTime=16,slowCount=0,downgrade=0;
function tuneQuality(now,dt){
 avgTime=lerp(avgTime,dt*1000,.11);
 if(avgTime>36&&++slowCount>15&&downgrade<2){
 slowCount=0;downgrade++;renderer.setPixelRatio(max(.68,min(renderer.getPixelRatio()*.79,1.13)));renderer.setSize(W,H,false);
 if(downgrade===2)renderer.shadowMap.autoUpdate=false;
 }
}
function loop(now){
let dt=min(.095,max(0,(now-prev)/1000));prev=now;
if(!paused){tuneQuality(now,dt);if(sight>=0){clock+=dt;see()}else if(title){clock+=dt;titleFrame(dt)}else{let pieces=Math.ceil(dt/.035)||1;for(let j=0;j<pieces;j++){clock+=dt/pieces;tick(dt/pieces)}render(dt);mapClock+=dt;if(mapClock>.075){minimap();mapClock=0}}}
requestAnimationFrame(loop)
}
$('load').style.display='none';requestAnimationFrame(loop);


gate.visible=false;
let audioCtx,master,motor,rpm,sound=true;
function audioOn(){
 if(!sound)return;
 try{
 if(!audioCtx){let c=audioCtx=new (window.AudioContext||window.webkitAudioContext)();master=c.createGain();master.gain.value=.47;master.connect(c.destination);
 motor=c.createOscillator();motor.type='sawtooth';rpm=c.createGain();rpm.gain.value=0;let lp=c.createBiquadFilter();lp.frequency.value=240;motor.connect(lp).connect(rpm).connect(master);motor.start()}
 if(audioCtx.state==='suspended')audioCtx.resume()
 }catch(e){}
}
function tone(f,end,len,vol=.15,type='sine',delay=0){
 let c=audioCtx;if(!c||!sound||!master)return;let t=c.currentTime+delay,g=c.createGain(),o;
 if(type==='noise'){o=c.createBufferSource();let a=o.buffer=c.createBuffer(1,Math.ceil(c.sampleRate*len),c.sampleRate),d=a.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;let filter=c.createBiquadFilter();filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(end,t+len);o.connect(filter).connect(g)}
 else{o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);o.connect(g)}
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);g.connect(master);o.start(t);o.stop(t+len)
}
function chime(){tone(620,622,.27);tone(932,930,.37,.13,'sine',.09)}
let msgUntil=0,damage=0,combo=0,chainTime=0,shotWait=0,mode=0,grounded=true;
function notice(s,n=2){$('notice').textContent=s;$('notice').style.opacity=1;msgUntil=clock+n}
const blank=new T.Matrix4().makeTranslation(0,-990,0),dustMat=lit(0xffae42),flashMat=lit(0xfff2ae),smokeMat=mat(0x625649),falling=[];
const debris=new T.InstancedMesh(geos.box,new T.MeshStandardMaterial({roughness:.89}),500);scene.add(debris);debris.frustumCulled=false;debris.count=0;
function bits(x,y,z,col,n=8,force=1){
 for(let i=0;i<n;i++){
 let a=R()*TAU,s=(1+R()*10)*force,w=.09+R()*.46;
 trash.push({x,y,z,vx:cos(a)*s,vy:(2+R()*10)*force,vz:sin(a)*s,w,h:w*(.25+R()*.65),d:w*(.4+R()*1.2),t:1.7+R()*2.4,spin:R()*11-5.5,c:new T.Color(i%6===0?0x81a9b4:col).multiplyScalar(.6+R()*.53)})
 }if(trash.length>500)trash.splice(0,trash.length-500)
}
function setBlock(b,m){for(let [s,i] of b.parts){s.m.setMatrixAt(i,m?m:s.items[i]);s.m.instanceMatrix.needsUpdate=true}}
function breakBlock(b,o){
 if(!b.live)return;nearFoliage.delete(b);damage++;b.live=false;b.timer=-1;
 let isTree=b.type==='tree'||b.type==='lamp';
 if(isTree){let a=atan2(b.x-o.x,b.z-o.z);falling.push({b,t:0,axis:v(cos(a),0,-sin(a))})}
 else setBlock(b,blank);
 bits(b.x,isTree?1:b.y,b.z,b.col,b.type==='wall'?15:6,.8);
 for(let k of b.children)if(k.live&&k.timer<0)k.timer=.09+R()*.17
}
function puff(x,y,z,s,l,m,vy=0){
 if(bursts.length>85)return;
 let q=ball(scene,m,x,y,z,s,s,s,true);q.castShadow=q.receiveShadow=false;bursts.push({q,l,t:l,s,vy})
}
function blast(o,r){
 let count=damage;
 for(let b of blocks)if(b.live&&abs(b.x-o.x)<r+b.w*.5&&abs(b.z-o.z)<r+b.d*.5&&hypot(max(0,abs(b.x-o.x)-b.w*.5),max(0,abs(b.y-o.y)-b.h*.5),max(0,abs(b.z-o.z)-b.d*.5))<r)breakBlock(b,o);
 for(let b of cars)if(b!==car&&b.alive&&hypot(b.x-o.x,b.z-o.z,o.y-b.root.position.y-1)<r+1.25){
 b.alive=b.root.visible=false;bits(b.x,1,b.z,b.col,26);damage++;puff(b.x,1,b.z,2,.42,dustMat,2)
 }
 if(o.y-floor(o.x,o.z)<r*.8){crater(o.x,o.z,r*1.1);bits(o.x,o.y,o.z,0x786a59,14)}
 if(damage>count){combo=clock-chainTime<3.3?combo+1:1;chainTime=clock;notice((combo>1?combo+' 连击   /   ':'')+'击碎 '+(damage-count)+' 处',1.3)}
 let dist=hypot(P.x-o.x,P.z-o.z);sway=.42/(1+dist*.05);glow.position.copy(o);glow.position.y+=1;glow.intensity=180;
 tone(109,23,1,.68,'triangle');tone(2600,90,.96,.52,'noise');tone(480,54,1.5,.36,'noise',.11);
 puff(...o.toArray(),r*.63,.21,flashMat);
 for(let i=0;i<16;i++){let a=R()*TAU,s=R()*r*.54;puff(o.x+sin(a)*s,o.y+R()*2,o.z+cos(a)*s,r*(.14+.22*R()),i%2?.39+R()*.17:.8+R(),i%2?dustMat:smokeMat,1.5+R()*3)}
}
function trace(o,d,limit){
 let n=limit;
 for(let b of blocks)if(b.live&&abs(b.x-o.x)<n+b.w&&abs(b.z-o.z)<n+b.d)n=min(n,ray(o,d,b));
 for(let b of cars)if(b.alive&&b!==car)n=min(n,carRay(o,d,b));
 for(let i=0;i<n;i+=.26)if(o.y+i*d.y<floor(o.x+i*d.x,o.z+i*d.z)){n=i;break}
 return n
}
const modes=['火箭筒','三连散射','重型火箭'],reloads=[.56,.94,1.3];
function shoot(clickDir){
 if(shotWait>0||title||paused)return;
 P.a=yaw;weaponTimer=3.2;recoil=1;shotWait=reloads[mode];
 let dir=clickDir||camDir.clone(),target=camera.position.clone().addScaledVector(dir,trace(camera.position,dir,200));
 let muzzle=v(P.x,P.y+(car?car.height+.35:1.24),P.z).addScaledVector(camRight,car?0:.48);
 let path=target.sub(muzzle).normalize();
 for(let i=mode===1?-1:0;i<=(mode===1?1:0);i++){
 let d=path.clone().addScaledVector(camRight,i*.115).normalize(),q=group();q.position.copy(muzzle);q.quaternion.setFromUnitVectors(v(0,0,1),d);
 box(q,flashMat,0,0,0,.115,.115,.77);ball(q,dustMat,0,0,-.42,.12,.12,.3,true);
 shells.push({q,d,r:[5.7,4.4,10.4][mode],t:0})
 }
 tone(890,68,.48,.34,'noise');tone(175,40,.31,.4,'triangle');sway=.12
}
function effects(dt){
 glow.intensity*=Math.exp(-11*dt);sway*=Math.exp(-10*dt);
 for(let i=shells.length-1;i>=0;i--){
 let s=shells[i],p=s.q.position,l=dt*66,n=trace(p,s.d,l+.001);
 p.addScaledVector(s.d,min(n,l));s.t+=dt;
 if(n<=l||s.t>3.15){if(n<=l)blast(p,s.r);scene.remove(s.q);shells.splice(i,1)}
 else puff(...p.toArray(),.145,.29,smokeMat,.3)
 }
 for(let b of blocks)if(b.live&&b.timer>=0&&(b.timer-=dt)<=0){breakBlock(b,P);if(R()<.25)tone(800,87,.33,.09,'noise')}
 for(let i=falling.length-1;i>=0;i--){
 let f=falling[i],b=f.b;f.t+=dt;
 if(f.t>1.35){setBlock(b,blank);falling.splice(i,1);continue}
 let m=new T.Matrix4().makeTranslation(b.x,floor(b.x,b.z)-max(0,f.t-.9)*5,b.z).multiply(new T.Matrix4().makeRotationAxis(f.axis,min(1.52,f.t*f.t*2))).multiply(new T.Matrix4().makeTranslation(-b.x,-floor(b.x,b.z),-b.z));
 for(let [s,j] of b.parts){s.m.setMatrixAt(j,m.clone().multiply(s.items[j]));s.m.instanceMatrix.needsUpdate=true}
 }
 for(let i=bursts.length-1;i>=0;i--){let b=bursts[i];b.t-=dt;if(b.t<=0){scene.remove(b.q);bursts.splice(i,1);continue}b.q.position.y+=b.vy*dt;b.q.scale.setScalar(b.s*(b.t/b.l)**.68)}
 for(let i=trash.length-1;i>=0;i--){let b=trash[i];b.t-=dt;if(b.t<=0){trash.splice(i,1);continue}
 b.x+=b.vx*dt;b.z+=b.vz*dt;b.vy-=23*dt;b.y+=b.vy*dt;let y=floor(b.x,b.z)+b.h*.48;
 if(b.y<y){b.y=y;b.vy*=-.27;b.vx*=.7;b.vz*=.7;b.spin*=.82}
 
 }
 debris.count=trash.length;for(let i=0;i<trash.length;i++){let b=trash[i];dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(b.t*b.spin,b.t*b.spin*.68,0);dummy.scale.set(b.w,b.h,b.d).multiplyScalar(min(1,b.t*2));dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);debris.setColorAt(i,b.c)}
 if(debris.count){debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true}
}

let keys={},joyX=0,joyY=0,near=null,point=0,raceTime=0,record=Infinity,restartAt=0,playingMap=false;
const key=k=>keys[k]?1:0;
function nearby(){
 let r=6.5;near=null;for(let c of cars)if(c.alive){let d=hypot(c.x-P.x,c.z-P.z);if(d<r){near=c;r=d}}
}
function overlaps(x,z,b,r){
 let dx=x-b.x,dz=z-b.z;if(abs(dx)>r+10||abs(dz)>r+10)return false;
 let a=b.angle||0;return abs(dx*cos(a)+dz*sin(a))<b.w*.5+r&&abs(dz*cos(a)-dx*sin(a))<b.d*.5+r
}
function valid(x,z,r=.46,y=0,ignore=null){
 if(abs(x)>356||abs(z)>176)return false;
 if(y===0)y=ignore?surface(x,z,ignore.root.position.y):floor(x,z);
 for(let b of around(x,z))if(b.live&&!(b.trench&&y>=-.5)&&b.type!=='step'&&b.type!=='bridge'&&b.type!=='ramp'&&y<b.y+b.h*.5-.12&&y+2>b.y-b.h*.5&&abs(b.x-x)<r+10&&abs(b.z-z)<r+10){
let a=b.angle||0,dx=x-b.x,dz=z-b.z;if(abs(dx*cos(a)+dz*sin(a))<r+b.w*.5&&abs(dz*cos(a)-dx*sin(a))<r+b.d*.5)return false}
 for(let c of cars)if(c.alive&&c!==ignore&&y<c.height+c.root.position.y-.08&&abs(x-c.x)<r+3&&abs(z-c.z)<r+3){
 let dx=x-c.x,dz=z-c.z;if(abs(dx*cos(c.a)+dz*sin(c.a))<1.1+r&&abs(dz*cos(c.a)-dx*sin(c.a))<2.34+r)return false}
 return true
}
function insideHall(x,z,margin=.65){
 for(let [u,t,w,d,a] of footprints){let dx=x-u,dz=z-t;if(abs(dx)>30||abs(dz)>30)continue;
 if(abs(dx*cos(a)+dz*sin(a))<w/2+margin&&abs(dz*cos(a)-dx*sin(a))<d/2+margin)return true}return false
}
function findClear(x,z,r=1,start=0,dir=0,ignore=null){
 for(let d=start;d<50;d+=.9)for(let j=0;j<18;j++){let a=dir+TAU*j/18,X=x+d*sin(a),Z=z-d*cos(a);if(!insideHall(X,Z,max(.8,r))&&valid(X,Z,r,0,ignore))return [X,Z]}
 return [startX,startZ]
}
function hopIn(c){
 car=c;P.x=c.x;P.z=c.z;P.y=c.root.position.y;P.vx=P.vz=P.vy=0;weaponTimer=0;pitch=.19;yaw=c.a;
 tone(72,160,.49,.12,'sawtooth');notice(carTypes[c.kind][0]+'  ·  驶过金色门开始计时',3);lastLook=0;point=0;restartAt=clock
}
function interact(){
 if(title||paused)return;
 if(car){let c=car;car=null;c.v=c.side=0;[P.x,P.z]=findClear(c.x,c.z,.5,2,c.a-PI/2);P.y=floor(P.x,P.z);P.a=c.a;pitch=.095;point=0;lookBack=false;chase=0;tone(146,34,.19,.35)}
 else{nearby();if(near)hopIn(near);else notice('靠近车辆，或暂停后召唤跑车')}
}
function foot(dt,x,z,sprint){
 let l=max(1,hypot(x,z)),speed=sprint?10.8:5.6;
 let vx=(x*cos(yaw)+z*sin(yaw))*speed/l,vz=(x*sin(yaw)-z*cos(yaw))*speed/l;
 P.vx=lerp(P.vx,vx,min(dt*15,1));P.vz=lerp(P.vz,vz,min(dt*15,1));
 if(weaponTimer>0)P.a+=ang(P.a,yaw)*min(1,dt*19);
 else if(x||z)P.a+=ang(P.a,atan2(vx,-vz))*min(dt*12,1);
 let X=P.x+P.vx*dt,Z=P.z+P.vz*dt;
 if(valid(X,P.z,.42,P.y))P.x=X;
 if(valid(P.x,Z,.42,P.y))P.z=Z;
 let y=floor(P.x,P.z);
 for(let b of around(P.x,P.z))if(b.live&&overlaps(P.x,P.z,b,.42)){
 let h=b.y+b.h/2;if(b.type==='ramp'){let u=(P.z-b.z)*cos(b.angle)-(P.x-b.x)*sin(b.angle);h+=.162*clamp(u,-1.23,1.23)}if(b.type==='step'||(b.type==='bridge'&&P.y>=h-.53)||h<=P.y+.29||b.type==='ramp'&&P.y>=h-.55)y=max(y,h)}
 for(let c of cars)if(c.alive&&P.y>c.height+c.root.position.y-.18){
 let dx=P.x-c.x,dz=P.z-c.z;if(abs(dx*cos(c.a)+dz*sin(c.a))<1.56&&abs(dz*cos(c.a)-dx*sin(c.a))<2.76)y=max(y,c.height+c.root.position.y)}
 P.vy-=22*dt;P.y+=P.vy*dt;grounded=P.y<=y;
 if(grounded){P.y=y;P.vy=0;if(keys.Space){P.vy=10.1;grounded=false;tone(190,390,.18,.1)}}
 let was=walk;walk+=hypot(P.vx,P.vz)*dt*1.94;if(grounded&&Math.floor(was/PI)!==Math.floor(walk/PI))tone(400,86,.095,.13,'noise')
}
function doRace(dt,c){
 let [x,z]=route[point],dis=hypot(c.x-x,c.z-z);
 let delta=ang(yaw,atan2(x-c.x,c.z-z)),dir=abs(delta)>2.38?'掉头':abs(delta)<.28?'直行':delta>0?'右转':'左转';
 gate.position.set(x,floor(x,z),z);let last=route[point?point-1:route.length-2];gate.rotation.y=atan2(x-last[0],z-last[1]);
 if(point)raceTime+=dt;
 if(dis<5.7&&clock>=restartAt){
 chime();if(!point){raceTime=0;msgUntil=0}point++;
 if(point===route.length){record=min(record,raceTime);notice('双校区一圈  '+raceTime.toFixed(2)+' 秒   最佳 '+record.toFixed(2),5);point=0;restartAt=clock+6}
 }
 gate.visible=clock>=restartAt;
 $('race').textContent=gate.visible?(point?'⚑ '+point+'/'+(route.length-1)+'   '+raceTime.toFixed(1)+' s   ·  ':'双校区计时  ·  ')+dir+' '+Math.ceil(dis)+' m':''
}
function drive(dt,x,z,boost){
 let c=car,[name,top,acc,turn]=carTypes[c.kind],drift=key('Space'),prevV=c.v;
 c.v+=dt*z*(z*c.v<0?32:acc*(boost?1.6:1));
 c.v*=Math.exp(-dt*(.12+(z?0:.58)+drift*1.18));c.v=clamp(c.v,-14,top*(boost?1.21:1));
 c.steer=lerp(c.steer,x,min(1,dt*8));let da=c.steer*turn*dt*clamp(c.v/6,-1,1)*(1+drift*.48)/(1+abs(c.v)*.018);c.a+=da;
 c.side=(c.side-c.v*da)*Math.exp(-dt*(drift?1.35:8));
 let vx=c.v*sin(c.a)+c.side*cos(c.a),vz=-c.v*cos(c.a)+c.side*sin(c.a);
 let count=Math.ceil(abs(c.v)*dt/.65)+1;
 for(let i=0;i<count;i++){
 let X=c.x+vx*dt/count,Z=c.z+vz*dt/count;
 let nx=X+sin(c.a)*Math.sign(c.v)*1.36,nz=Z-cos(c.a)*Math.sign(c.v)*1.36;
 if(abs(c.v)>8)for(let b of around(nx,nz))if(b.live&&abs(b.x-nx)<b.w*.5+1.15&&abs(b.z-nz)<b.d*.5+1.15&&['tree','lamp','flower','bench','sign'].includes(b.type)&&b.y-floor(nx,nz)<6){breakBlock(b,P);tone(945,60,.35,.21,'noise');c.v*=.89}
 if(valid(nx,nz,.97,0,c)&&valid(X,Z,1.02,0,c)){c.x=X;c.z=Z}
 else{if(abs(c.v)>2){tone(760,44,.37,.37,'noise');sway=.25;bits(nx,.7,nz,c.col,6,.5)}
 c.v*=-.27;c.side=0;break}
 }
 c.root.rotation.y=-c.a;c.root.position.set(c.x,surface(c.x,c.z,c.root.position.y),c.z);c.spin+=c.v*dt/.39;
 let ax=sin(c.a)*1.5,az=-cos(c.a)*1.5;
 c.root.rotation.order="YXZ";c.root.rotation.x=lerp(c.root.rotation.x,Math.atan((surface(c.x+ax,c.z+az,c.root.position.y)-surface(c.x-ax,c.z-az,c.root.position.y))/3),min(dt*14,1));
 c.root.rotation.z=lerp(c.root.rotation.z,Math.atan((surface(c.x-az,c.z+ax,c.root.position.y)-surface(c.x+az,c.z-ax,c.root.position.y))/3),min(dt*15,1));
 for(let wh of c.wh)wh.rotation.x=-c.spin;for(let a of c.front)a.rotation.y=-c.steer*.46;
 c.b.rotation.z=lerp(c.b.rotation.z,.07*c.steer*min(1,abs(c.v)/16),min(1,dt*7));c.b.rotation.x=lerp(c.b.rotation.x,clamp((c.v-prevV)*.05,-.08,.06),dt*5);
 P.x=c.x;P.z=c.z;P.y=c.root.position.y;
 if(abs(c.v)>6&&drift&&R()<.7)puff(P.x-1.8*sin(c.a),P.y+.31,P.z+1.8*cos(c.a),.4,.55,smokeMat,.68);
 if(clock-lastLook>.75&&abs(c.v)>.8){yaw+=ang(yaw,c.a)*min(dt*5,1);pitch=lerp(pitch,.19,dt*3)}
 doRace(dt,c)
}
function tick(dt){
 shotWait=max(0,shotWait-dt);weaponTimer-=dt;recoil*=Math.exp(-dt*9);
 let x=clamp(key('KeyD')-key('KeyA')+joyX,-1,1),z=clamp(key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+joyY,-1,1),boost=key('ShiftLeft')||key('ShiftRight');
 let steer=key('ArrowRight')-key('ArrowLeft');if(car)x=clamp(x+steer,-1,1);else yaw+=dt*steer*2.24;
 gate.visible=false;
 if(car)drive(dt,x,z,boost);else{foot(dt,x,z,boost);$('race').textContent=''}
 if(keys.KeyF)shoot();
 effects(dt);nearby();
 if(rpm){rpm.gain.setTargetAtTime(car?.10:0,audioCtx.currentTime,.08);motor.frequency.setTargetAtTime(car?39+(abs(car.v)%12)*5+abs(car.v)*1.24:39,audioCtx.currentTime,.04)}
 for(let b of cars){let d=hypot(P.x-b.x,P.z-b.z);for(let wheel of b.wh)for(let j=2;j<wheel.children.length;j++)wheel.children[j].visible=d<36}
 $('enter').classList.toggle('driving',!!car);$('enter').style.display=car||near?'block':'none';$('prompt').textContent=car?'下车':near?'驾驶'+carTypes[near.kind][0]:'';
 $('meter').textContent=car?Math.round(abs(car.v)*3.6):'∞';$('label').textContent=car?'KM/H · '+carTypes[car.kind][0]:modes[mode];
 $('charge').style.transform='scaleX('+clamp(1-shotWait/reloads[mode],0,1)+')';
 $('jump').textContent=car?'漂移':'跳跃';$('boost').textContent=car?'加速':'冲刺';
 $('tips').textContent=car?'W/S 油门倒车　A/D 转向　空格 漂移　Shift 加速':'WASD 移动　拖动视角　左键开火　Q 换弹种　M 地图';
 if(clock>msgUntil)$('notice').style.opacity=0;
}


function drawMap(big=false){
 let el=$(big?'big':'map'),g=el.getContext('2d'),n=el.width,s=big?n/720:car?1.35:2.6;
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#243644';g.fillRect(0,0,n,el.height);g.translate(n/2,el.height/2);g.scale(s,s);if(!big){g.rotate(-(car?car.a:yaw));g.translate(-P.x,-P.z)}
 g.drawImage(terrainCanvas,-360,-180,720,360);g.fillStyle='#0e1c2f55';g.fillRect(-360,-180,720,360);
 g.fillStyle='#e4dfd4';for(let b of blocks)if(b.live&&b.y-floor(b.x,b.z)<2.5&&['wall','stone','gate','pillar'].includes(b.type)){g.save();g.translate(b.x,b.z);g.rotate(b.angle||0);g.fillRect(-b.w*.5,-b.d*.5,b.w,b.d);g.restore()}
 let dot=(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,z,r,0,TAU);g.fill()};
 for(let b of cars)if(b.alive&&b!==car){dot(b.x,b.z,big?3.5:3.3,'#153643');dot(b.x,b.z,big?2.55:2.3,'#5ae6ff')}
 if(big||car){
 g.strokeStyle='#ffcf68';g.lineWidth=big?1.76:1.42;g.setLineDash([4,2]);g.beginPath();route.forEach(([x,z])=>g.lineTo(x,z));g.stroke();g.setLineDash([]);
 if(!big&&car){let [x1,z1]=route[point];g.setLineDash([]);g.lineWidth=1.55;g.strokeStyle='#ffcc46';g.beginPath();g.moveTo(P.x,P.z);g.lineTo(x1,z1);g.stroke()}
 let [x,z]=route[point];if(!big){let L=max(1,hypot(x-P.x,z-P.z)/99);x=P.x+(x-P.x)/L;z=P.z+(z-P.z)/L}dot(x,z,4,'#ffb432');dot(x,z,2,'#fff')
 }
 if(big){
g.fillStyle='#132634ce';g.fillRect(-349,-174,101,25);g.fillRect(143,-48,101,25);
g.fillStyle='#ffd078';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText('龙翔校区',-298,-156);g.fillText('和谐校区',193,-30);
g.font='bold 12px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#102438';g.fillStyle='#fff';for(let i of [0,1,2,4,5,6,8,11,12,14,16,17,18,21,30,32,33,34,35,40,41,43]){let [x,z,n]=spots[i];if(i===35){x+=10;z-=12}if(i===41){x+=6;z-=10}if(i===5)z+=6;if(i===32){x-=3;z+=2}if(i===34)z+=6;g.strokeText(n,x,z);g.fillText(n,x,z)}}
 g.translate(P.x,P.z);g.rotate(car?car.a:yaw);if(!big&&car)g.scale(1.55,1.55);g.fillStyle='#ffad21';g.strokeStyle='#fff';g.lineWidth=1.25;g.beginPath();g.moveTo(0,-6.7);g.lineTo(5,5);g.lineTo(0,3);g.lineTo(-5,5);g.closePath();g.fill();g.stroke();if(!big){g.setTransform(1,0,0,1,0,0);let a=(car?car.a:yaw),x=150-sin(a)*125,y=150-cos(a)*125;g.font='bold 24px Arial';g.textAlign='center';g.lineWidth=6;g.strokeStyle='#162431';g.fillStyle='#ffdb84';g.strokeText('N',x,y+8);g.fillText('N',x,y+8)}
}
function minimap(){
 drawMap();let nearest=Infinity;
 for(let [x,z,name] of spots){let d=hypot(P.x-x,P.z-z);if(name==='景观大道'){let dx=P.x-WX(744),dz=P.z-WZ(550),u=(dx*cos(L)+dz*sin(L))/S,vv=(dz*cos(L)-dx*sin(L))/S;if(u>54&&u<334&&abs(vv)<36)d=.05}if(name==='图书馆'&&d<21)d*=.68;if(name==='和合广场'&&d<22)d*=.49;if(name==='城建广场'&&d<22)d*=.58;if(d<nearest){nearest=d;$('place').textContent=name}}
 $('damage').textContent='已破坏  '+damage+' 处'
}
function light(n){
 night=n;sky.material.uniforms.night.value=n?1:0;sun.intensity=n?.61:2.01;sun.color.set(n?0x789acc:0xffe8cc);ambient.intensity=n?.62:1.32;ambient.color.set(n?0x9db4ed:0xfff9ee);rim.intensity=n?.51:.72;scene.fog.color.set(n?0x1b2a43:0xd0e0e9);$('day').textContent=n?'切换白天':'切换夜晚';
}
const headLamp=new T.SpotLight(0xffedcb,0,48,.73,.55,1.35);scene.add(headLamp,headLamp.target);
function headlight(){let a=car?car.a:yaw;headLamp.position.set(P.x,P.y+2,P.z);headLamp.target.position.set(P.x+sin(a)*12,0,P.z-cos(a)*12);headLamp.intensity=night?(car?230:105):0}
function warp(x,z){
 if(car)car.v=car.side=0;
 car=null;point=0;gate.visible=false;chase=0;[P.x,P.z]=findClear(x,z,.82);P.y=floor(P.x,P.z);P.vy=P.vx=P.vz=0;yaw=PI;P.a=.4;pitch=.04;weaponTimer=0;lookBack=false;faceCam=0;msgUntil=0;playerMix=0
}
function rebuild(){clearSight(true);
 lookBack=false;recoil=0;playerMix=0;
 warp(startX,startZ);let h=groundGeo.attributes.position;for(let i=0;i<h.count;i++)h.setY(i,heights[i]);h.needsUpdate=true;groundGeo.computeVertexNormals();
 for(let b of blocks){b.live=true;b.timer=-1;setBlock(b,null)}
 cars.forEach((c,i)=>{[c.x,c.z,c.a]=homes[i];c.root.visible=c.alive=true;c.root.position.set(c.x,floor(c.x,c.z),c.z);c.root.rotation.set(0,-c.a,0);c.b.rotation.set(0,0,0);c.v=c.side=c.steer=0});
 for(let b of [...shells,...bursts])scene.remove(b.q);shells.length=bursts.length=trash.length=falling.length=debris.count=0;damage=combo=shotWait=mode=0;P.x=startX;P.z=startZ;P.y=0;glow.intensity=sway=0;camMode=0;msgUntil=0;light(false)
}
let dragging=null,stickId=null;
function release(){keys={};dragging=null;stickId=null;joyX=joyY=0;lookBack=false;$('knob').style.transform=''}
const landings={
 0:[1096,179,PI],4:[1338,443,0],12:[...A(-44,0),L-PI/2],14:[512,523,0],32:[...E(0,24),HE],33:[1752,539,.49],1:[1096,277,PI],11:[...A(37,0),L-PI/2],34:[...E(0,133),HE],40:[...A(267,0),L-PI/2],41:[1368,537,PI/2],45:[...A(-13,-141),L]
};
function travelTo(id){
 let [x,z,a]=landings[id];warp(WX(x),WZ(z));yaw=a;P.a=yaw-PI+.43;menu(null);minimap();notice('抵达  ·  '+spots[id][2],1.5);chime()
}
for(let id in landings)$('spot'+id).onclick=()=>travelTo(id);
function menu(type){
 paused=!!type;playingMap=type==='map';release();
 if(master)master.gain.value=sound&&!paused?.47:0;
 $('overlay').style.display=paused?'flex':'none';if(!paused)return;
 $('heading').textContent=title?'操作说明':playingMap?'校园地图':'暂停游戏';
 $('big').style.display=playingMap?'block':'none';$('opts').style.display=title||playingMap?'none':'block';$('resume').textContent=title?'返回':'继续游戏';
 $('info').innerHTML=playingMap?'点地图或地标传送　·　蓝点为车辆，金线为赛道':(mobile||W<851?'左手摇杆移动或驾驶，右手拖动画面转向。靠近车点驾驶，点右侧弹药栏切换火箭。':'WASD 移动或驾驶，Shift 加速，空格跳跃或漂移。拖动视角，单击或按住 F 开火，Q 换弹种，E 上下车，V 换视角，M 地图。')+'<br>靠近金色门可参加双校区计时赛。';
 $('overlay').classList.toggle('atlas',playingMap);if(playingMap){drawMap(true);$('overlay').scrollTop=0}
}
function start(){title=false;lastLook=-2;$('title').style.display='none';$('ui').style.display='block';$('pause').style.display='grid';menu(null);audioOn();chime();pitch=.058;minimap();notice('拖动环顾四周   ·   点击开火',2.8)}
$('play').onclick=start;$('pause').style.display='none';$('help').onclick=$('pause').onclick=()=>menu('pause');$('resume').onclick=()=>menu(null);
$('home').onclick=()=>{rebuild();title=true;menu(null);$('ui').style.display='none';$('title').style.display='block';$('pause').style.display='none';if(rpm)rpm.gain.value=0};
$('reset').onclick=()=>{rebuild();menu(null);notice('校园已重建')};
$('day').onclick=()=>{light(!night);menu(null)};
$('spawn').onclick=()=>{let c=cars[8];if(c===car)c=cars.find(k=>k.kind===0&&k!==car);
 [c.x,c.z]=findClear(P.x,P.z,2.52,4.5,yaw,c);c.a=yaw;c.v=c.side=c.steer=0;c.root.position.set(c.x,floor(c.x,c.z),c.z);c.alive=c.root.visible=true;c.root.rotation.y=-yaw;menu(null);hopIn(c)};
$('showmap').onclick=$('map').onclick=()=>menu('map');
$('big').onclick=e=>{let b=$('big').getBoundingClientRect(),s=min(b.width,b.height*2),x=(e.clientX-b.left-b.width/2)*720/s,z=(e.clientY-b.top-b.height/2)*720/s;if(abs(x)>356||abs(z)>176)return;let chosen=null,dist=19;
 for(let [id,loc] of Object.entries(landings)){let [u,t]=spots[id],d=hypot(x-u,z-t);if(d<dist){chosen=id;dist=d}}
 if(chosen!==null){travelTo(chosen);return}warp(x,z);menu(null);minimap();chime()};
$('audio').onclick=()=>{sound=!sound;audioOn();if(master)master.gain.value=sound?.47:0;$('soundpath').setAttribute('d',sound?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6M22 9l-6 6');if(sound)chime()};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){if(!title)notice('当前浏览器不支持全屏');else $('full').style.display='none'}};
if(!document.fullscreenEnabled)$('full').style.display='none';
$('enter').onclick=interact;
function changeAmmo(){mode=(mode+1)%3;notice(modes[mode],1.3);tone(532,332,.14,.19)}
$('status').onclick=changeAmmo;
function nextCam(){if(car){yaw+=PI;lastLook=clock+1;return}camMode=(camMode+1)%3;notice(['跟随视角','近景视角','远景视角'][camMode],1)}
$('cam').onclick=nextCam;
onkeydown=e=>{
 let k=e.code;if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(sight>=0){if(k==='Escape'||k==='KeyB')endTour();else if(k==='ArrowRight')tour(sight+1);else if(k==='ArrowLeft')tour(sight-1);else if(k==='Enter')endTour(true);return}
 if(k==='KeyB'){tour(0);return}
 if(k==='Escape'||k==='KeyP'){menu(paused?null:'pause');return}
 if(title){if(!paused&&k==='Enter')start();return}
 if(k==='KeyM'){menu(playingMap?null:'map');return}
 if(paused)return;
 keys[k]=true;if(k==='KeyE')interact();if(k==='KeyV')nextCam();if(k==='KeyQ')changeAmmo();if(k==='KeyF')shoot();if(k==='KeyC')lookBack=true;if(k==='Space'&&!car&&grounded){P.vy=10.1;grounded=false;tone(190,390,.18,.1)}
}
onkeyup=e=>{keys[e.code]=false;if(e.code==='KeyC')lookBack=false};
onblur=release;document.addEventListener('visibilitychange',()=>{if(document.hidden&&sight<0&&!title&&!paused)menu('pause')});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{if(paused||(title&&sight<0))return;canvas.setPointerCapture(e.pointerId);dragging={id:e.pointerId,x:e.clientX,y:e.clientY,total:0}};
canvas.onpointermove=e=>{let d=dragging;if(!d||d.id!==e.pointerId)return;let x=e.clientX-d.x,y=e.clientY-d.y;d.total+=abs(x)+abs(y);d.x=e.clientX;d.y=e.clientY;
 if(sight>=0){viewA-=x*3.48/max(520,W);viewP=clamp(viewP-y*2.16/max(450,H),-.67,1.43);lastShadow=-1;return}
 yaw+=x*3.25/max(510,min(1160,W));pitch=clamp(pitch+y*2.15/max(450,H),-.95,1.06);lastLook=clock};
canvas.onpointerup=e=>{if(dragging?.id!==e.pointerId)return;if(sight<0&&dragging.total<7&&e.button===0){if(e.pointerType==='mouse'){let a=v(e.clientX/W*2-1,1-e.clientY/H*2,.5).unproject(camera).sub(camera.position).normalize();shoot(a)}else shoot()};dragging=null};
canvas.onpointercancel=()=>dragging=null;
canvas.onwheel=e=>{if(sight>=0){viewZoom=clamp(viewZoom+Math.sign(e.deltaY)*3,-26,16);return}if(!title&&!car&&!paused){camMode=e.deltaY>0?2:1}};
for(let [id,k] of [['fire','KeyF'],['jump','Space'],['boost','ShiftLeft']]){
 let b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[k]=true;if(id==='fire')shoot();if(id==='jump'&&grounded&&!car){P.vy=10.1;grounded=false;tone(190,390,.18,.1)}};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys[k]=false
}
let stick=$('stick');
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)};
stick.onpointermove=e=>{if(stickId!==e.pointerId)return;let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,r=b.width*.35,m=max(r,hypot(x,y));joyX=x/m;joyY=-y/m;$('knob').style.transform='translate('+joyX*r+'px,'+(-joyY*r)+'px)'};
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=()=>{stickId=null;joyX=joyY=0;$('knob').style.transform=''}


// Batch rigid panels in chassis space. Axles and rolling wheels keep their own pivots.
function weldPanels(root){
 const sets=new Map();
 for(let m of root.children.slice()){
  if(!m.isMesh||m.material.map)continue;
  let k=m.material;if(!sets.has(k))sets.set(k,{p:[],n:[]});let {p,n}=sets.get(k);
  m.updateMatrix();let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);
  p.push(...geo.attributes.position.array);n.push(...geo.attributes.normal.array);root.remove(m);geo.dispose()
 }
 for(let [material,data] of sets){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(data.n,3));mesh(root,g,material)
 }
}
for(let c of cars){weldPanels(c.b);for(let w of c.wh)weldPanels(w)}


