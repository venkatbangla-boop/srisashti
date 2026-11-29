/** Owns the standalone internal organ viewer. Only local reference assets are loaded.
 * Camera, education animation, and selection state are isolated from the tissue atlas.
 */
import * as T from 'three';
import { OrbitControls } from '../vendor/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from '../vendor/examples/jsm/loaders/GLTFLoader.js';
import { CanvasAtlas } from '../canvas-atlas.js?v=4';

const catalog=Object.freeze({
 heart:['Heart','இதயம்','#efa481','Pumps blood through two connected circuits: to the lungs and to the rest of the body.','நுரையீரலுக்கும் உடலின் மற்ற பகுதிகளுக்கும் இதயம் இரத்தத்தை அனுப்புகிறது.'],
 brain:['Brain','மூளை','#e2bcae','The brain integrates information and helps control movement, thought and many body functions.','மூளை தகவல்களை ஒருங்கிணைத்து இயக்கம், சிந்தனை உள்ளிட்ட பல உடல் செயல்களைக் கட்டுப்படுத்துகிறது.'],
 lungs:['Lungs','நுரையீரல்','#d59788','The lungs exchange oxygen and carbon dioxide between air and blood.','காற்றுக்கும் இரத்தத்துக்கும் இடையில் ஆக்சிஜனும் கார்பன் டைஆக்சைடும் பரிமாறுகின்றன.'],
 liver:['Liver','கல்லீரல்','#cc896f','The liver processes nutrients and makes bile. The small green structure is the gallbladder.','கல்லீரல் ஊட்டச்சத்துகளைச் செயலாக்கி பித்தநீரை உருவாக்குகிறது. பச்சை நிறத்தில் இருப்பது பித்தப்பை.'],
 kidneys:['Kidneys','சிறுநீரகங்கள்','#d29b82','The kidneys filter blood and help regulate water and salts.','சிறுநீரகங்கள் இரத்தத்தை வடிகட்டி நீர் மற்றும் உப்பின் அளவைச் சீராக்க உதவுகின்றன.'],
 intestines:['Intestines','குடல்கள்','#e1b181','The small intestine absorbs most nutrients; the large intestine absorbs water and forms stool.','சிறுகுடல் பெரும்பாலான ஊட்டச்சத்துகளை உறிஞ்சுகிறது; பெருங்குடல் நீரை உறிஞ்சுகிறது.'],
 stomach:['Stomach','வயிறு','#d8aa87','The stomach mixes food with digestive juices. This is a separate reference model fitted into the upper abdomen.','வயிறு உணவைச் செரிமானச் சாறுகளுடன் கலக்கிறது. இது மேல் வயிற்றுப் பகுதிக்குப் பொருத்தப்பட்ட தனி மாதிரி.'],
 pancreas:['Pancreas','கணையம்','#e5bd74','The pancreas produces digestive enzymes and hormones including insulin.','கணையம் செரிமான நொதிகளையும் இன்சுலின் உள்ளிட்ட ஹார்மோன்களையும் உற்பத்தி செய்கிறது.'],
 spleen:['Spleen','மண்ணீரல்','#ce91a9','The spleen filters blood and helps support immune function.','மண்ணீரல் இரத்தத்தை வடிகட்டி நோய் எதிர்ப்புச் செயல்பாட்டுக்கு உதவுகிறது.'],
 bladder:['Bladder','சிறுநீர்ப்பை','#d7b188','The bladder temporarily stores urine.','சிறுநீர்ப்பை சிறுநீரைத் தற்காலிகமாகச் சேமிக்கிறது.']
});
const parts=Object.freeze({
 'heart-right-atrium':['Right atrium','வலது மேலறை'],
 'heart-right-ventricle':['Right ventricle','வலது கீழறை'],
 'heart-left-atrium':['Left atrium','இடது மேலறை'],
 'heart-left-ventricle':['Left ventricle','இடது கீழறை'],
 'heart-septum':['Ventricular septum','கீழறைத் தடுப்புச்சுவர்'],
 'valve-tricuspid':['Tricuspid valve','மூவிதழ் வால்வு'],
 'valve-pulmonary':['Pulmonary valve','நுரையீரல் வால்வு'],
 'valve-mitral':['Mitral valve','மிட்ரல் வால்வு'],
 'valve-aortic':['Aortic valve','பெருந்தமனி வால்வு'],
 'vessel-vena-cava':['Venae cavae','பெருஞ்சிரைகள்'],
 'vessel-pulmonary-trunk':['Pulmonary trunk','நுரையீரல் முதன்மைத் தமனி'],
 'vessel-pulmonary-arteries':['Pulmonary arteries','நுரையீரல் தமனிகள்'],
 'vessel-pulmonary-veins':['Pulmonary veins','நுரையீரல் சிரைகள்'],
 'vessel-ascending-aorta':['Ascending aorta','மேலேறும் பெருந்தமனி'],
 'vessel-aortic-arch':['Aortic arch','பெருந்தமனி வளைவு'],
 'vessel-coronary':['Coronary arteries','இதயத் தமனிகள்']
});

/** Presents approved reference meshes and a user-controlled, schematic flow animation. */
class OrganStudio {
 constructor(doc){
  this.doc=doc;this.el=Object.fromEntries(['viewer','stage','outline','vessels','overview','isolate','zoom-in','zoom-out','reset','status','catalog','detail-type','detail-title','detail-text','view-label','language','expand','heartbeat','flow','flow-legend','structures','structure'].map(id=>[id,doc.getElementById(id)]));
  this.layers=new Map();this.organ='';this.part='';this.isolated=false;this.outline=true;this.vessels=true;this.beating=false;this.flowing=false;this.animation=0;this.ready=false;
  try{this.language=localStorage.getItem('ss_lang')==='ta'?'ta':'en'}catch{this.language='en'}
 }
 tr(en,ta){return this.language==='ta'?ta:en;}
 /** Start after binding controls. Recover without ever modifying the original atlas. */
 async start(){
  this.bind();this.localize();this.updateUI();
  try{
   this.setup();
   const [index,source]=await Promise.all([fetch('./models/manifest.json?v=2'),fetch('./models/organ-atlas'+(this.lite?'-lite':'')+'.glb.gz?v=2')]);
   if(!index.ok||!source.ok||!source.body)throw Error('Reference unavailable');
   const catalogMap=await index.json();
   const glb=await new Response(source.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   const {scene}=await new GLTFLoader().parseAsync(glb,location.href);
   scene.traverse(m=>{if(m.isMesh&&catalogMap[m.name])this.layers.set(m.name,{mesh:m,group:catalogMap[m.name].group,solid:m.material.clone()});});
   if(this.layers.size!==Object.keys(catalogMap).length||!this.layers.has('body-context'))throw Error('Reference catalogue mismatch');
   this.scene.add(scene);
   this.scene.updateMatrixWorld(true);
   const box=this.box('heart',false);this.heartPivot=new T.Group();this.heartPivot.position.copy(box.getCenter(new T.Vector3()));this.scene.add(this.heartPivot);this.heartPivot.updateMatrixWorld(true);
   for(const [key,row] of this.layers)if(key.startsWith('heart-'))this.heartPivot.attach(row.mesh);
   this.makeFlow();
   this.tracks.visible=false;
   this.ready=true;this.el.status.hidden=true;this.updateUI();
   this.select(catalog[new URLSearchParams(location.search).get('organ')] ? new URLSearchParams(location.search).get('organ') : '');
  }catch(err){
   console.error(err);this.el.status.textContent=this.tr('The organ model could not load. Reload to try again.','உறுப்புகள் ஏற்றப்படவில்லை. பக்கத்தை மீண்டும் திறந்து பாருங்கள்.');this.el.status.hidden=false;
  }
 }
 /** Build renderer and controls; a CPU path keeps static models usable when WebGL is unavailable. */
 setup(){
  const canvas=this.doc.createElement('canvas');const context=canvas.getContext('webgl2',{antialias:true,alpha:true});
  this.lite=!context;
  this.renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:true}):new CanvasAtlas(this.doc);
  if(context){this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.06;}
  const node=this.renderer.domElement;node.setAttribute('aria-label','3D organs, drag to rotate and pinch to zoom');node.tabIndex=0;this.el.stage.append(node);
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(37,1,.004,100);this.camera.position.set(0,1,3);
  this.orbit=new OrbitControls(this.camera,node);this.orbit.minDistance=.080;this.orbit.maxDistance=8;this.orbit.addEventListener('change',()=>this.draw());
  node.addEventListener('pointerdown',e=>{this.down=[e.clientX,e.clientY];});
  node.addEventListener('pointerup',e=>{if(this.down&&Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])<7)this.pick(e);this.down=null;});
  node.addEventListener('keydown',e=>{if(!['+','=','-'].includes(e.key))return;e.preventDefault();this.zoom(e.key==='-'?1.22:.82);});
  this.scene.add(new T.HemisphereLight(0xffead8,0x718b80,2.05));
  for(const [c,i,x,y,z] of [[0xffe8cf,2.35,2,3,3],[0xcdf4e9,1.65,-2,1,2],[0xc5e8ff,2.0,0,2,-3]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);this.scene.add(l);}
  new ResizeObserver(()=>this.resize()).observe(this.el.stage);this.resize();
 }
 /** Snapshot real mesh bounds from the selected collection, not a clinical measurement. */
 box(group,includeVessels=true){
  const result=new T.Box3();
  for(const [key,row] of this.layers)if(row.group===group&&(includeVessels||!key.startsWith('vessel-')))result.expandByObject(row.mesh);
  return result;
 }
 center(key){return new T.Box3().setFromObject(this.layers.get(key).mesh).getCenter(new T.Vector3());}
 /** Build two disconnected teaching tracks so the demonstration does not imply a shortcut. */
 makeFlow(){
  this.tracks=new T.Group();this.scene.add(this.tracks);this.tracks.visible=false;
  const blue=0x65d9ff, warm=0xffa272;
  const p=(x,y,z)=>new T.Vector3(x,y,z);
  const route=[
   [blue,[p(-.026,1.323,-.017),this.center('heart-right-atrium'),this.center('valve-tricuspid'),this.center('heart-right-ventricle'),this.center('valve-pulmonary'),this.center('vessel-pulmonary-trunk'),p(-.031,1.284,-.034),p(-.066,1.279,-.039)]],
   [warm,[p(.066,1.267,-.037),p(.033,1.263,-.027),this.center('heart-left-atrium'),this.center('valve-mitral'),this.center('heart-left-ventricle'),this.center('valve-aortic'),this.center('vessel-ascending-aorta'),this.center('vessel-aortic-arch'),p(.006,1.324,-.065)]]
  ];
  this.flowPaths=route.map(([color,points])=>{
   const curve=new T.CatmullRomCurve3(points);
   const tube=new T.Mesh(new T.TubeGeometry(curve,54,.00125,5,false),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,roughness:.5,transparent:true,opacity:.72,depthWrite:false}));
   this.tracks.add(tube);
   const gg=new T.SphereGeometry(.0034,10,7);
   const mm=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.7});
   const dots=Array.from({length:6},()=>{const dot=new T.Mesh(gg,mm);this.tracks.add(dot);return dot;});
   return {curve,dots};
  });
 }
 bind(){
  const e=this.el;
  e.language.addEventListener('click',()=>{this.language=this.language==='en'?'ta':'en';try{localStorage.setItem('ss_lang',this.language)}catch{}this.localize();this.updateUI();});
  e.overview.addEventListener('click',()=>this.select(''));
  e.isolate.addEventListener('click',()=>{if(!this.ready||!this.organ)return;this.isolated=!this.isolated;this.apply();this.frame();});
  e.outline.addEventListener('click',()=>{if(!this.ready)return;this.outline=!(this.outline&&!this.isolated);if(this.outline)this.isolated=false;this.apply();});
  e.vessels.addEventListener('click',()=>{if(!this.ready)return;this.vessels=!this.vessels;if(!this.vessels&&this.part.startsWith('vessel-'))this.choosePart('');this.apply();});
  e['zoom-in'].addEventListener('click',()=>this.zoom(.79));e['zoom-out'].addEventListener('click',()=>this.zoom(1.26));e.reset.addEventListener('click',()=>this.frame());
  e.heartbeat.addEventListener('click',()=>this.motion('beating'));
  e.flow.addEventListener('click',()=>this.motion('flowing'));
  e.structure.addEventListener('change',()=>this.choosePart(e.structure.value));
  e.expand.addEventListener('click',async()=>{if(this.doc.fullscreenElement===e.viewer){await this.doc.exitFullscreen();return;}if(e.viewer.classList.contains('expanded')){e.viewer.classList.remove('expanded');this.expandState();return;}try{await e.viewer.requestFullscreen();}catch{e.viewer.classList.add('expanded');this.expandState();}});
  this.doc.addEventListener('fullscreenchange',()=>this.expandState());
  this.doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&e.viewer.classList.contains('expanded')){e.viewer.classList.remove('expanded');this.expandState();}});
  this.doc.addEventListener('visibilitychange',()=>{if(this.doc.hidden){this.beating=false;this.flowing=false;this.tickState();if(this.ready)this.apply();}});
 }
 localize(){
  this.doc.documentElement.lang=this.language;
  for(const x of this.doc.querySelectorAll('[data-ta]')){x.dataset.en??=x.textContent;x.textContent=this.tr(x.dataset.en,x.dataset.ta);}
  this.el.language.textContent=this.tr('தமிழ்','English');
  this.el.catalog.replaceChildren();
  for(const [key,[en,ta,color]] of Object.entries(catalog)){
   const b=this.doc.createElement('button');b.type='button';b.dataset.organ=key;b.textContent=this.tr(en,ta);b.style.setProperty('--organ',color);
   b.addEventListener('click',()=>{this.select(key);if(matchMedia('(max-width:760px)').matches)this.el.viewer.scrollIntoView({block:'start',behavior:'instant'});});
   this.el.catalog.append(b);
  }
  this.el.structure.replaceChildren(new Option(this.tr('Whole heart','முழு இதயம்'),''));
  for(const [key,[en,ta]] of Object.entries(parts))this.el.structure.add(new Option(this.tr(en,ta),key));
  this.el.structure.value=this.part;
 }
 /** Choose an organ and reset unrelated animation and focus before framing it. */
 select(key){
  if(!this.ready)return;
  this.organ=key;this.part='';this.isolated=Boolean(key);
  if(key!=='heart'){this.beating=false;this.flowing=false;this.tickState();}
  this.apply();this.frame();this.el.structure.value='';
 }
 choosePart(key){
  if(!this.ready||this.organ!=='heart')return;
  this.part=key;
  if(key.startsWith('vessel-'))this.vessels=true;
  this.apply();this.frame();
 }
 /** Update only the viewer's own meshes and markings; no cross-route dependencies. */
 apply(){
  for(const [key,row] of this.layers){
   const material=row.mesh.material, group=row.group, vessel=key.startsWith('vessel-');
   row.mesh.visible=group==='context'?(this.outline&&!this.isolated):
      (!this.isolated||group===this.organ||(this.flowing&&(key==='lung-left'||key==='lung-right')))&&(!vessel||this.vessels);
   const alpha=group==='context' ? .24:(this.part&&row.mesh.visible&&key!==this.part ? .20:
       this.flowing&&group==='heart'&&!vessel ? .35:this.flowing&&group==='lungs' ? .23:1);
   material.color.copy(row.solid.color);
   if(this.part===key)material.color.lerp(new T.Color(0xffe6a2),.40);
   if(material.opacity!==alpha){material.opacity=alpha;material.transparent=alpha<1;material.depthWrite=alpha===1;material.needsUpdate=true;}
  }
  if(this.lite)this.renderer.palette.clear();
  if(this.tracks)this.tracks.visible=this.flowing;
  this.updateUI();this.draw();
 }
 updateUI(){
  const e=this.el;const a=catalog[this.organ];const n=parts[this.part];
  for(const b of e.catalog.children){b.disabled=!this.ready;b.setAttribute('aria-pressed',String(b.dataset.organ===this.organ));}
  for(const key of ['outline','vessels','overview','reset','zoom-in','zoom-out','heartbeat','flow'])e[key].disabled=!this.ready;
  e.isolate.disabled=!this.ready||!this.organ;
  for(const [key,on] of [['outline',this.outline&&!this.isolated],['vessels',this.vessels],['isolate',this.isolated],['heartbeat',this.beating],['flow',this.flowing]])e[key].setAttribute('aria-pressed',String(on));
  e['flow-legend'].hidden=!this.flowing;e.structures.hidden=this.organ!=='heart';
  e['view-label'].textContent=n?this.tr(n[0],n[1]):a?this.tr(a[0],a[1]):this.tr('BODY OVERVIEW','முழு உடல்');
  e['detail-type'].textContent=a?this.tr('ORGAN FOCUS','உறுப்பு பார்வை'):this.tr('BODY OVERVIEW','முழு உடல்');
  e['detail-title'].textContent=n?this.tr(n[0],n[1]):a?this.tr(a[0],a[1]):this.tr('Watch the organs in place.','உறுப்புகள் இருக்கும் இடத்தைப் பாருங்கள்.');
  e['detail-text'].textContent=a?this.tr(a[3],a[4]):this.tr('Drag to turn the model. Tap an organ or use the list to look closer.','மாதிரியை இழுத்துச் சுழற்றுங்கள். அருகில் பார்க்க உறுப்பைத் தொடுங்கள் அல்லது பட்டியலில் தேர்ந்தெடுங்கள்.');
  e.structure.value=this.part;
 }
 /** Fit the chosen tissue and correct portrait clipping without forcing camera orbit. */
 frame(){
  if(!this.ready)return;
  let bounds=this.part?new T.Box3().setFromObject(this.layers.get(this.part).mesh):this.organ?this.box(this.organ,this.vessels):this.box('context');
  if(this.flowing&&!this.part){bounds=bounds.clone();bounds.union(new T.Box3().setFromPoints(this.flowPaths.flatMap(x=>x.curve.points)));}
  if(bounds.isEmpty())return;
  const size=bounds.getSize(new T.Vector3()),target=bounds.getCenter(new T.Vector3());
  const u=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
  const distance=Math.max(size.y/(1.53*u),size.x/(1.65*u*this.camera.aspect),.10)+size.z*.38;
  this.orbit.target.copy(target);this.camera.position.copy(target).add(new T.Vector3(.03*distance,.035*distance,distance));
  this.orbit.update();this.draw();
 }
 zoom(factor){
  if(!this.ready)return;
  const d=this.camera.position.clone().sub(this.orbit.target);d.setLength(T.MathUtils.clamp(d.length()*factor,.085,8));
  this.camera.position.copy(this.orbit.target).add(d);this.orbit.update();this.draw();
 }
 resize(){
  const w=this.el.stage.clientWidth,h=this.el.stage.clientHeight;if(!w||!h)return;
  const previous=this.camera.aspect;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  this.renderer.setSize(w,h,false);
  if(this.ready&&Math.abs(this.camera.aspect-previous)>.15)this.frame();else this.draw();
 }
 expandState(){this.el.expand.setAttribute('aria-pressed',String(this.doc.fullscreenElement===this.el.viewer||this.el.viewer.classList.contains('expanded')));}
 draw(){if(this.renderer)this.renderer.render(this.scene,this.camera);}
 pick(event){
  if(!this.ready)return;const box=this.renderer.domElement.getBoundingClientRect();
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((event.clientX-box.left)*2/box.width-1,1-(event.clientY-box.top)*2/box.height),this.camera);
  const scene=[...this.layers.values()].filter(row=>row.mesh.visible&&row.group!=='context').map(row=>row.mesh);
  const hit=ray.intersectObjects(scene,false)[0];if(!hit)return;
  const row=this.layers.get(hit.object.name);
  if(row.group==='heart'&&this.organ==='heart'&&parts[hit.object.name])this.choosePart(hit.object.name);
  else this.select(row.group);
 }
 motion(key){
  if(!this.ready)return;
  const next=!this[key];if(next&&this.organ!=='heart')this.select('heart');
  this[key]=next;
  if(this.flowing){this.vessels=true;this.part='';}
  this.tickState();this.apply();
  if(key==='flowing')this.frame();
  if(next&&matchMedia('(max-width:760px)').matches)this.el.viewer.scrollIntoView({block:'start',behavior:'instant'});
 }
 /** Run only while motion is requested. Lite rendering is throttled and paused in background. */
 tickState(){
  if(this.animation){cancelAnimationFrame(this.animation);this.animation=0;}
  if(!this.beating)this.heartPivot?.scale.setScalar(1);
  if(!this.beating&&!this.flowing)return;
  const start=performance.now();let last=-Infinity;
  const tick=now=>{
   if(now-last>(this.lite?63:16)){
    const t=(now-start)/1000;last=now;
    if(this.beating){
     const p=t%1;const squeeze=Math.exp(-((p-.17)**2)/.009)+.32*Math.exp(-((p-.38)**2)/.009);
     this.heartPivot.scale.set(1-.064*squeeze,1-.042*squeeze,1-.060*squeeze);
    }
    if(this.flowing)for(const [i,{curve,dots}] of this.flowPaths.entries())for(const [j,dot] of dots.entries())dot.position.copy(curve.getPointAt((t*.36+j/dots.length+i*.12)%1));
    this.draw();
   }
   this.animation=requestAnimationFrame(tick);
  };
  this.animation=requestAnimationFrame(tick);
 }
}
const studio=new OrganStudio(document);studio.start();
