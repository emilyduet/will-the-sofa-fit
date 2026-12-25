// kit.js：EmilyDuet 的小遊戲共用工具（CC BY-NC 4.0）。畫面 three.js、物理 Rapier、聲音 Tone.js（用 <script> 先載入，全域變數 Tone）
import * as THREE from 'three';
import RAPIER from 'rapier';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {THREE,RAPIER};
export const Q=new URLSearchParams(location.search),demo=Q.has('demo');
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>1-(1-clamp(k))**3;
export const now=()=>performance.now()/1000;
// 固定種子的亂數：同一個種子每次都一樣（示範和測試用）
export const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
export const rbox=(w,h,d,r=.05,s=3)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2.01,h/2.01,d/2.01));
// 用 canvas 畫貼圖：tex(寬,高,(ctx,寬,高)=>{...})
export const tex=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
export const FONT='"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';

const css=document.createElement('style');css.textContent=`
:root{--ac:#ff7a45;--ink:#fff;--panel:rgba(14,18,32,.86)}html,body{margin:0;height:100%;overflow:hidden;background:#0b0e18;color:var(--ink);font-family:${FONT};-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;touch-action:none}
canvas#kit{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
.k-btn{min-width:48px;min-height:48px;border:0;border-radius:14px;padding:0 16px;background:var(--panel);color:var(--ink);font:700 18px/1 ${FONT};display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;touch-action:manipulation}.k-btn:active{transform:scale(.95)}.k-btn.main{background:var(--ac);color:#fff;font-size:22px;min-height:58px;padding:0 30px}
#k-mute{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:30;padding:0;width:48px;height:48px}#k-mute svg{width:24px;height:24px}
#k-toast{position:fixed;left:50%;top:26%;transform:translate(-50%,-50%);z-index:25;font:900 clamp(30px,8vw,58px)/1.2 ${FONT};text-align:center;white-space:nowrap;pointer-events:none;text-shadow:0 3px 0 rgba(0,0,0,.35),0 0 26px rgba(0,0,0,.5);opacity:0}
.k-pop{position:fixed;left:0;top:0;z-index:20;pointer-events:none;font:900 26px/1 ${FONT};text-shadow:0 2px 0 rgba(0,0,0,.45);white-space:nowrap}
#k-hint{position:fixed;left:0;top:0;width:54px;height:54px;z-index:22;pointer-events:none;opacity:0;transition:opacity .3s}
#k-panel{position:fixed;inset:0;z-index:28;display:none;align-items:center;justify-content:center;background:rgba(6,8,16,.5)}#k-panel>div{background:var(--panel);border-radius:22px;padding:26px 30px;text-align:center;max-width:min(86vw,420px);box-shadow:0 18px 60px rgba(0,0,0,.5)}#k-panel h2{margin:0 0 8px;font-size:32px}#k-panel p{margin:4px 0;font-size:19px;line-height:1.55;color:#d5daea}#k-panel button{margin-top:18px}
#k-perf{position:fixed;left:8px;bottom:8px;z-index:40;font:600 13px/1.4 ui-monospace,monospace;background:rgba(0,0,0,.6);padding:6px 9px;border-radius:8px;pointer-events:none;white-space:pre}`;document.head.append(css);
const el=(t,id,h='')=>{const e=document.createElement(t);if(id)e.id=id;e.innerHTML=h;document.body.append(e);return e};

/* ───── 聲音 ───── sounds((Tone,out,rev)=>({名字:(t,音高,力道)=>{…}}))；t 是秒，直接傳給 triggerAttackRelease。
   out＝主輸出，rev＝殘響（要加殘響就 .connect(rev)）。錄影時只記下每一聲的時間，最後一次算出整段聲音。 */
const A={build:null,inst:null,log:[],last:{},burst:[],muted:store.get('kit-mute',false),on:false};
const chain=T=>{const out=new T.Gain(.8),soft=new T.WaveShaper(x=>Math.tanh(x*1.15)*.86,4096);out.chain(soft,T.getDestination());const rev=new T.Reverb({decay:2.2,preDelay:.01,wet:1});rev.connect(out);return[out,rev]};
export const sounds=b=>{A.build=b};
const wake=()=>{if(A.on||window.__rec||!A.build||!window.Tone)return;A.on=true;const T=window.Tone;T.start().then(()=>{T.getContext().lookAhead=.015;const[o,r]=chain(T);A.inst=A.build(T,o,r);T.getDestination().mute=A.muted}).catch(()=>{A.on=false})};
addEventListener('pointerup',wake,true);addEventListener('keydown',wake,true);addEventListener('touchend',wake,true);
// playAt(幾秒後, 名字, …參數)、play(名字, …參數)。同一種聲音太密會自動省略，手機才不會破音
export const playAt=(d,n,...a)=>{const t=now()+d;A.burst=A.burst.filter(x=>x>t-.05);if(A.burst.length>14)return;const l=A.last[n]??-1,u=Math.max(t,l+.012);if(u-t>.08)return;A.burst.push(t);A.last[n]=u;if(window.__rec){A.log.push([u,n,a]);return}if(A.inst&&!A.muted&&document.visibilityState==='visible')try{A.inst[n](window.Tone.now()+(u-now()),...a)}catch(e){}};
export const play=(n,...a)=>playAt(0,n,...a);
// music(每分鐘拍數, (第幾個十六分音符, 差幾秒後)=>{用 playAt 放音})；回傳停止函式
const mus=[];export const music=(bpm,f)=>{const m={d:15/bpm,i:0,t:now()+.1,f};mus.push(m);return()=>{const k=mus.indexOf(m);k>=0&&mus.splice(k,1)}};
const musicTick=()=>{const t=now();for(const m of mus){if(t-m.t>.5)m.t=t;while(m.t<t+.1){m.f(m.i++,Math.max(0,m.t-t));m.t+=m.d}}};
// pool(幾個, ()=>合成器)：輪流用，連續的音才不會互相打斷
export const pool=(n,f)=>{const a=Array.from({length:n},f);let i=0;return()=>a[i++%n]};
window.__audio=()=>({log:A.log,build:A.build,chain});

/* ───── 介面 ───── */
const ICON={on:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>',off:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg>'};
const mute=el('button','k-mute');mute.className='k-btn';const mi=()=>{mute.innerHTML=A.muted?ICON.off:ICON.on;mute.setAttribute('aria-label',A.muted?'開聲音':'關聲音')};mi();mute.onclick=()=>{A.muted=!A.muted;store.set('kit-mute',A.muted);mi();if(A.inst)window.Tone.getDestination().mute=A.muted};
const T0=el('div','k-toast');let tT=-9,tD=1.4;export const toast=(s,sec=1.4,color='#fff')=>{T0.textContent=s;T0.style.color=color;tT=now();tD=sec};
const pops=[];const HINT=el('div','k-hint','<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="20" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="3"/></svg>');let hf=null;
// hint((0~1 的進度)=>[x,y])：示範手勢，一直重複，直到 hint(null)
export const hint=f=>{hf=f;if(!f)HINT.style.opacity=0};
const P=el('div','k-panel');export const panel=(title,lines,btn,cb)=>{P.innerHTML='<div><h2></h2></div>';const d=P.firstChild;d.firstChild.textContent=title;for(const l of lines){const p=document.createElement('p');p.textContent=l;d.append(p)}if(btn){const b=document.createElement('button');b.className='k-btn main';b.textContent=btn;b.onclick=()=>{P.style.display='none';cb&&cb()};d.append(b)}P.style.display='flex'};export const closePanel=()=>{P.style.display='none'};

/* ───── 舞台＋物理 ───── */
export async function stage({gravity=[0,-9.81,0],bg=0x0b0e18,fov=42,hz=60,env=.55,exposure=1.05,sun=[4,9,6],sunI=2.4,area=10,shadow=2048,dpr=2,force=4}={}){
 await RAPIER.init();const world=new RAPIER.World({x:gravity[0],y:gravity[1],z:gravity[2]});world.timestep=1/hz;const evq=new RAPIER.EventQueue(true);
 const cv=el('canvas','kit');const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=exposure;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 const scene=new THREE.Scene();if(bg!==null)scene.background=new THREE.Color(bg);const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=env;
 const camera=new THREE.PerspectiveCamera(fov,1,.1,400);const light=new THREE.DirectionalLight(0xfff1dc,sunI);light.position.set(...sun);light.castShadow=true;light.shadow.mapSize.set(shadow,shadow);Object.assign(light.shadow.camera,{left:-area,right:area,top:area,bottom:-area,near:.1,far:80});light.shadow.bias=-.0006;light.shadow.normalBias=.03;scene.add(light,light.target);
 const K={scene,camera,renderer,world,light,canvas:cv,objs:new Set(),byCol:new Map(),timeScale:1,paused:false,time:0,perf:{phys:0,draw:0,fps:0},W:1,H:1,step:[],frame:[],hits:[],sensors:[],sizes:[]};
 const resize=()=>{const w=innerWidth,h=innerHeight;K.W=w;K.H=h;renderer.setPixelRatio(Math.min(devicePixelRatio||1,dpr));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();for(const f of K.sizes)f(w,h,h>w)};addEventListener('resize',resize);
 K.onResize=f=>{K.sizes.push(f);f(K.W,K.H,K.H>K.W)};K.onStep=f=>K.step.push(f);K.onFrame=f=>K.frame.push(f);
 // onHit((a,b,撞擊速度)=>…)：a、b 是 add() 的回傳值；撞擊速度大約是每秒幾單位。onSensor((感應區物件,碰到的物件,進入?)=>…)
 K.onHit=f=>K.hits.push(f);K.onSensor=f=>K.sensors.push(f);
 const V=new THREE.Vector3,E=new THREE.Euler,Qt=new THREE.Quaternion,M=new THREE.Matrix4,S1=new THREE.Vector3(1,1,1);
 const shapeOf=(s,z)=>{const C=RAPIER.ColliderDesc;switch(s){case'box':return C.cuboid(z[0]/2,z[1]/2,z[2]/2);case'rbox':{const r=z[3]||.03;return C.roundCuboid(z[0]/2-r,z[1]/2-r,z[2]/2-r,r)}case'ball':return C.ball(z[0]);case'cyl':return C.cylinder(z[1]/2,z[0]);case'cone':return C.cone(z[1]/2,z[0]);case'capsule':return C.capsule(z[1]/2,z[0]);case'hull':return C.convexHull(z);case'trimesh':return C.trimesh(z[0],z[1]);case'height':return C.heightfield(...z)}throw Error('沒有這種形狀 '+s)};
 /* add：shape（box 寬高深、rbox 寬高深圓角、ball 半徑、cyl 半徑高、cone 半徑高、capsule 半徑直段長、hull 點陣列、trimesh [點,面]）
    size、pos、rot（尤拉角或四元數）、type:'dyn'|'fix'|'kin'、mesh（three 物件，會跟著動）、parts:[{shape,size,pos,rot}]（多個形狀組成一個物體）
    density、rest（彈性）、fric（摩擦）、ccd（快的小東西要開）、lin／ang（阻尼）、sensor（只感應不擋）、hit:true（要收到 onHit）、tag、vel、spin、groups */
 K.add=(o={})=>{const{shape,size,pos=[0,0,0],rot,type='dyn',mesh,parts,density=1,rest=.3,fric=.5,ccd=false,lin=0,ang=0,sensor=false,hit=false,tag='',vel,spin,groups,parent=scene}=o;
  const q=rot?(rot.length===4?Qt.fromArray(rot):Qt.setFromEuler(E.set(...rot))):Qt.identity();const D=RAPIER.RigidBodyDesc,bd=(type==='fix'?D.fixed():type==='kin'?D.kinematicPositionBased():D.dynamic()).setTranslation(...pos).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}).setCcdEnabled(ccd).setLinearDamping(lin).setAngularDamping(ang);if(vel)bd.setLinvel(...vel);if(spin)bd.setAngvel({x:spin[0],y:spin[1],z:spin[2]});
  const body=world.createRigidBody(bd),b={body,mesh,tag,type,cols:[],o,data:o.data||{},p0:new THREE.Vector3(...pos),q0:q.clone(),p1:new THREE.Vector3(...pos),q1:q.clone(),dead:false};
  for(const p of parts||[{shape,size}]){const c=shapeOf(p.shape,p.size).setDensity(p.density??density).setRestitution(p.rest??rest).setFriction(p.fric??fric).setSensor(!!(p.sensor??sensor));if(p.pos)c.setTranslation(...p.pos);if(p.rot){const r=p.rot.length===4?Qt.fromArray(p.rot):Qt.setFromEuler(E.set(...p.rot));c.setRotation({x:r.x,y:r.y,z:r.z,w:r.w})}
   if(groups!==undefined)c.setCollisionGroups(groups);if(p.sensor??sensor)c.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);else if(hit){c.setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS);c.setContactForceEventThreshold(0)}
   const col=world.createCollider(c,body);b.cols.push(col);K.byCol.set(col.handle,b)}
  if(mesh&&!b.o.inst){mesh.position.copy(b.p1);mesh.quaternion.copy(b.q1);if(!mesh.parent)parent.add(mesh)}b.mass=type==='dyn'?body.mass():Infinity;K.objs.add(b);return b};
 K.remove=b=>{if(b.dead)return;b.dead=true;for(const c of b.cols)K.byCol.delete(c.handle);world.removeRigidBody(b.body);if(b.sw)b.sw.drop(b);else if(b.mesh)b.mesh.removeFromParent();K.objs.delete(b)};
 K.move=(b,pos,rot)=>{const t={x:pos[0],y:pos[1],z:pos[2]};b.type==='kin'?b.body.setNextKinematicTranslation(t):b.body.setTranslation(t,true);if(rot){const q=rot.length===4?Qt.fromArray(rot):Qt.setFromEuler(E.set(...rot)),r={x:q.x,y:q.y,z:q.z,w:q.w};b.type==='kin'?b.body.setNextKinematicRotation(r):b.body.setRotation(r,true)}if(b.type!=='kin'){b.p1.set(...pos);b.p0.copy(b.p1);if(rot){b.q1.copy(Qt);b.q0.copy(Qt)}}};
 // 很多個一樣的東西（幾百顆球）用 swarm：一次畫完，快很多。sw=K.swarm(形狀,材質,最多幾個)；sw.add({…同 add…,color})
 K.swarm=(geo,mat,max)=>{const m=new THREE.InstancedMesh(geo,mat,max);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);const sw={mesh:m,list:[],c:new THREE.Color,add(o){if(sw.list.length>=max)K.remove(sw.list[0]);const b=K.add({...o,inst:1});b.sw=sw;b.i=sw.list.length;b.k=o.scale||1;sw.list.push(b);m.count=sw.list.length;b.col=o.color??0xffffff;m.setColorAt(b.i,sw.c.set(b.col));m.instanceColor.needsUpdate=true;return b},drop(b){const l=sw.list.pop();if(l!==b){sw.list[b.i]=l;l.i=b.i;m.setColorAt(l.i,sw.c.set(l.col))}m.count=sw.list.length;if(m.instanceColor)m.instanceColor.needsUpdate=true}};return sw};
 const cool=new Map;const stepOnce=()=>{for(const f of K.step)f(1/hz,K.time);const t=performance.now();world.step(evq);K.perf.p=(K.perf.p||0)+performance.now()-t;K.time+=1/hz;
  for(const b of K.objs)if(b.type!=='fix'){if(b.type==='dyn'&&b.body.isSleeping()){b.p0.copy(b.p1);b.q0.copy(b.q1);continue}b.p0.copy(b.p1);b.q0.copy(b.q1);const p=b.body.translation(),q=b.body.rotation();b.p1.set(p.x,p.y,p.z);b.q1.set(q.x,q.y,q.z,q.w)}
  if(K.sensors.length)evq.drainCollisionEvents((a,b,on)=>{const x=K.byCol.get(a),y=K.byCol.get(b);if(!x||!y)return;const s=x.cols.some(c=>c.isSensor())?[x,y]:[y,x];for(const f of K.sensors)f(s[0],s[1],on)});else evq.drainCollisionEvents(()=>{});
  const L=[];evq.drainContactForceEvents(e=>{const x=K.byCol.get(e.collider1()),y=K.byCol.get(e.collider2());if(!x||!y)return;const v=e.totalForceMagnitude()/hz/Math.min(x.mass,y.mass);if(v>.45)L.push([x,y,v])});
  // 疊著不動的東西每一格都有力，只在「剛碰到」或「突然變大力」時才算一次撞擊
  for(const[x,y,v]of L){if(x.dead||y.dead)continue;const k=x.cols[0].handle+'_'+y.cols[0].handle,c=cool.get(k)||{t:-9,v:0,s:-9},fresh=K.time-c.s>.06,big=v>c.v*2.5+.45,ok=(fresh||big)&&K.time-c.t>.07;c.s=K.time;c.v=v;if(ok)c.t=K.time;cool.set(k,c);if(ok)for(const f of K.hits)f(x,y,v)}if(cool.size>6000)cool.clear()};K.stepOnce=stepOnce;
 let last=0,acc=0,fc=0,ft=0;const PF=Q.has('perf')?el('div','k-perf'):null;
 const sync=a=>{const sw=new Set;for(const b of K.objs){if(b.sw){V.lerpVectors(b.p0,b.p1,a);Qt.slerpQuaternions(b.q0,b.q1,a);M.compose(V,Qt,b.k===1?S1:new THREE.Vector3(b.k,b.k,b.k));b.sw.mesh.setMatrixAt(b.i,M);sw.add(b.sw)}else if(b.mesh&&b.type!=='fix'){b.mesh.position.lerpVectors(b.p0,b.p1,a);b.mesh.quaternion.slerpQuaternions(b.q0,b.q1,a)}}for(const s of sw)s.mesh.instanceMatrix.needsUpdate=true};K.sync=sync;
 const pv=new THREE.Vector3;K.project=p=>{pv.set(p.x??p[0],p.y??p[1],p.z??p[2]).project(camera);return[(pv.x+1)/2*K.W,(1-pv.y)/2*K.H]};
 // pop(文字, 世界座標, 顏色)：從那個位置飄上去的字
 K.pop=(s,p,color='#ffe25c',size=26)=>{const d=document.createElement('div');d.className='k-pop';d.textContent=s;d.style.color=color;d.style.fontSize=size+'px';document.body.append(d);pops.push({d,p:new THREE.Vector3(p.x??p[0],p.y??p[1],p.z??p[2]),t:now()});if(pops.length>14)pops.shift().d.remove()};
 const ui=t=>{const k=(t-tT)/tD;T0.style.opacity=k<1?Math.min(1,k*8,(1-k)*4):0;T0.style.transform=`translate(-50%,-50%) scale(${1+.35*Math.max(0,1-k*9)})`;for(let i=pops.length;i--;){const q=pops[i],a=(t-q.t)/.95;if(a>=1){q.d.remove();pops.splice(i,1);continue}const[x,y]=K.project(q.p);q.d.style.transform=`translate(${x}px,${y-60*ease(a)}px) translate(-50%,-50%) scale(${1+.5*Math.max(0,1-a*7)})`;q.d.style.opacity=Math.min(1,(1-a)*3)}if(hf){const a=t/1.7%1,[x,y]=hf(a);HINT.style.transform=`translate(${x-27}px,${y-27}px)`;HINT.style.opacity=Math.min(1,a*6,(1-a)*6)}};
 const loop=ms=>{requestAnimationFrame(loop);const t=ms/1000||now();let dt=Math.min(.1,last?t-last:0);last=t;fc++;if(t-ft>.5){K.perf.fps=fc/(t-ft);K.perf.phys=(K.perf.p||0)/fc;fc=0;ft=t;K.perf.p=0;if(PF)PF.textContent=`fps ${K.perf.fps.toFixed(0)}\n物理 ${K.perf.phys.toFixed(2)} ms\n物體 ${K.objs.size}`}
  if(!K.paused){acc+=dt*K.timeScale;let n=0;while(acc>=1/hz-1e-6&&n<6){stepOnce();acc-=1/hz;n++}if(n===6)acc=0}sync(clamp(acc*hz));musicTick();for(const f of K.frame)f(dt,t);ui(t);renderer.render(scene,camera)};
 /* 手指／滑鼠：K.pointer({down(e),move(e),up(e)})，e 有 x、y（像素）、nx、ny（-1～1）、dx、dy（從按下算起的位移）、t（按了幾秒） */
 K.pointer=h=>{let s=null;const w=(e,f)=>f&&f({x:e.clientX,y:e.clientY,nx:e.clientX/K.W*2-1,ny:1-e.clientY/K.H*2,dx:s?e.clientX-s.x:0,dy:s?e.clientY-s.y:0,t:s?now()-s.t:0,raw:e});
  cv.addEventListener('pointerdown',e=>{if(s)return;s={id:e.pointerId,x:e.clientX,y:e.clientY,t:now()};try{cv.setPointerCapture(e.pointerId)}catch(_){}w(e,h.down)});cv.addEventListener('pointermove',e=>{if(s&&e.pointerId===s.id)w(e,h.move);else if(!s&&h.hover)w(e,h.hover)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(!s||e.pointerId!==s.id)return;w(e,h.up);s=null})};
 for(const n of['touchstart','touchmove','gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>{if(e.target===cv||n==='contextmenu'||n==='dblclick')e.preventDefault()},{passive:false});
 const rc=new THREE.Raycaster,nd=new THREE.Vector2;K.ray=(nx,ny)=>{camera.updateMatrixWorld();rc.setFromCamera(nd.set(nx,ny),camera);return rc};
 // 手指指到的平面位置：K.onPlane(nx,ny,'y',0) → {x,y,z} 或 null
 K.onPlane=(nx,ny,axis='y',at=0)=>{const r=K.ray(nx,ny).ray,k=(at-r.origin[axis])/r.direction[axis];return k>0&&isFinite(k)?r.origin.clone().addScaledVector(r.direction,k):null};
 // 手指點到哪個物體：回傳 add() 的物件
 K.pick=(nx,ny,list)=>{const o=[...(list||K.objs)].filter(b=>b.mesh&&!b.sw),h=K.ray(nx,ny).intersectObjects(o.map(b=>b.mesh),true)[0];if(!h)return null;for(const b of o){let m=h.object;while(m){if(m===b.mesh)return{b,point:h.point};m=m.parent}}return null};
 K.run=()=>{resize();last=0;requestAnimationFrame(loop);window.__K=K;window.__ready=true};resize();return K}
