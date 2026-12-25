# kit.js 用法（原始碼在 vendor/kit.js，約 170 行，看不懂再去讀）

`kit.js` 把 three.js（畫面）、Rapier（物理）、Tone.js（聲音）接好：畫面大小、手機像素倍率、固定步長物理、物體跟著物理動、撞擊事件、手指輸入、靜音鍵、錄影，都處理好了。遊戲自己寫玩法、造型、聲音。

## 最小範例（可以直接跑）

```html
<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>遊戲名</title></head><body>
<script src="vendor/tone/Tone.js"></script>
<script type="importmap">{"imports":{"three":"./vendor/three/build/three.module.js","three/addons/":"./vendor/three/examples/jsm/","rapier":"./vendor/rapier/rapier.js","kit":"./vendor/kit.js"}}</script>
<script type="module">
import {THREE,RAPIER,stage,sounds,play,playAt,music,pool,toast,hint,panel,closePanel,store,tex,rbox,rng,demo,Q,clamp,mix,ease,now,FONT} from 'kit';
sounds((T,out,rev)=>{                       // 樂器：接到 out（乾）或 rev（殘響）
 const wood=pool(6,()=>new T.MembraneSynth({octaves:3,volume:-10}).connect(out));
 return{wood:(t,note,v)=>wood().triggerAttackRelease(note,.1,t,v)}});   // 第一個參數一定是時間，原樣傳進去
const K=await stage({bg:0xcfe8ff,gravity:[0,-9.81,0]});
K.add({shape:'box',size:[20,1,20],pos:[0,-.5,0],type:'fix',hit:true,tag:'floor',mesh:new THREE.Mesh(new THREE.BoxGeometry(20,1,20),new THREE.MeshStandardMaterial({color:0xe8d9b8}))});
const m=new THREE.Mesh(rbox(1,1,1,.08),new THREE.MeshStandardMaterial({color:0xff7a45}));m.castShadow=true;
const box=K.add({shape:'box',size:[1,1,1],pos:[0,5,0],rest:.3,hit:true,tag:'box',mesh:m});
K.onHit((a,b,v)=>play('wood','C3',clamp(v/8,.1,1)));   // v：撞擊速度，大約每秒幾單位
K.onResize((w,h,portrait)=>{K.camera.position.set(0,6,portrait?16:11);K.camera.lookAt(0,1,0)});
K.pointer({up(e){box.body.applyImpulse({x:0,y:6,z:0},true)}});
K.onFrame((dt,t)=>{});
K.run();                                   // 一定要在最後呼叫，檢查工具靠它知道準備好了
</script></body></html>
```

## stage(選項)
`gravity`、`bg`（背景色，null＝自己畫）、`fov`、`hz`（物理每秒幾次，預設 60；小東西跑很快或要疊很穩就用 120）、`env`（環境反光強度，太白就調低）、`exposure`、`sun` 位置、`sunI` 強度、`area`（陰影範圍半徑，剛好包住場景才清楚）、`shadow`、`dpr`。回傳 `K`：`scene camera renderer world light W H time timeScale paused objs`。`K.timeScale=.25` 就是慢動作。

## 物體
- `K.add({shape,size,pos,rot,type,mesh,parts,density,rest,fric,ccd,lin,ang,sensor,hit,tag,data,vel,spin,groups})` → `b`
  - `shape/size`：`box [寬,高,深]`、`rbox [寬,高,深,圓角]`、`ball [半徑]`、`cyl [半徑,高]`、`cone [半徑,高]`、`capsule [半徑,直段長]`、`hull Float32Array 點`、`trimesh [點,面]`（只給不動的東西）、`height [列,行,Float32Array,{x,y,z}]`
  - 多個形狀組成一個物體：`parts:[{shape,size,pos,rot,density?,rest?,fric?,sensor?}]`（圈圈、杯子、爪子用這個）
  - `type`：`dyn`（預設）、`fix`（不動）、`kin`（自己控制位置，用 `K.move(b,[x,y,z],rot)`，會推動別人）
  - `rot` 是 `[x,y,z]` 弧度或 `[x,y,z,w]` 四元數。快的小東西開 `ccd:true`。要收到撞擊事件的開 `hit:true`（一對裡面有一個開就好）
- `b.body` 是 Rapier 的 RigidBody（`applyImpulse`、`setLinvel`、`linvel()`、`setGravityScale`…）；`b.cols` 是 colliders；`b.p1`／`b.q1` 是目前位置和旋轉（three 的 Vector3／Quaternion）；`b.mesh`、`b.tag`、`b.data`、`b.mass`、`b.dead`
- `K.remove(b)`
- 很多個一樣的東西：`const sw=K.swarm(幾何,材質,最多幾個)`，`sw.add({…同 add，不用 mesh，可加 color})`，`sw.list`
- 關節直接用 Rapier：`K.world.createImpulseJoint(RAPIER.JointData.spherical({x,y,z},{x,y,z}),a.body,b.body,true)`；車子用 `K.world.createVehicleController(b.body)`
- `K.onHit((a,b,v)=>…)`：剛碰到或突然變大力才會叫一次。`K.onSensor((感應區,東西,進入嗎)=>…)`
- `K.onStep((dt,time)=>…)`：每一步物理之前（力、判定寫這裡）。`K.onFrame((dt,t)=>…)`：每一格畫面（動畫寫這裡）

## 手指
`K.pointer({down,move,up,hover})`，`e` 有 `x y`（像素）、`nx ny`（-1～1）、`dx dy`（從按下算起）、`t`（按了幾秒）。`K.onPlane(nx,ny,'y',0)` → 手指指到的平面位置；`K.pick(nx,ny,[b…])` → `{b,point}`；`K.project(位置)` → 像素 `[x,y]`。

## 聲音
- `play(名字,…參數)` 馬上響；`playAt(幾秒後,名字,…參數)`。同名的聲音 12 毫秒內不會重疊，同一瞬間最多 14 個，太密會自動省略。
- `music(bpm,(i,d)=>{…playAt(d,…)})`：背景音樂，每個十六分音符叫一次；回傳停止函式。
- 持續的聲音（引擎、滾動）：用很多個短音接起來，或做一個一直響的合成器、在樂器函式裡用 `rampTo(值,.05,t)` 改音量音高（函式第一個參數 t 是時間，一定要用它，錄影才會對）。
- 只能用 Tone.js 內建的合成器和效果，沒有音檔。單音合成器（Synth、FMSynth、MembraneSynth、MetalSynth、NoiseSynth…）用 `pool(幾個,()=>…)` 輪流。不要用 Tone.Transport。

## 介面
`toast(字,秒,顏色)` 中間大字、`K.pop(字,世界位置,顏色,大小)` 飄上去的字、`hint(k=>[x,y])` 手勢示範（`hint(null)` 關掉）、`panel(標題,[行…],按鈕字,做什麼)` 結果視窗、`closePanel()`、`.k-btn` 按鈕樣式（`.main` 是主要按鈕）、CSS 變數 `--ac` 主色。最高分：`store.get(key,預設)`、`store.set(key,值)`。

## 小工具
`tex(寬,高,(ctx,寬,高)=>…)` 用 canvas 畫貼圖、`rbox(寬,高,深,圓角)` 圓角方塊幾何、`rng(種子)` 固定亂數、`clamp mix ease now`、`demo`（網址有 ?demo=1）、`Q`（網址參數）。網址加 `?perf=1` 會顯示 fps 和物理時間。

## 踩過的坑
- 顏色變白：`env`、`sunI`、點光源太強。先調低，再加顏色。
- 疊起來的東西會抖：`hz:120`、`rest:0`、摩擦 .6 以上，形狀不要一開始就重疊。
- 東西掉出縫隙：牆壁做厚、互相重疊；再加一個「超出範圍就移除」。
- 平面 2.5D：`b.body.setEnabledTranslations(true,true,false,true)`、`setEnabledRotations(false,false,true,true)`。
- `body.isSleeping()` 的東西不會動，要推它記得第二個參數給 `true`（叫醒）。
