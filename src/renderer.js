import * as T from 'three';
import { COATS, sceneAt } from './story.js';
const matCache=new Map();
function material(color){if(!matCache.has(color))matCache.set(color,new T.MeshStandardMaterial({color,roughness:.83,metalness:0}));return matCache.get(color);}
const sphere=new T.SphereGeometry(1,28,20), box=new T.BoxGeometry(1,1,1);
function ball(g,c,x,y,z,sx,sy=sx,sz=sx){const m=new T.Mesh(sphere,material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function block(g,c,x,y,z,sx,sy,sz,rx=0,ry=0){const m=new T.Mesh(box,material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,0);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function cylinder(g,c,x,y,z,r,h){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,32),material(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function tube(g,color,points,radius){const geom=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,radius,8,false);const m=new T.Mesh(geom,material(color));m.castShadow=true;g.add(m);return m;}
export function character(species,color,accent,index){
 const root=new T.Group();const torso=new T.Group();root.add(torso);
 const isCat=species==='cats';const cream=color==='#eee6d5'?'#fff8ed':'#f5dfc1';
 ball(torso,color,0,.88,0,.43,.6,.34);ball(torso,cream,0,.93,.284,.29,.4,.09);
 const feet=[ball(root,color,-.24,.17,.12,.2,.17,.28),ball(root,color,.24,.17,.12,.2,.17,.28)];
 const arms=[new T.Group(),new T.Group()];arms.forEach((arm,i)=>{arm.position.set((i===0?-1:1)*.4,1.24,.04);torso.add(arm);ball(arm,color,0,-.24,0,.14,.32,.16);ball(arm,cream,0,-.47,.035,.16,.15,.18);});
 const tail=new T.Group();tail.position.set(.22,.55,-.19);torso.add(tail);tube(tail,color,isCat?[[0,0,0],[.5,.06,-.2],[.7,.55,-.25],[.6,.8,-.2]]:[[0,0,0],[.4,.1,-.25],[.6,.42,-.18]],isCat?.085:.13);
 const head=new T.Group();head.position.set(0,1.73,.025);torso.add(head);
 ball(head,color,0,0,0,.59,.53,.46);
 if(isCat){for(const sign of [-1,1]){const ear=new T.Mesh(new T.ConeGeometry(.245,.46,3),material(color));ear.position.set(sign*.38,.44,-.005);ear.rotation.z=-sign*.18;ear.rotation.y=Math.PI;head.add(ear);const inner=new T.Mesh(new T.ConeGeometry(.14,.29,3),material('#e8b3ac'));inner.position.set(sign*.38,.455,.106);inner.rotation.set(0,Math.PI,-sign*.18);head.add(inner);}}
 else{for(const sign of [-1,1]){const ear=ball(head,index===0?'#b57943':color,sign*.51,-.02,-.01,.2,.45,.18);ear.rotation.z=sign*.23;}}
 ball(head,cream,-.145,-.17,.37,.235,.19,.14);ball(head,cream,.145,-.17,.37,.235,.19,.14);
 if(!isCat)ball(head,cream,0,-.08,.41,.3,.22,.16);
 const eyes=[];for(const sign of [-1,1]){const e=new T.Group();e.position.set(sign*.235,.035,.405);head.add(e);ball(e,'#283638',0,0,0,.076,.104,.043);ball(e,'#ffffff',-.019,.034,.038,.022,.027,.009);eyes.push(e);ball(head,'#d9958d',sign*.39,-.16,.34,.08,.035,.015);}
 const nose=ball(head,isCat?'#c27e76':'#384348',0,-.115,.54,isCat?.07:.11,.048,.048);
 const mouth=ball(head,'#634d42',0,-.255,.485,.045,.017,.018);
 if(isCat){for(const side of [-1,1])for(let j=0;j<2;j++)tube(head,'#826b5a',[[side*.29,-.2+j*.075,.43],[side*.53,-.19+j*.12,.39]],.007);if(index===0){for(const side of [-1,1])for(let j=0;j<2;j++){const stripe=ball(head,'#b97844',side*(.39+j*.065),.23-j*.15,.25,.09,.035,.045);stripe.rotation.z=side*.3;}for(let j=-1;j<=1;j++)ball(head,'#b97844',j*.12,.39-Math.abs(j)*.02,.29,.035,.09,.017);}}
 // A little kerchief makes the duo identifiable in every shot.
 cylinder(torso,accent,0,1.39,.035,.325,.13);const scarf=new T.Mesh(new T.ConeGeometry(.15,.3,3),material(accent));scarf.position.set(.1,1.22,.335);scarf.rotation.set(Math.PI,0,-.2);torso.add(scarf);
 return {root,torso,head,arms,eyes,tail,mouth,feet,nose};
}
function plant(g,x,z,scale=1){const p=new T.Group();p.position.set(x,0,z);p.scale.setScalar(scale);g.add(p);cylinder(p,'#d18e6d',0,.28,0,.24,.5);cylinder(p,'#6d5e4e',0,.54,0,.2,.02);tube(p,'#53816c',[[0,.5,0],[.02,1,0],[-.05,1.4,0]],.025);for(let i=0;i<5;i++){const leaf=ball(p,i%2?'#7b9f77':'#4b8066',(i%2?1:-1)*.19,.73+i*.15,0,.23,.075,.12);leaf.rotation.z=(i%2?1:-1)*.5;}}
function mug(g,c,x,y,z){cylinder(g,c,x,y,z,.12,.22);cylinder(g,'#765542',x,y+.115,z,.095,.006);const h=new T.Mesh(new T.TorusGeometry(.075,.025,10,20),material(c));h.position.set(x+.13,y+.01,z);g.add(h);}
function environment(name){
 const g=new T.Group();const props={}; const palettes={desk:['#d8e7e4','#a2bdb5','#e9b68c'],kitchen:['#f4d8c8','#c39b85','#78a89e'],garden:['#dbe8c6','#b9cc95','#e8bb89'],cafe:['#ecd9c8','#be9a7d','#728f84']};const p=palettes[name]||palettes.desk;
 const floor=block(g,p[0],0,-.12,0,200,.2,200);floor.receiveShadow=true;
 // Backdrop panels, plants and shelves create a miniature physical set.
 block(g,p[1],0,2,-1.8,9,4.2,.14);block(g,p[0],0,2.1,-1.70,3.8,3.4,.08);
 if(name==='garden'){
  block(g,'#f2e3ca',0,.53,-1.1,7,.13,.15);block(g,'#f2e3ca',0,.9,-1.1,7,.1,.15);for(let i=-6;i<=6;i++)block(g,'#f2e3ca',i*.45,.7,-1.1,.18,1.4,.12);
  for(let i=0;i<7;i++)plant(g,(i-3)*1.15,-1.45,.7+(i%3)*.23);
  ball(g,'#f8e4a0',1.6,3.1,-1.55,.38,.38,.05);
  const blanket=block(g,'#e3ae8f',0,.015,.45,3.5,.025,2);for(let i=-3;i<4;i++)block(g,'#f1cbb1',i*.45,.033,.45,.025,.01,2);
  ball(g,'#e6b65a',0,.22,.65,.22);tube(g,'#efe4bf',[[-.18,.22,.77],[0,.3,.83],[.18,.22,.77]],.015);
 }else{
  block(g,'#ac8063',0,.7,.68,3.65,.13,.95);for(const x of [-1.5,1.5])block(g,'#826955',x,.32,.68,.12,.65,.65);
  block(g,'#a78065',-1.4,2.4,-1.6,1.8,.08,.32);block(g,'#a78065',1.4,2.9,-1.6,1.4,.08,.32);
  for(let i=0;i<4;i++)block(g,['#5b827c','#e6be85','#e9e0cf','#b57a64'][i],-1.93+i*.19,2.61,-1.57,.13,.35+(i%2)*.09,.18,0,-.05);
  plant(g,-2.3,-.6,1.1);plant(g,2.5,-1,1.5);
  cylinder(g,'#dba36e',1.3,3.08,-1.5,.14,.29);ball(g,'#73957a',1.3,3.31,-1.5,.23,.2,.2);
  mug(g,'#f5e6d4',-1.1,.88,.85);mug(g,'#86aaa2',1.2,.88,.82);
  if(name==='desk'){
   const laptop=new T.Group();laptop.position.set(0,.79,.66);g.add(laptop);block(laptop,'#657f7c',0,.015,0,.76,.035,.45);block(laptop,'#426460',0,.31,-.17,.76,.57,.035,-.12);block(laptop,'#c3ddd3',0,.31,-.143,.65,.46,.008,-.12);
   for(let i=0;i<4;i++)block(laptop,i===0?'#6c9b8e':'#8eb4a5',-.04,.43-i*.075,-.104,.45-i*.045,.018,.009);
   props.laptop=laptop;
   block(g,'#e8c17a',1.3,2.53,-1.64,.54,.53,.05);block(g,'#efd9ad',1.3,2.53,-1.603,.43,.42,.01);
  }else if(name==='kitchen'){
   cylinder(g,'#f3dfba',0,.85,.65,.3,.14);ball(g,'#a96544',0,.96,.65,.24,.12,.24);ball(g,'#d7a276',-.07,1.03,.65,.1,.06,.12);
   const spoon=tube(g,'#a7815a',[[.34,.8,.5],[.6,.82,.9]],.025);ball(g,'#b08c64',.62,.82,.93,.075,.018,.1);props.spoon=spoon;
  }else{
   cylinder(g,'#f0e7d3',0,.8,.65,.29,.025);ball(g,'#c68b4e',0,.87,.65,.22,.09,.13);ball(g,'#d9a263',-.1,.88,.65,.075,.075,.13);ball(g,'#d9a263',.1,.88,.65,.075,.075,.13);
   const menu=block(g,'#547c6a',1.45,2.2,-1.63,.75,.85,.05);for(let i=0;i<3;i++)block(g,'#cfdfbd',1.45,2.4-i*.15,-1.59,.46,.025,.01);
  }
 }
 return {group:g,color:p[0],props};
}
export function applyPose(c,i,p,t,info){const {scene:s,local:u,length:d}=info;const speaker=u/d<.5?0:1;const action=s.action;const sin=Math.sin;
const f=i===0?1:-1;const phase=t*2+i;const isSpeaking=i===speaker;const dance=action==='dance'||action==='celebrate';const surprised=action==='surprise';
   c.root.position.y=dance?Math.abs(sin(t*7+i))*.15:0;c.root.rotation.y=f*.1+(action==='share'?f*.16:0);c.root.rotation.z=dance?sin(t*6+i)*.07:0;
   c.torso.position.y=sin(phase)*.018;c.head.rotation.set(sin(t*2.8+i)*.035, f*.10+(isSpeaking?sin(t*2)*.035:0),action==='think'?f*.14:sin(t*2.2+i)*.025);c.head.position.y=1.73;
   const blink=sin(t*1.27+i*2.2)>.991?.08:1;c.eyes.forEach(e=>{e.scale.y=blink*(surprised?1.3:action==='sigh'?.55:1)});c.mouth.scale.y=.017*(isSpeaking&&p.captions?1+Math.abs(sin(t*12))*3:1);c.mouth.scale.x=.045*(surprised?.85:1);c.tail.rotation.z=sin(t*3+i)*.16;
   c.arms.forEach((arm,j)=>{arm.rotation.set(-.05,0,(j===0?-1:1)*.12);if(action==='type'||action==='cook'){arm.rotation.x=-.85+sin(t*7+j*2+i)*.2;arm.rotation.z=(j===0?1:-1)*.1;}
   if(dance){arm.rotation.z=(j===0?-1:1)*(1.5+sin(t*5+i)*.3);arm.rotation.x=-.2;}
   if(surprised){arm.rotation.z=(j===0?-1:1)*1.0;arm.rotation.x=-.7;}
   if(action==='think'&&j===(i===0?1:0)){arm.rotation.z=i===0?-.2:.2;arm.rotation.x=-2.1;}
   if(action==='talk'&&isSpeaking&&j===0){arm.rotation.x=-.45+sin(t*4)*.16;arm.rotation.z=-.4;}
   if(action==='share'&&j===(i===0?1:0)){arm.rotation.z=i===0?1.0:-1.0;arm.rotation.x=-.5;}
   });

}
function disposeGroup(group){group.traverse(o=>{if(o.isMesh&&o.geometry!==sphere&&o.geometry!==box)o.geometry.dispose();});}
function wrap(ctx,text,max){const words=[];for(const raw of text.split(/\s+/)){let word='';for(const char of raw){if(word&&ctx.measureText(word+char).width>max){words.push(word);word=char;}else word+=char;}if(word)words.push(word);}const lines=[];let line='';for(const word of words){if(ctx.measureText(`${line} ${word}`).width>max&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;}
function round(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
export class StudioRenderer{
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.gl=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});this.gl.setPixelRatio(1);this.gl.shadowMap.enabled=true;this.gl.shadowMap.type=T.PCFSoftShadowMap;this.gl.outputColorSpace=T.SRGBColorSpace;this.gl.toneMapping=T.ACESFilmicToneMapping;this.gl.toneMappingExposure=1.22;
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(36,9/16,.1,100);this.scene.add(new T.HemisphereLight('#fffaed','#8b9d95',2.6));const key=new T.DirectionalLight('#fff0d5',4.2);key.position.set(-3,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.normalBias=.025;key.shadow.bias=-.00015;this.scene.add(key);const rim=new T.DirectionalLight('#dcefff',2);rim.position.set(4,3,-1);this.scene.add(rim);
  this.confetti=new T.Group();for(let i=0;i<32;i++){const m=block(this.confetti,['#e8ad64','#88b5a1','#f5cec4','#e5dfbb'][i%4],0,0,0,.035,.07,.012);m.userData.phase=i*.78;}this.scene.add(this.confetti);this.resize(540,960);this.key='';this.media=new Map();
 }
 resize(w,h){this.canvas.width=w;this.canvas.height=h;this.gl.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 sync(p){const key=[p.species,...p.coats,...p.accessories,p.scene].join('|');if(key===this.key)return;this.key=key;
  if(this.characters)for(const c of this.characters){this.scene.remove(c.root);disposeGroup(c.root);}
  if(this.environment){this.scene.remove(this.environment.group);disposeGroup(this.environment.group);}
  this.environment=environment(p.scene);this.scene.add(this.environment.group);this.scene.background=new T.Color(this.environment.color);this.scene.fog=new T.Fog(this.environment.color,12,28);
  this.characters=p.coats.map((coat,i)=>character(p.species,COATS.find(c=>c.id===coat).color,p.accessories[i],i));this.characters.forEach((c,i)=>{c.root.position.x=i===0?-.8:.8;this.scene.add(c.root)});
 }
 draw(p,t=0){
  this.sync(p);const info=sceneAt(p,t);const {scene:s,local:u,length:d,index}=info;if(!s)return;const progress=u/d;const speaker=progress<.5?0:1;const action=s.action;const sin=Math.sin;
  this.characters.forEach((c,i)=>applyPose(c,i,p,t,info));
  this.confetti.visible=action==='celebrate'||action==='dance';this.confetti.children.forEach((m,i)=>{const phase=m.userData.phase;m.position.set(sin(phase*4)*2.4,3.8-((u*.75+phase)%3.6),sin(phase)*1.4+.2);m.rotation.set(t+phase,t*2+phase,phase);});
  const portrait=this.camera.aspect<.8;let target=new T.Vector3(0,1.25,.15),cam=new T.Vector3(0,2.8,portrait?7.9:6.5);
  if(s.camera==='a'||s.camera==='b'){const sign=s.camera==='a'?-1:1;target.set(sign*.55,1.55,0);cam.set(sign*.75,2.3,portrait?6.2:5.4);}
  if(s.camera==='two'){cam.set(.2,2.5,portrait?7.0:5.8);target.y=1.38;}
  cam.x+=sin(t*.3)*.06;cam.z-=progress*.13;this.camera.position.copy(cam);this.camera.lookAt(target);this.gl.render(this.scene,this.camera);
  const ctx=this.ctx,w=this.canvas.width,h=this.canvas.height;ctx.drawImage(this.gl.domElement,0,0,w,h);
  const media=this.media.get(index);if(media?.ready){const el=media.element;const sw=el.videoWidth||el.naturalWidth,sh=el.videoHeight||el.naturalHeight;if(sw&&sh){const factor=Math.max(w/sw,h/sh)*(media.type==='image'?1+progress*.035:1);ctx.drawImage(el,(w-sw*factor)/2,(h-sh*factor)/2,sw*factor,sh*factor);}}
  this.overlay(p,info);
 }
 overlay(p,info){const c=this.ctx,w=this.canvas.width,h=this.canvas.height;const unit=Math.min(w,h)/540;const pad=28*unit;const portrait=w/h<.8;const {scene:s,local,length,index}=info;c.textAlign='center';c.textBaseline='middle';
  if(p.showTitle){const font=(portrait?24:22)*unit;c.font=`700 ${font}px system-ui, sans-serif`;const allLines=wrap(c,p.topic,w-pad*2-26*unit);const lines=allLines.slice(0,3);if(allLines.length>3)lines[2]=lines[2].slice(0,-2)+'…';const boxH=lines.length*font*1.22+26*unit;round(c,pad,30*unit,w-pad*2,boxH,14*unit,'rgba(255,253,247,.94)');c.fillStyle='#203732';lines.forEach((l,i)=>c.fillText(l,w/2,30*unit+17*unit+font/2+i*font*1.22));}
  if(p.captions){const speaker=local/length<.5?0:1;const text=speaker===0?s.a:s.b;if(text){const fs=(portrait?29:25)*unit;c.font=`750 ${fs}px system-ui, sans-serif`;let lines=wrap(c,text,w-pad*2-32*unit);if(lines.length>4){c.font=`750 ${fs*.8}px system-ui, sans-serif`;lines=wrap(c,text,w-pad*2-32*unit);}const lh=fs*1.22;const bh=lines.length*lh+58*unit;const y=h-bh-(portrait?78:34)*unit;
   round(c,pad,y,w-pad*2,bh,18*unit,'rgba(255,253,247,.96)');c.fillStyle='#547e73';c.font=`800 ${12*unit}px system-ui, sans-serif`;c.fillText(p.names[speaker].toUpperCase(),w/2,y+21*unit);c.fillStyle='#213730';c.font=`750 ${fs}px system-ui, sans-serif`;if(lines.length>4)c.font=`750 ${fs*.8}px system-ui, sans-serif`;lines.slice(0,5).forEach((l,i)=>c.fillText(l,w/2,y+49*unit+i*lh));}}
  if(p.brand){c.font=`600 ${13*unit}px system-ui, sans-serif`;c.fillStyle='rgba(36,58,50,.7)';c.fillText(p.brand,w/2,h-23*unit);}
  c.textAlign='left';
 }
 async prepareMedia(index,time,signal){const m=this.media.get(index);if(!m||m.type!=='video')return;const v=m.element;const target=Math.max(0,Math.min(v.duration-.04,time%v.duration));if(Math.abs(v.currentTime-target)<.008&&v.readyState>=2)return;await new Promise((resolve,reject)=>{if(signal?.aborted)return reject(new DOMException('Cancelled','AbortError'));let timer;const done=()=>{clearTimeout(timer);v.removeEventListener('seeked',done);v.removeEventListener('error',fail);resolve();};const fail=()=>{clearTimeout(timer);v.removeEventListener('seeked',done);v.removeEventListener('error',fail);reject(new Error('Could not decode this clip. Try an H.264 MP4.'));};v.addEventListener('seeked',done,{once:true});v.addEventListener('error',fail,{once:true});timer=setTimeout(fail,8000);v.currentTime=target;});}
 async attachMedia(index,file){if(file.size>100*1024*1024)throw new Error('Choose a file under 100 MB.');const type=file.type.startsWith('video/')?'video':file.type.startsWith('image/')?'image':null;if(!type)throw new Error('Choose an image or MP4 / WebM video.');const url=URL.createObjectURL(file);const element=type==='video'?document.createElement('video'):new Image();if(type==='video'){element.muted=true;element.playsInline=true;element.preload='auto';}
  try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('This media could not be loaded.')),12000);const ok=()=>{clearTimeout(timer);resolve()};element.addEventListener(type==='video'?'loadeddata':'load',ok,{once:true});element.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Unsupported file. Try an H.264 MP4 or JPG.'));},{once:true});element.src=url;});if(type==='video'&&(!Number.isFinite(element.duration)||element.duration<.1))throw new Error('This clip has no playable duration.');this.removeMedia(index);this.media.set(index,{type,url,element,file,ready:true});}catch(e){URL.revokeObjectURL(url);throw e;}
 }
 removeMedia(index){const m=this.media.get(index);if(m){if(m.type==='video'){m.element.pause();m.element.removeAttribute('src');m.element.load();}URL.revokeObjectURL(m.url);this.media.delete(index);}}
 clearMedia(){for(const i of [...this.media.keys()])this.removeMedia(i);}
}
