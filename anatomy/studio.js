/** Owns the standalone WebGL atlas lifecycle. No patient data, background APIs or clinic integration. */
import * as T from 'three';
import {CanvasAtlas} from './canvas-atlas.js?v=4';
import { OrbitControls } from './vendor/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/examples/jsm/loaders/GLTFLoader.js';

// Quick views use verified mesh names, not diagnoses or inferred clinical annotations.
const regions = {
 head:{en:'HEAD / SKULL',ta:'தலை / மண்டை ஓடு'},
 shoulder:{name:'Scapula · Right',en:'SHOULDER',ta:'தோள்',radius:.155,offset:[0,.015,.01],direction:[-.53,.12,-.86]},
 spine:{name:'Vertebra L4',en:'LOWER SPINE',ta:'கீழ் முதுகெலும்பு',radius:.174,offset:[0,.075,0],direction:[-.31,.08,-.95]},
 knee:{name:'Patella · Right',en:'KNEE',ta:'முழங்கால்',radius:.177,offset:[0,.015,-.01],direction:[-.25,.02,1]}
};
const landmarkNames = [
 [/femur/i,'தொடை எலும்பு','இடுப்புக்கும் முழங்காலுக்கும் இடையிலுள்ள எலும்பு.'],
 [/patella/i,'முழங்கால் சில்லு','முழங்கால் மூட்டின் முன்புறத்தில் உள்ளது.'],
 [/scapula/i,'தோள்பட்டை எலும்பு','மேல் விலாப்பகுதியின் பின்புறத்தில் உள்ளது.'],
 [/clavicle/i,'காறை எலும்பு','மார்பெலும்புக்கும் தோள்பட்டை எலும்புக்கும் இடையில் உள்ளது.'],
 [/vertebra/i,'முதுகெலும்பு முள்','முதுகுத்தண்டை உருவாக்கும் எலும்புகளில் ஒன்று.'],
 [/sciatic nerve/i,'சயாட்டிக் நரம்பு','இடுப்பிலிருந்து தொடையின் பின்புறம் செல்லும் பெரிய நரம்பு.'],
 [/deltoid/i,'தோள் தசை','கையை உயர்த்த உதவும் தோள் தசை.']
];
const references=[
 [/patella/i,'It helps the thigh muscles straighten the knee by improving their leverage.','முழங்காலை நீட்டும் போது தொடைத் தசைகள் திறம்படச் செயல்பட உதவுகிறது.','8-4-bones-of-the-lower-limb'],
 [/femur/i,'It meets the hip socket at its upper end and the tibia and kneecap at its lower end.','மேலே இடுப்பு மூட்டிலும், கீழே முழங்கால் மூட்டிலும் இணைகிறது.','8-4-bones-of-the-lower-limb'],
 [/scapula/i,'The shoulder socket is on the outer edge of the shoulder blade.','தோள் மூட்டின் குழி தோள்பட்டை எலும்பின் வெளிப்புற விளிம்பில் உள்ளது.','8-1-the-pectoral-girdle'],
 [/clavicle/i,'It connects the shoulder blade with the front of the chest.','தோள்பட்டை எலும்பையும் மார்பின் முன்பகுதியையும் இணைக்கிறது.','8-1-the-pectoral-girdle'],
 [/vertebra/i,'The bones of the spine support the head and trunk; together they also protect the spinal cord.','முதுகெலும்புகள் தலை மற்றும் உடலைத் தாங்கி முதுகுத்தண்டையும் பாதுகாக்கின்றன.','7-3-the-vertebral-column']
];
const labels = {bones:'Bone', muscles:'Muscle', nerves:'Nerve layer'};
// The female display uses one sculpture and schematic nerve paths aligned to its joints. Never overlay the separate CT skeleton.
const modelAssets = Object.freeze({
 male:Object.freeze({bones:'bones',muscles:'muscles',nerves:'nerves'}),
 female:Object.freeze({bones:'female-study-bones',muscles:'female-muscles',nerves:'female-nerves'})
});
const assetRevision='layers-4';
// Linear glTF factors from the approved female model (identical in full and Lite).
// Apply them as a display finish to male assets, without changing anatomical geometry.
const studioFinish=Object.freeze({
 bones:Object.freeze([.70,.58,.43,.60]),
 muscles:Object.freeze([.50,.105,.078,.64]),
 nerves:Object.freeze([.94,.54,.055,.60])
});
const notes = [
 ['cranium','The upper part of the skull that surrounds and protects the brain.'],
 ['frontal bone','The skull bone that forms the forehead and the roof of the eye sockets.'],
 ['parietal bone','One of the paired bones that form the upper sides and roof of the skull.'],
 ['occipital bone','The bone at the back and base of the skull.'],
 ['temporal bone','One of the paired bones at the side and base of the skull, around the ear.'],
 ['zygomatic bone','The cheekbone, which also forms part of the outer eye socket.'],
 ['maxilla','One of the upper-jaw bones that supports the upper teeth.'],
 ['rib','Part of the rib cage surrounding the heart and lungs.'],
 ['metacarpal','One of the bones of the palm between the wrist and fingers.'],
 ['metatarsal','One of the long bones between the hindfoot and toes.'],
 ['phalanx','One of the small bones that make up a finger or toe.'],
 ['femur','The thigh bone, connecting the hip to the knee.'],
 ['patella','The kneecap, located in front of the knee joint.'],
 ['tibia','The larger of the two bones of the lower leg.'],
 ['fibula','The slender bone along the outer side of the lower leg.'],
 ['humerus','The upper-arm bone, connecting the shoulder to the elbow.'],
 ['scapula','The shoulder blade, on the back of the upper rib cage.'],
 ['clavicle','The collarbone, between the sternum and shoulder blade.'],
 ['radius','The forearm bone on the thumb side.'],
 ['ulna','The forearm bone on the little-finger side.'],
 ['mandible','The lower jaw bone.'],
 ['vertebra','One of the bones that form the spine.'],
 ['sacrum','The triangular bone at the base of the spine, between the two sides of the pelvis.'],
 ['sternum','The breastbone, in the center of the front of the rib cage.'],
 ['calcaneus','The heel bone.'],
 ['deltoid','A shoulder muscle involved in lifting the arm.'],
 ['biceps brachii','A muscle at the front of the upper arm that helps bend the elbow and turn the palm upward.'],
 ['triceps brachii','A muscle at the back of the upper arm that straightens the elbow.'],
 ['pectoralis major','A broad chest muscle involved in moving the upper arm toward the body.'],
 ['rectus abdominis','A paired muscle along the front of the abdomen.'],
 ['trapezius','A broad upper-back muscle that helps move and stabilize the shoulder blade.'],
 ['gastrocnemius','A superficial calf muscle that helps lift the heel.'],
 ['soleus','A deep calf muscle involved in pointing the foot downward.'],
 ['gluteus maximus','A large buttock muscle that helps extend the hip.'],
 ['rectus femoris','A front-thigh muscle that crosses both the hip and knee.'],
 ['sciatic nerve','A major nerve passing from the pelvis into the back of the thigh.'],
 ['median nerve','A major upper-limb nerve that runs through the carpal tunnel at the wrist.'],
 ['radial nerve','A major upper-limb nerve that runs behind the upper-arm bone.'],
 ['ulnar nerve','A major upper-limb nerve that passes near the inner elbow toward the little-finger side of the hand.'],
 ['tibial nerve','A branch of the sciatic nerve that travels through the back of the lower leg.'],
 ['femoral nerve','A major nerve supplying the front of the thigh.'],
 ['cauda equina','A bundle of spinal nerve roots below the end of the spinal cord.'],
 ['brachial plexus','A network of nerves between the neck and shoulder that supplies the upper limb.'],
 ['optic nerve','The nerve that carries visual signals from the eye toward the brain.'],
 ['vagus nerve','A cranial nerve that travels from the brainstem through the neck toward chest and abdominal organs.']
];

/** Mounts the viewer and owns its layer cache, selection, orbit camera and local DOM controls. */
class AnatomyStudio {
 constructor(doc) {
  this.doc=doc;
  this.stage=doc.getElementById('viewport');
  this.viewer=doc.getElementById('viewer');
  this.status=doc.getElementById('status');
  this.buttons=Array.from(doc.querySelectorAll('[data-layer]'));
  this.layers={};
  this.rows=[];
  this.model='male';
  this.modelCache={};
  this.modelButtons=Array.from(doc.querySelectorAll('[data-model]'));
  this.current=null;
  this.region='';
  this.tourFrame=0;
  this.tourActive=false;
  this.tourToken=0;
  this.motionByLayer=new WeakMap();
  this.motion=null;
  this.tourLayers=null;
  this.panning=false;
  this.inspecting=false;
  this.isolated=null;
  this.language='en';
  this.loader=new GLTFLoader();
  this.ray=new T.Raycaster();
  this.lightSelect=new T.MeshStandardMaterial({color:0x82e6d7,roughness:.42,emissive:0x12453d});
  this.hit=new T.Vector3();
  this.el=Object.fromEntries(['lookup','results','count','part-name','part-info','part-layer','view-state','focus','inventory','expand','details','close-details','graphics-mode','open-search','isolate','lang','tour','part-more','part-role','part-ref','model-caption','model-coverage','show-info','info-dialog','info-title','close-info','model-switch','bar-model-slot','immersive-model-slot','pan-toggle','desktop-part-placeholder','desktop-part-content','desktop-part-layer','desktop-part-name','desktop-part-info','desktop-part-role','desktop-part-ref'].map(id=>[id,doc.getElementById(id)]));
 }
 /** Bind the browser controls, populate searchable source terms, then load the initial scene. */
 async start() {
  const preferred=(()=>{try{return localStorage.getItem('ss_lang')}catch{return 'en'}})();
  this.localize(preferred==='ta'?'ta':'en');
  this.el.lang.addEventListener('click',()=>this.localize(this.language==='ta'?'en':'ta'));
  this.el.tour.addEventListener('click',()=>this.tourActive?this.stopTour():this.playTour());
  this.modelButtons.forEach(b=>b.addEventListener('click',()=>this.switchModel(b.dataset.model)));
  this.el['show-info'].addEventListener('click',()=>{if(this.current&&!this.el['info-dialog'].open)this.el['info-dialog'].showModal();});
  this.el['pan-toggle'].addEventListener('click',()=>{this.stopTour();this.setPan(!this.panning);});
  this.el['close-info'].addEventListener('click',()=>this.el['info-dialog'].close());
  this.el.isolate.addEventListener('click',()=>this.setIsolation(!this.isolated));
  this.doc.querySelectorAll('[data-region]').forEach(b=>b.addEventListener('click',()=>this.regionView(b.dataset.region)));
  this.buttons.forEach(b=>{b.disabled=true;b.addEventListener('click',()=>this.toggle(b.dataset.layer));});
  this.doc.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>this.view(b.dataset.view)));
  this.el.lookup.addEventListener('input',()=>this.list());
  this.el.focus.addEventListener('click',()=>{
   if(!this.current)return;
   this.stopTour();
   this.frame(this.current.mesh,{tight:!!this.isolated,front:!this.isolated});
  });
  this.el['close-details'].addEventListener('click',()=>this.clearSelection());
  this.el.expand.addEventListener('click',()=>this.toggleExpanded());
  this.el['open-search'].addEventListener('click',()=>this.openSearch());
  this.doc.addEventListener('fullscreenchange',()=>this.updateExpandControl());
  this.doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&this.viewer.classList.contains('is-expanded'))this.setExpanded(false);
  });
  try {
   this.setup();
   const requested=new URLSearchParams(location.search).get('model')==='female'?'female':'male';
   await this.switchModel(requested);
  } catch(err) {
   console.error(err);
   this.status.textContent=this.tr('The model could not load. Reload to try again.','மாதிரியைத் திறக்க முடியவில்லை. மீண்டும் ஏற்றிப் பாருங்கள்.');
   this.status.hidden=false;
  }
 }
 /** Construct a WebGL scene; the responsive canvas owns pointer gestures only inside the stage. */
 setup() {
  const gpuCanvas=this.doc.createElement('canvas');
  const context=gpuCanvas.getContext('webgl2',{antialias:true,alpha:true});
  if(context){
   this.renderer=new T.WebGLRenderer({canvas:gpuCanvas,context,antialias:true,alpha:true});
   this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
   this.renderer.toneMapping=T.ACESFilmicToneMapping;
   this.renderer.toneMappingExposure=1.18;
  }else{
   this.renderer=new CanvasAtlas(this.doc);
   this.lite=true;
   this.el['graphics-mode'].hidden=false;
  }
  const canvas=this.renderer.domElement;
  canvas.tabIndex=0;
  this.stage.append(canvas);
  this.tag=this.doc.createElement('span');
  this.tag.className='model-tag';
  this.tag.hidden=true;
  this.stage.append(this.tag);
  this.scene=new T.Scene();
  this.camera=new T.PerspectiveCamera(36,1,.002,100);
  this.camera.position.set(0,1,3);
  this.orbit=new OrbitControls(this.camera,canvas);
  this.orbit.enableDamping=false;
  this.orbit.minDistance=.040;
  this.orbit.maxDistance=16;
  this.orbit.zoomToCursor=true;
  this.orbit.listenToKeyEvents(canvas);
  canvas.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))this.stopTour();},true);
  this.setPan(false);
  this.orbit.minPolarAngle=.02;
  this.orbit.maxPolarAngle=Math.PI-.02;
  this.orbit.addEventListener('change',()=>this.draw());
  this.orbit.addEventListener('start',()=>{this.stopTour();this.el['view-state'].textContent=this.panning?this.tr('PAN VIEW','காட்சியை நகர்த்து'):this.tr('FREE ORBIT','சுழற்சி');});
  this.scene.add(new T.HemisphereLight(0xfff8e7,0x496457,2.2));
  for (const [color,power,pos] of [[0xffecdd,2.85,[2,4,3]],[0xd7e8ff,1.5,[-2,1,2]],[0xb6e3ce,2.06,[0,3,-3]]]) {
   const light=new T.DirectionalLight(color,power); light.position.set(...pos);this.scene.add(light);
  }
  new ResizeObserver(()=>this.resize()).observe(this.stage);
  const dock=this.doc.querySelector('.stage-dock'),layout=new ResizeObserver(()=>this.measureDock());
  layout.observe(dock);layout.observe(this.el.details);this.measureDock();
  this.points=new Map();
  let isMulti=false;
  canvas.addEventListener('pointerdown',e=>{
   if(!this.points.size)isMulti=false;
   this.points.set(e.pointerId,[e.clientX,e.clientY]);
   if(this.points.size>1)isMulti=true;
  });
  canvas.addEventListener('pointerup',e=>{
   const p=this.points.get(e.pointerId);
   this.points.delete(e.pointerId);
   if(p&&!isMulti&&e.button===0&&Math.hypot(e.clientX-p[0],e.clientY-p[1])<7)this.pick(e);
  });
  canvas.addEventListener('pointercancel',e=>this.points.delete(e.pointerId));
  this.resize();
 }
 /** Choose how left mouse / one-finger drag behaves. Right-drag and two fingers
  * continue to pan in either mode; wheel and pinch are always available. */
 setPan(on){
  this.panning=on;
  if(this.orbit){
   this.orbit.mouseButtons.LEFT=on?T.MOUSE.PAN:T.MOUSE.ROTATE;
   this.orbit.touches.ONE=on?T.TOUCH.PAN:T.TOUCH.ROTATE;
   this.orbit.domElement.setAttribute('aria-label',on?
    this.tr('3D anatomy model. Drag to pan; use Pan to switch back to rotation.','உடல் மாதிரி. நகர்த்த இழுக்கவும்; திருப்ப Pan பொத்தானைப் பயன்படுத்தவும்.'):
    this.tr('3D anatomy model. Drag to rotate; right-drag or use Pan to move.','உடல் மாதிரி. சுழற்ற இழுக்கவும்; நகர்த்த Pan பொத்தானைப் பயன்படுத்தவும்.'));
  }
  this.viewer.classList.toggle('is-panning',on);
  this.el['pan-toggle'].setAttribute('aria-pressed',String(on));
 }
 /** Reserve exactly the measured dock and selection heights, including translated labels. */
 measureDock(){
  const d=this.doc.querySelector('.stage-dock').getBoundingClientRect();
  const gap=Math.ceil(this.viewer.getBoundingClientRect().bottom-d.top);
  this.viewer.style.setProperty('--dock-space',Math.max(52,gap)+'px');
  this.viewer.style.setProperty('--selection-space',Math.ceil(this.el.details.getBoundingClientRect().height)+'px');
 }
 /** Use layout dimensions and redraw on resize, without a perpetual rendering loop. */
 resize() {
  const w=this.stage.clientWidth,h=this.stage.clientHeight;
  if(!w||!h)return;
  this.renderer.setSize(w,h,false);
  this.camera.aspect=w/h;
  this.camera.updateProjectionMatrix();
  if(this.home && this.bodyBox) {
   const next=this.fullBodyCamera();
   // Scale only full-body views after an orientation or fullscreen change, not closeups.
   if(this.orbit.target.distanceToSquared(this.home.target)<.00001){
    const scale=next.p.distanceTo(next.target)/this.home.p.distanceTo(this.home.target);
    this.camera.position.sub(this.orbit.target).multiplyScalar(scale).add(this.orbit.target);
   }
   this.home=next;
  }
  this.draw();
 }
 /** Fit the upright body from its actual height and width, not a sphere enlarged by the portrait aspect. */
 fullBodyCamera() {
  const size=this.bodyBox.getSize(new T.Vector3());
  const target=this.bodyBox.getCenter(new T.Vector3());
  const t=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
  const vertical=size.y/(2*t*.955);
  const horizontal=Math.hypot(size.x,size.z)/(2*t*this.camera.aspect*.96);
  return {target,p:target.clone().add(new T.Vector3(0,0,Math.max(vertical,horizontal)+size.z*.12))};
 }
 /** Use native fullscreen when available; otherwise occupy the complete browser viewport. */
 async toggleExpanded() {
  if(this.doc.fullscreenElement===this.viewer){await this.doc.exitFullscreen();return;}
  if(this.viewer.classList.contains('is-expanded')){this.setExpanded(false);return;}
  if(this.viewer.requestFullscreen){
   try {await this.viewer.requestFullscreen();return;}
   catch { /* Embedded and mobile browsers may deny native fullscreen. */ }
  }
  this.setExpanded(true);
 }
 /** Reach the search field from the dock, even with touch scrolling reserved for orbit. */
 async openSearch() {
  if(this.doc.fullscreenElement===this.viewer)await this.doc.exitFullscreen();
  if(this.viewer.classList.contains('is-expanded'))this.setExpanded(false);
  this.el.lookup.scrollIntoView({block:'center'});
  this.el.lookup.focus({preventScroll:true});
 }
 /** Own the fallback expansion class without modifying the site's sharing or navigation. */
 setExpanded(on) {
  this.viewer.classList.toggle('is-expanded',on);
  this.doc.body.classList.toggle('viewer-expanded',on);
  this.updateExpandControl();
 }
 /** Keep accessible button labels in sync with the browser, including Escape from native fullscreen. */
 updateExpandControl() {
  const on=this.doc.fullscreenElement===this.viewer||this.viewer.classList.contains('is-expanded');
  const label=on?this.tr('Exit expanded view','முழுத்திரையிலிருந்து வெளியேறு'):this.tr('Expand viewer','முழுத்திரை');
  this.el.expand.setAttribute('aria-label',label);
  this.el.expand.setAttribute('aria-pressed',String(on));
  this.el.expand.title=label;
  const slot=on?this.el['immersive-model-slot']:this.el['bar-model-slot'];
  if(this.el['model-switch'].parentElement!==slot)slot.append(this.el['model-switch']);
 }
 /** Switch subjects transactionally. The old model stays usable if a new asset fails. */
 async switchModel(model){
  if(this.swapping||this.loading||this.inspecting||!this.scene||(this.home&&model===this.model))return;
  this.stopTour();this.clearSelection();this.setRegion('');
  this.swapping=true;
  this.modelButtons.forEach(x=>x.disabled=true);
  this.buttons.forEach(x=>x.disabled=true);
  this.status.textContent=model==='female'?this.tr('Loading female atlas…','பெண் மாதிரி ஏற்றப்படுகிறது…'):this.tr('Loading male atlas…','ஆண் மாதிரி ஏற்றப்படுகிறது…');
  this.status.hidden=false;
  const previous={model:this.model,rows:this.rows,layers:this.layers,box:this.bodyBox,home:this.home};
  try{
   const dirs=Object.values(modelAssets[model]);
   let next=this.modelCache[model];
   if(!next){
    const records=await Promise.all(dirs.map(async id=>{
     const r=await fetch('./models/'+id+'.json?v='+assetRevision);
     if(!r.ok)throw new Error('Model catalog is unavailable: '+id);
     return r.json();
    }));
    next={rows:records.flatMap(x=>x.objects).sort((a,b)=>a.name.localeCompare(b.name)),layers:{}};
   }
   this.model=model;this.rows=next.rows;this.layers=next.layers;
   for(const state of Object.values(this.layers))this.scene.add(state.group);
   await this.show('bones',true);
   for(const state of Object.values(previous.layers))if(previous.layers!==this.layers)this.scene.remove(state.group);
   this.modelCache[model]=next;
   this.bodyBox=new T.Box3().setFromObject(this.layers.bones.group);
   this.home=this.fullBodyCamera();
   this.orbit.cursor.copy(this.home.target);
   this.orbit.maxTargetRadius=2.8;
   this.el.lookup.value='';
   this.view('reset');
   this.status.hidden=true;
   const nextUrl=new URL(location.href);
   if(model==='female')nextUrl.searchParams.set('model','female');else nextUrl.searchParams.delete('model');
   try{history.replaceState(null,'',nextUrl);}catch{}
  }catch(err){
   console.error(err);
   if(this.layers!==previous.layers)for(const state of Object.values(this.layers))this.scene.remove(state.group);
   Object.assign(this,{model:previous.model,rows:previous.rows,layers:previous.layers,bodyBox:previous.box,home:previous.home});
   for(const state of Object.values(this.layers))this.scene.add(state.group);
   this.status.textContent=this.tr('Could not load that model. Choose it again to retry.','மாதிரியைத் திறக்க முடியவில்லை. மீண்டும் தேர்வு செய்து பாருங்கள்.');
   this.status.hidden=false;
  }finally{
   this.swapping=false;
   this.modelButtons.forEach(x=>x.disabled=false);
   this.modelText();this.list();this.draw();
  }
 }
 /** Explain the coverage difference without pretending that male tissue layers are female. */
 modelText(){
  const female=this.model==='female';
  this.el['model-caption'].textContent=female?this.tr('ADULT FEMALE ATLAS','வயது வந்த பெண் மாதிரி'):this.tr('ADULT MALE ATLAS','வயது வந்த ஆண் மாதிரி');
  this.el['model-coverage'].textContent=female?(this.layers.nerves?.group.visible?
    this.tr('Illustrated anatomy · approximate nerve paths, not a scan','விளக்க மாதிரி · நரம்புப் பாதைகள் தோராயமானவை; ஸ்கேன் அல்ல'):
    this.tr('Illustrated bones and muscles','எலும்பு மற்றும் தசை விளக்க மாதிரி')):'';
  this.el.inventory.textContent=this.rows.length+this.tr(' named structures in this model.',' பெயரிடப்பட்ட உடல் பகுதிகள்.');
  this.modelButtons.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.model===this.model)));
  this.buttons.forEach(b=>{
   const omitted=!modelAssets[this.model][b.dataset.layer];
   b.disabled=this.swapping||omitted||!this.home;
   b.title=omitted?this.tr('Not available in the female model','பெண் மாதிரியில் இல்லை'):'';
   b.setAttribute('aria-pressed',String(!!this.layers[b.dataset.layer]?.group.visible));
  });
 }
 /** Request a compressed model on demand. The clinic service worker deliberately skips it. */
 async loadModel(layer) {
  const file=modelAssets[this.model][layer];
  if(!file)throw new Error('Unsupported model layer: '+layer);
  const url='./models/'+file+(this.lite?'-lite':'')+'.glb.gz?v='+assetRevision;
  const res=await fetch(url);
  if(!res.ok||!res.body)throw new Error('Missing model '+layer);
  const decoded=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return this.loader.parseAsync(decoded,new URL('./models/',location.href).href);
 }
 tr(english,tamil){return this.language==='ta'?tamil:english;}
 /** Keep the clinic locale shared and render dynamic detail text without altering source IDs. */
 localize(language){
  this.language=language;this.doc.documentElement.lang=language;
  try{localStorage.setItem('ss_lang',language);}catch{}
  const attrs=[['[data-ta]','ta','textContent'],['[data-ta-aria]','taAria','ariaLabel'],['[data-ta-placeholder]','taPlaceholder','placeholder']];
  for(const [selector,key,prop] of attrs)for(const node of this.doc.querySelectorAll(selector)){
    const orig=key+'Original';
    if(!(orig in node.dataset))node.dataset[orig]=node[prop]||'';
    node[prop]=this.tr(node.dataset[orig],node.dataset[key]);
  }
  this.el.lang.textContent=this.tr('தமிழ்','English');
  this.el.lang.ariaLabel=this.tr('Switch to Tamil','English-க்கு மாற்றவும்');
  this.el.tour.textContent=this.tourActive?this.tr('Stop orbit','நிறுத்து'):this.tr('Studio orbit','சுற்றிப் பார்');
  this.isolationLabel();
  this.modelText();
  if(this.current)this.detailText();
  else if(this.region==='head')this.headDetails();
  this.list();
  this.setPan(this.panning);
  this.updateExpandControl();
 }
 /** Present short educational notes separately from the 3D image; always retain the source name. */
 detailText(){
  if(!this.current)return;
  const {row}=this.current;
  const localized=landmarkNames.find(([rx])=>rx.test(row.name));
  const types={bones:'எலும்பு',muscles:'தசை',nerves:'நரம்பு'};
  this.el['part-layer'].textContent=this.tr(labels[row.layer].toUpperCase(),types[row.layer]);
  this.el['part-name'].textContent=row.name;
  this.el['info-title'].textContent=row.name;
  const note=notes.find(([term])=>row.name.toLowerCase().includes(term));
  const general=this.modelLocation(row);
  this.el['part-info'].textContent=this.tr(note?.[1]??general,localized?localized[1]+': '+localized[2]:note?.[1]??general);
  const schematic=this.model==='female'&&row.layer==='nerves';
  const ref=references.find(([rx])=>rx.test(row.name));
  this.el['part-more'].hidden=!ref&&!schematic;
  if(schematic){
   this.el['part-role'].textContent=this.tr('This pathway is drawn for learning. Its location and thickness are approximate, not individual measurements.','இது கற்றலுக்கான விளக்கப் பாதை. காட்டப்படும் இடமும் தடிமனும் தோராயமானவை.');
   this.el['part-ref'].href='https://openstax.org/books/anatomy-and-physiology-2e/pages/13-4-the-peripheral-nervous-system';
  }else if(ref){
   this.el['part-role'].textContent=this.tr(ref[1],ref[2]);
   this.el['part-ref'].href='https://openstax.org/books/anatomy-and-physiology-2e/pages/'+ref[3];
  }
   const link=this.el['part-more'].hidden?'':this.el['part-ref'].href;
  this.writeDetails(this.el['part-layer'].textContent,row.name,this.el['part-info'].textContent,
   link?this.el['part-role'].textContent:'',link);
 }
 /** Describe an unannotated mesh by its approximate location in this model,
  * explicitly not an anatomical measurement or an invented clinical role. */
 modelLocation(row){
  const p=new T.Box3().setFromObject(this.current.mesh).getCenter(new T.Vector3());
  const body=this.bodyBox;
  const f=(p.y-body.min.y)/(body.max.y-body.min.y);
  const band=f>.87?['head or neck','தலை அல்லது கழுத்துப் பகுதி']:
   f>.62?(Math.abs(p.x)>.19?['arm or hand','கைப் பகுதி']:['upper torso','மேல் உடற்பகுதி']):
   f>.46?['lower torso or pelvis','கீழ் உடல் அல்லது இடுப்புப் பகுதி']:
   f>.13?['leg','கால் பகுதி']:['ankle or foot','கணுக்கால் அல்லது பாதப் பகுதி'];
  const category={bones:['bone structure','எலும்புப் பகுதி'],muscles:['muscle structure','தசைப் பகுதி'],nerves:['nerve pathway','நரம்புப் பாதை']}[row.layer];
  return this.tr('This '+category[0]+' is shown in the '+band[0]+' of the model.', 'இந்த '+category[1]+' மாதிரியின் '+band[1]+'யில் காட்டப்படுகிறது.');
 }
 /** Keep the responsive inspector and mobile dialog synchronized without rewriting source terms. */
 writeDetails(layer,name,info,role='',link=''){
  this.el['desktop-part-placeholder'].hidden=!!name;
  this.el['desktop-part-content'].hidden=!name;
  for(const [k,val] of Object.entries({layer,name,info,role}))
   this.el['desktop-part-'+k].textContent=val;
  this.el['desktop-part-role'].hidden=!role;
  const ref=this.el['desktop-part-ref'];
  ref.hidden=!link;
  if(link)ref.href=link;else ref.removeAttribute('href');
 }
 /** Present the semantic Head result consistently across scan-derived and sculpted models. */
 headDetails(){
  this.writeDetails(this.tr('BONES','எலும்புகள்'),this.tr('Head / Skull','தலை / மண்டை ஓடு'),
   this.tr('The skull protects the brain and gives the face its shape. The lower jaw moves when you open your mouth.',
    'மண்டை ஓடு மூளையைப் பாதுகாத்து முகத்திற்கு வடிவம் அளிக்கிறது. வாயைத் திறக்கும்போது கீழ்த்தாடை நகர்கிறது.'),'',
   'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-2-the-skull');
 }
 /** Frame the entire head rather than one tiny patch of a named skull bone. */
 focusHead(){
  const box=new T.Box3();
  const skull=/cranium|frontal bone|parietal bone|temporal bone|occipital bone|mandible|zygomatic bone|maxilla|sphenoid|nasal bone/i;
  for(const mesh of Object.values(this.layers.bones.meshes)) {
   if(skull.test(mesh.userData.row?.name??''))box.expandByObject(mesh);
  }
  if(box.isEmpty())throw new Error('Missing head region');
  const center=box.getCenter(new T.Vector3());
  const size=box.getSize(new T.Vector3());
  const t=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
  const fit=Math.max(size.y,size.x/this.camera.aspect)/(2*t*.76)+size.z*.5;
  this.orbit.target.copy(center);
  this.camera.position.copy(center).add(new T.Vector3(0,0,fit));
  this.setPan(true);
  this.setRegion('head');
  this.headDetails();
  this.el['view-state'].textContent=this.tr('HEAD / SKULL','தலை / மண்டை ஓடு');
  this.orbit.update();
  this.draw();
 }
 /** Focus a known atlas region without triggering treatment suggestions. */
 async regionView(key){
  if(!this.home||this.swapping||this.loading||this.inspecting||!regions[key])return;
  const preset=regions[key];
  this.stopTour();this.clearSelection();
  try{
   await this.show('bones',true);
   if(key==='head'){this.focusHead();return;}
   const groupedSpine=this.model==='female'&&key==='spine';
   const ref=this.rows.find(x=>x.layer==='bones'&&x.name===(groupedSpine?'Spinal column':preset.name));
   if(!ref)throw new Error('Missing region anchor');
   const anchor=this.layers.bones.meshes[ref.id];
   const box=new T.Box3().setFromObject(anchor);
   const center=box.getCenter(new T.Vector3()).add(new T.Vector3(...preset.offset));
   if(groupedSpine)center.y=box.min.y+(box.max.y-box.min.y)*.22;
   this.setRegion(key);
   const direction=new T.Vector3(...preset.direction).normalize();
   const distance=preset.radius/Math.tan(T.MathUtils.degToRad(this.camera.fov/2))*Math.max(1,.72/this.camera.aspect);
   this.orbit.target.copy(center);
   this.camera.position.copy(center).addScaledVector(direction,distance);
   this.setPan(true);
   this.el['view-state'].textContent=this.tr(preset.en,preset.ta);
   this.orbit.update();this.draw();
  }catch(err){console.error(err);this.setRegion('');}
 }
 setRegion(key){
  this.region=key;
  this.doc.querySelectorAll('[data-region]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.region===key)));
 }
 /** Temporarily hide non-selected structures; all prior mesh visibility is restored in one operation. */
 setIsolation(state){
  if(state&&this.current&&!this.isolated){
   this.isolated=new Map();
   this.isolatedView={position:this.camera.position.clone(),target:this.orbit.target.clone()};
   for(const {meshes} of Object.values(this.layers))for(const mesh of Object.values(meshes)){
    this.isolated.set(mesh,mesh.visible);mesh.visible=mesh===this.current.mesh;
   }
   this.frame(this.current.mesh,{tight:true,front:true});
  }else if(!state&&this.isolated){
   for(const [mesh,visible] of this.isolated)mesh.visible=visible;
   this.isolated=null;
   this.camera.position.copy(this.isolatedView.position);
   this.orbit.target.copy(this.isolatedView.target);
   this.orbit.update();
  }
  this.isolationLabel();
  if(this.renderer)this.draw();
 }
 isolationLabel(){
  const label=this.isolated?this.tr('Show all structures','அனைத்தையும் பார்'):this.tr('Isolate structure','தனியாகப் பார்');
  this.el.isolate.setAttribute('aria-pressed',String(!!this.isolated));this.el.isolate.ariaLabel=label;this.el.isolate.title=label;
 }
 /** Play the approved Blender poses directly on the selected skeleton.
  * Unrigged layers are hidden for the demonstration only, never deformed.
  * Both renderers get identical transforms. A failed rig load is retryable
  * and is not presented as a successful camera-only demonstration. */
 async playTour(){
  if(!this.home||this.swapping||this.loading||this.inspecting)return;
  this.view('reset');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const model=this.model,layer=this.layers.bones;
  const token=++this.tourToken;
  this.tourActive=true;
  this.status.hidden=true;
  this.el.tour.textContent=this.tr('Stop orbit','நிறுத்து');
  this.el.tour.setAttribute('aria-pressed','true');
  this.el['view-state'].textContent=this.tr('LOADING MOVEMENT','அசைவு ஏற்றப்படுகிறது');
  try{
   let pending=this.motionByLayer.get(layer);
   if(!pending){
    pending=import('./studio-motion.js?v=1').then(({StudioMotion})=>StudioMotion.load(layer,model));
    this.motionByLayer.set(layer,pending);
   }
   const motion=await pending;
   if(token!==this.tourToken)return;
   this.motion=motion;
  }catch(error){
   this.motionByLayer.delete(layer);
   if(token!==this.tourToken)return;
   this.stopTour();
   this.el['view-state'].textContent=this.tr('FRONT VIEW','முன்புறத் தோற்றம்');
   this.status.textContent=this.tr('Movement could not load. Press Studio Orbit to retry.','அசைவை ஏற்ற முடியவில்லை. மீண்டும் சுற்றிப் பார் என்பதை அழுத்துங்கள்.');
   this.status.hidden=false;
   console.warn('Studio movement could not load:',error);
   return;
  }
  this.tourLayers=new Map(Object.values(this.layers).map(({group})=>[group,group.visible]));
  const temporarilyHidden=Object.values(this.layers).some(({group})=>group!==layer.group&&group.visible);
  for(const group of this.tourLayers.keys())group.visible=group===layer.group;
  this.updateLayerAppearance();this.modelText();
  this.el['view-state'].textContent=temporarilyHidden?
   this.tr('SKELETON MOTION · LAYERS RESTORE AFTER','எலும்புக்கூடு அசைவு · அடுக்குகள் மீண்டும் தோன்றும்'):
   this.tr('STUDIO ORBIT','ஸ்டூடியோ சுழற்சி');
  const start=performance.now(),duration=this.motion.duration;
  let last=0;
  const animate=now=>{
   if(token!==this.tourToken)return;
   const seconds=Math.min(duration,(now-start)/1000);
   if(now-last>(this.lite?75:30)||seconds===duration){
    // A user explicitly requested model motion. Reduced-motion preference
    // still suppresses the moving camera and its framing transition.
    const angle=reduce?-Math.PI/9:-this.motion.angleAt(seconds);
    this.motion.setTime(seconds);
    const room=reduce?1:Math.min(1,seconds/.55,(duration-seconds)/.68);
    const center=this.home.target.clone();center.y+=.16*room;
    const distance=this.home.p.distanceTo(this.home.target)*(1+.29*room);
    this.camera.position.copy(center).add(new T.Vector3(Math.sin(angle)*distance,0,Math.cos(angle)*distance));
    this.orbit.target.copy(center);
    this.camera.lookAt(center);this.draw();last=now;
   }
   if(seconds===duration){
    this.stopTour();
    this.camera.position.copy(this.home.p);this.orbit.target.copy(this.home.target);
    this.orbit.update();this.draw();
    this.el['view-state'].textContent=this.tr('FRONT VIEW','முன்புறத் தோற்றம்');
   } else this.tourFrame=requestAnimationFrame(animate);
  };
  this.tourFrame=requestAnimationFrame(animate);
 }
 /** Cancel a pending or active animation and restore each layer exactly once. */
 stopTour(){
  const pending=this.tourActive&&!this.tourLayers;
  this.tourToken++;
  if(this.tourFrame)cancelAnimationFrame(this.tourFrame);
  this.tourFrame=0;this.tourActive=false;
  if(this.motion){this.motion.reset();this.motion=null;}
  if(this.tourLayers){
   for(const [group,visible] of this.tourLayers)group.visible=visible;
   this.tourLayers=null;
   this.updateLayerAppearance();this.modelText();this.draw();
   this.el['view-state'].textContent=this.tr('DETAIL VIEW','அருகில்');
  }else if(pending){
   this.el['view-state'].textContent=this.tr('FRONT VIEW','முன்புறத் தோற்றம்');
  }
  this.el.tour.setAttribute('aria-pressed','false');
  this.el.tour.textContent=this.tr('Studio orbit','சுற்றிப் பார்');
 }
 /** Dismiss the sheet and remove the highlight without changing the camera position. */
 clearSelection() {
  this.setIsolation(false);
  if(this.current)this.current.mesh.material=this.current.original;
  this.current=null;
  this.el.details.hidden=true;
  this.writeDetails('','','');
  this.viewer.classList.remove('has-selection');
  if(this.el['info-dialog'].open)this.el['info-dialog'].close();
  this.draw();
 }
 /** Render only when the view or selection changes; pin the mobile label to the picked surface. */
 draw() {
  if (!this.renderer) return;
  this.renderer.render(this.scene,this.camera);
  if (!this.current || !this.current.mesh.visible || !this.layers[this.current.row.layer].group.visible) {
   this.tag.hidden=true;return;
  }
  const p=this.hit.clone().project(this.camera);
  this.tag.hidden=Math.abs(p.x)>.88||Math.abs(p.y)>.86||p.z>1||p.z< -1;
  this.tag.style.left=(50+50*p.x)+'%';
  this.tag.style.top=(50-50*p.y)+'%';
 }
 /** Lazily parse a layer once, index its mesh nodes by the export manifest IDs, and expose it. */
 async show(layer, visible) {
  if (!this.layers[layer]) {
   const model=await this.loadModel(layer);
   const meshes={};
   const byId=new Map(this.rows.filter(r=>r.layer===layer).map(r=>[r.id,r]));
   model.scene.traverse(o=>{
    if(o.isMesh && byId.has(o.name)){meshes[o.name]=o;o.userData.row=byId.get(o.name);}
   });
   if(Object.keys(meshes).length!==byId.size) throw new Error('Model index mismatch: '+layer);
   if(this.model==='male')this.applyStudioFinish(layer,meshes);
   this.layers[layer]={group:model.scene,meshes};
   this.scene.add(model.scene);
  }
  this.layers[layer].group.visible=visible;
  if(!visible&&this.current?.row.layer===layer)this.clearSelection();
  this.updateLayerAppearance();this.modelText();this.draw();
 }
 /** Apply the approved matte look to a newly loaded male tissue layer.
  * These materials belong to this GLB instance; colors and texture data in the source
  * files are untouched. Apply before adding meshes to the scene to avoid a color flash.
  */
 applyStudioFinish(layer,meshes){
  const [r,g,b,roughness]=studioFinish[layer];
  for(const material of new Set(Object.values(meshes).map(mesh=>mesh.material))){
   material.color.setRGB(r,g,b);
   material.roughness=roughness;
  }
 }
 /** Share the combined-layer opacity rule between the two models.
  * Solo views stay solid; selection preserves and restores the underlying material.
  */
 updateLayerAppearance(){
  const visible=key=>!!this.layers[key]?.group.visible;
  for(const [key,opacity] of [['muscles',(visible('bones')||visible('nerves')) ? .32 : 1],['bones',visible('nerves') ? .77 : 1]]){
   const state=this.layers[key];
   if(!state)continue;
   const materials=new Set(Object.values(state.meshes).map(mesh=>this.current?.mesh===mesh?this.current.original:mesh.material));
   for(const material of materials){
    if(material.opacity===opacity&&material.transparent===(opacity<1))continue;
    material.opacity=opacity;material.transparent=opacity<1;material.depthWrite=opacity===1;material.needsUpdate=true;
   }
  }
 }
 /** User can combine systems; a failed layer load leaves other systems usable and retryable. */
 async toggle(layer) {
  if(this.loading||this.swapping||this.inspecting||!modelAssets[this.model][layer])return;
  this.stopTour();this.setIsolation(false);
  this.loading=true;
  const visible=!this.layers[layer]?.group.visible;
  const msg=this.status;
  const b=this.buttons.find(x=>x.dataset.layer===layer);
  b.disabled=true;
  try {
   if(visible&&!this.layers[layer]){msg.textContent='Loading '+layer+'…';msg.hidden=false;}
   await this.show(layer,visible);
   msg.hidden=true;
  } catch(e){console.error(e);msg.textContent='Could not load '+layer+'. Tap the layer to retry.';msg.hidden=false;}
  finally {b.disabled=false;this.loading=false;}
 }
 /** Intersect only visible anatomy; clicks on empty space do not clear the last reference. */
 pick(e) {
  const rect=this.renderer.domElement.getBoundingClientRect();
  this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
  const candidates=Object.values(this.layers).filter(l=>l.group.visible).flatMap(l=>Object.values(l.meshes).filter(mesh=>mesh.visible));
  const part=this.ray.intersectObjects(candidates,false)[0];
  if(part)this.inspect(part.object.userData.row,part.point);
 }
 /** Select by source term, revealing its layer first if it is hidden. */
 async inspect(row,point) {
  if(!this.scene||this.swapping||this.loading||this.inspecting)return;
  this.inspecting=true;
  try {
   this.stopTour();
   await this.show(row.layer,true);
   const mesh=this.layers[row.layer].meshes[row.id];
   this.setIsolation(false);
   if(this.current) this.current.mesh.material=this.current.original;
   this.current={mesh,original:mesh.material,row};
   this.setRegion('');
   this.status.hidden=true;
   this.el['part-more'].open=false;
   mesh.material=this.lightSelect;
   this.hit.copy(point||new T.Box3().setFromObject(mesh).getCenter(new T.Vector3()));
   this.tag.textContent=row.name;
   this.detailText();
   this.el.details.hidden=false;
   this.viewer.classList.add('has-selection');
   this.measureDock();this.resize();
   if(!point){
    this.setRegion('');
    this.el['view-state'].textContent=this.tr('STRUCTURE VIEW','உடல் பகுதி');
    this.frame(mesh,{front:true});
   }
   this.draw();
  } catch(e){console.error(e);this.status.textContent='This structure could not be loaded. Try again.';this.status.hidden=false;}
  finally{this.inspecting=false;}
 }
 /** Keep the list small on mobile; the input can search all source records. */
 list() {
  const q=this.el.lookup.value.trim().toLowerCase();
  const headMatch=!q||/^(hea?d?|sk(u(l(l)?)?)?|cranium|தலை|மண்டை( ஓடு)?)$/i.test(q);
  const matches=q?this.rows.filter(r=>{
   const words=r.name.toLowerCase()+' '+(landmarkNames.find(([rx])=>rx.test(r.name))?.[1]||'');
   return q.split(/\s+/).every(t=>words.includes(t));
  }):this.rows.filter(r=>/^(Femur|Deltoid|Sciatic nerve|Patella|Median nerve)\b/i.test(r.name));
  this.el.count.textContent=q?(matches.length+' matches'+(matches.length>32?' · refine to see more':'')):this.rows.length+' named entries · try a landmark below';
  this.el.results.replaceChildren();
  if(headMatch){
   const li=this.doc.createElement('li'),button=this.doc.createElement('button');
   button.type='button';button.textContent=this.tr('Head / Skull','தலை / மண்டை ஓடு');
   button.addEventListener('click',()=>{this.regionView('head');if(matchMedia('(max-width:860px)').matches)this.viewer.scrollIntoView({block:'start'});});
   li.append(button);this.el.results.append(li);
   if(q)this.el.count.textContent=this.tr((matches.length+1)+' matches','தேடல் முடிவுகள்: '+(matches.length+1));
  }
  for(const row of matches.slice(0,32)){
   const li=this.doc.createElement('li');const btn=this.doc.createElement('button');
   btn.type='button';btn.textContent=row.name;btn.addEventListener('click',()=>{this.inspect(row);if(matchMedia('(max-width:860px)').matches)this.viewer.scrollIntoView({block:'start'});});
   li.append(btn);this.el.results.append(li);
  }
 }
 /** Keep a contextual camera outside neighboring bones; close fit is reserved for isolation. */
 frame(obj,{tight=false,front=false}={}) {
  const s=new T.Box3().setFromObject(obj).getBoundingSphere(new T.Sphere());
  const radius=tight?Math.max(.020,s.radius):Math.max(.035,s.radius*1.16);
  const dist=radius/Math.tan(T.MathUtils.degToRad(this.camera.fov/2))*Math.max(1,.68/this.camera.aspect);
  const direction=front?new T.Vector3(.12,.06,1).normalize():this.camera.position.clone().sub(this.orbit.target).normalize();
  this.orbit.target.copy(s.center);
  this.camera.position.copy(s.center).addScaledVector(direction,dist);
  this.setPan(true);
  this.orbit.update();this.draw();
 }
 /** Fixed presets are accessible alternatives to free orbit and pinch. */
 view(mode) {
  if(!this.home)return;
  this.stopTour();
  if(mode==='reset'){this.setRegion('');this.clearSelection();this.setPan(false);}
  else if(['front','back','side'].includes(mode)){this.setRegion('');this.setIsolation(false);this.setPan(false);if(!this.current)this.writeDetails('','','');}
  else if(mode==='in')this.setPan(true);
  let v=this.camera.position.clone().sub(this.orbit.target);
  switch(mode) {
   case 'reset':this.camera.position.copy(this.home.p);this.orbit.target.copy(this.home.target);break;
   case 'front':case 'back':case 'side':
    this.orbit.target.copy(this.home.target);
    v=mode==='side'?new T.Vector3(this.home.p.distanceTo(this.home.target),0,0):new T.Vector3(0,0,this.home.p.distanceTo(this.home.target)*(mode==='front'?1:-1));
    this.camera.position.copy(this.orbit.target).add(v);break;
   default:
    v.setLength(T.MathUtils.clamp(v.length()*(mode==='in'?.75:1.33),this.orbit.minDistance,this.orbit.maxDistance));
    this.camera.position.copy(this.orbit.target).add(v);break;
  }
  const caption={reset:['FRONT VIEW','முன்புறத் தோற்றம்'],front:['FRONT VIEW','முன்புறத் தோற்றம்'],back:['BACK VIEW','பின்புறத் தோற்றம்'],side:['SIDE VIEW','பக்கவாட்டுத் தோற்றம்'],in:['DETAIL VIEW','அருகில்'],out:['DETAIL VIEW','அருகில்']};
  this.el['view-state'].textContent=this.tr(...caption[mode]);
  this.orbit.update();
  this.draw();
 }
}
new AnatomyStudio(document).start();
