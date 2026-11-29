/** Owns the standalone WebGL atlas lifecycle. No patient data, background APIs or clinic integration. */
import * as T from 'three';
import {CanvasAtlas} from './canvas-atlas.js';
import { OrbitControls } from './vendor/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/examples/jsm/loaders/GLTFLoader.js';

// Quick views use verified mesh names, not diagnoses or inferred clinical annotations.
const regions = {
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
const notes = [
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
  this.current=null;
  this.region='';
  this.tourFrame=0;
  this.isolated=null;
  this.language='en';
  this.loader=new GLTFLoader();
  this.ray=new T.Raycaster();
  this.lightSelect=new T.MeshStandardMaterial({color:0x82e6d7,roughness:.42,emissive:0x12453d});
  this.hit=new T.Vector3();
  this.el=Object.fromEntries(['lookup','results','count','part-name','part-info','part-layer','view-state','focus','inventory','expand','details','close-details','graphics-mode','open-search','isolate','lang','tour','part-more','part-role','part-ref'].map(id=>[id,doc.getElementById(id)]));
 }
 /** Bind the browser controls, populate searchable source terms, then load the initial scene. */
 async start() {
  const preferred=(()=>{try{return localStorage.getItem('ss_lang')}catch{return 'en'}})();
  this.localize(preferred==='ta'?'ta':'en');
  this.el.lang.addEventListener('click',()=>this.localize(this.language==='ta'?'en':'ta'));
  this.el.tour.addEventListener('click',()=>this.tourFrame?this.stopTour():this.playTour());
  this.el.isolate.addEventListener('click',()=>this.setIsolation(!this.isolated));
  this.doc.querySelectorAll('[data-region]').forEach(b=>b.addEventListener('click',()=>this.regionView(b.dataset.region)));
  this.buttons.forEach(b=>{b.disabled=true;b.addEventListener('click',()=>this.toggle(b.dataset.layer));});
  this.doc.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>this.view(b.dataset.view)));
  this.el.lookup.addEventListener('input',()=>this.list());
  this.el.focus.addEventListener('click',()=>{
   if(!this.current)return;
   this.frame(this.current.mesh);
   // Leave the mobile canvas clear for close inspection; tap the mesh to bring details back.
   if(matchMedia('(max-width:850px)').matches)this.el.details.hidden=true;
  });
  this.el['close-details'].addEventListener('click',()=>this.clearSelection());
  this.el.expand.addEventListener('click',()=>this.toggleExpanded());
  this.el['open-search'].addEventListener('click',()=>this.openSearch());
  this.doc.addEventListener('fullscreenchange',()=>this.updateExpandControl());
  this.doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&this.viewer.classList.contains('is-expanded'))this.setExpanded(false);
  });
  try {
   const files=await Promise.all(Object.keys(labels).map(async layer=>{
    const res=await fetch('./models/'+layer+'.json');
    if(!res.ok) throw new Error(layer+' metadata '+res.status);
    return res.json();
   }));
   this.rows=files.flatMap(x=>x.objects).sort((a,b)=>a.name.localeCompare(b.name));
   this.el.inventory.textContent=files.map(x=>x.objects.length+' '+x.layer+' entries').join(' · ');
   this.list();
   this.setup();
   const b=this.buttons[0];
   await this.show(b.dataset.layer,true);
   this.bodyBox=new T.Box3().setFromObject(this.layers.bones.group);
   this.home=this.fullBodyCamera();
   this.view('reset');
   this.buttons.forEach(b=>b.disabled=false);
   this.status.hidden=true;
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
  canvas.setAttribute('aria-label','3D anatomy model. Drag to orbit; use view buttons or structure search for keyboard access.');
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
  this.orbit.minPolarAngle=.02;
  this.orbit.maxPolarAngle=Math.PI-.02;
  this.orbit.addEventListener('change',()=>this.draw());
  this.orbit.addEventListener('start',()=>{this.stopTour();this.el['view-state'].textContent=this.tr('FREE ORBIT','சுழற்சி');});
  this.scene.add(new T.HemisphereLight(0xfff8e7,0x496457,2.2));
  for (const [color,power,pos] of [[0xffecdd,2.85,[2,4,3]],[0xd7e8ff,1.5,[-2,1,2]],[0xb6e3ce,2.06,[0,3,-3]]]) {
   const light=new T.DirectionalLight(color,power); light.position.set(...pos);this.scene.add(light);
  }
  new ResizeObserver(()=>this.resize()).observe(this.stage);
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
  const vertical=size.y/(2*t*.88);
  const horizontal=Math.hypot(size.x,size.z)/(2*t*this.camera.aspect*.92);
  return {target,p:target.clone().add(new T.Vector3(0,0,Math.max(vertical,horizontal)+size.z*.22))};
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
 }
 /** Request a compressed model on demand. The clinic service worker deliberately skips it. */
 async loadModel(layer) {
  const url='./models/'+layer+(this.lite?'-lite':'')+'.glb.gz';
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
  this.el.tour.textContent=this.tourFrame?this.tr('Stop orbit','நிறுத்து'):this.tr('Studio orbit','சுற்றிப் பார்');
  this.el.isolate.textContent=this.isolated?this.tr('Show all','அனைத்தும்') : this.tr('Isolate','தனியாகப் பார்');
  if(this.current)this.detailText();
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
  const note=notes.find(([term])=>row.name.toLowerCase().includes(term));
  const general='Turn the model to see where this structure sits. Use Isolate for a clear view.';
  this.el['part-info'].textContent=this.tr(note?.[1]??general,localized?localized[1]+': '+localized[2]:'இந்தப் பகுதி எங்கு இருக்கிறது என்று சுழற்றிப் பாருங்கள்.');
  const ref=references.find(([rx])=>rx.test(row.name));
  this.el['part-more'].hidden=!ref;
  if(ref){
   this.el['part-role'].textContent=this.tr(ref[1],ref[2]);
   this.el['part-ref'].href='https://openstax.org/books/anatomy-and-physiology-2e/pages/'+ref[3];
  }
 }
 /** Focus a known atlas region without triggering treatment suggestions. */
 async regionView(key){
  if(!this.home)return;
  const preset=regions[key];
  this.stopTour();this.clearSelection();this.setRegion(key);
  try{
   await this.show('bones',true);
   const ref=this.rows.find(x=>x.layer==='bones'&&x.name===preset.name);
   if(!ref)throw new Error('Missing region anchor');
   const anchor=this.layers.bones.meshes[ref.id];
   const center=new T.Box3().setFromObject(anchor).getCenter(new T.Vector3()).add(new T.Vector3(...preset.offset));
   const direction=new T.Vector3(...preset.direction).normalize();
   const distance=preset.radius/Math.tan(T.MathUtils.degToRad(this.camera.fov/2))*Math.max(1,.72/this.camera.aspect);
   this.orbit.target.copy(center);
   this.camera.position.copy(center).addScaledVector(direction,distance);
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
   for(const {meshes} of Object.values(this.layers))for(const mesh of Object.values(meshes)){
    this.isolated.set(mesh,mesh.visible);mesh.visible=mesh===this.current.mesh;
   }
   this.frame(this.current.mesh);
  }else if(!state&&this.isolated){
   for(const [mesh,visible] of this.isolated)mesh.visible=visible;
   this.isolated=null;
  }
  this.el.isolate.setAttribute('aria-pressed',String(!!this.isolated));
  this.el.isolate.textContent=this.isolated?this.tr('Show all','அனைத்தும்'):this.tr('Isolate','தனியாகப் பார்');
  if(this.renderer)this.draw();
 }
 /** Start a brief user-initiated studio turn. Do not animate in reduced-motion mode. */
 playTour(){
  if(!this.home)return;
  this.view('reset');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   this.view('side');return;
  }
  const start=performance.now(),target=this.home.target.clone(),distance=this.home.p.distanceTo(target);
  let last=0;
  this.el.tour.textContent=this.tr('Stop orbit','நிறுத்து');
  this.el.tour.setAttribute('aria-pressed','true');
  this.el['view-state'].textContent=this.tr('STUDIO ORBIT','ஸ்டூடியோ சுழற்சி');
  const rotate=now=>{
   const t=Math.min(1,(now-start)/7200);
   if(now-last>(this.lite?64:24)||t===1){
    const ease=t*t*(3-2*t), a=ease*2*Math.PI, pitch=.10*Math.sin(a/2);
    this.camera.position.copy(target).add(new T.Vector3(Math.sin(a)*distance,pitch*distance,Math.cos(a)*distance));
    this.orbit.target.copy(target);this.orbit.update();this.draw();last=now;
   }
   if(t===1){this.stopTour();this.el['view-state'].textContent=this.tr('FRONT VIEW','முன்புறத் தோற்றம்');}
   else this.tourFrame=requestAnimationFrame(rotate);
  };
  this.tourFrame=requestAnimationFrame(rotate);
 }
 stopTour(){
  if(this.tourFrame)cancelAnimationFrame(this.tourFrame);
  this.tourFrame=0;this.el.tour.setAttribute('aria-pressed','false');
  this.el.tour.textContent=this.tr('Studio orbit','சுற்றிப் பார்');
 }
 /** Dismiss the sheet and remove the highlight without changing the camera position. */
 clearSelection() {
  this.setIsolation(false);
  if(this.current)this.current.mesh.material=this.current.original;
  this.current=null;
  this.el.details.hidden=true;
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
   this.layers[layer]={group:model.scene,meshes};
   this.scene.add(model.scene);
  }
  this.layers[layer].group.visible=visible;
  if(!visible&&this.current?.row.layer===layer)this.clearSelection();
  this.buttons.find(b=>b.dataset.layer===layer).setAttribute('aria-pressed',String(visible));
  this.draw();
 }
 /** User can combine systems; a failed layer load leaves other systems usable and retryable. */
 async toggle(layer) {
  if(this.loading)return;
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
  try {
   if(!this.scene)return;
   await this.show(row.layer,true);
   const mesh=this.layers[row.layer].meshes[row.id];
   this.setIsolation(false);
   if(this.current) this.current.mesh.material=this.current.original;
   this.current={mesh,original:mesh.material,row};
   this.el['part-more'].open=false;
   mesh.material=this.lightSelect;
   this.hit.copy(point||new T.Box3().setFromObject(mesh).getCenter(new T.Vector3()));
   this.tag.textContent=row.name;
   this.detailText();
   this.el.details.hidden=false;
   if(!point)this.frame(mesh);
   this.draw();
  } catch(e){console.error(e);this.status.textContent='This structure could not be loaded. Try again.';this.status.hidden=false;}
 }
 /** Keep the list small on mobile; the input can search all source records. */
 list() {
  const q=this.el.lookup.value.trim().toLowerCase();
  const matches=q?this.rows.filter(r=>{
   const words=r.name.toLowerCase()+' '+(landmarkNames.find(([rx])=>rx.test(r.name))?.[1]||'');
   return q.split(/\s+/).every(t=>words.includes(t));
  }):this.rows.filter(r=>/^(Femur|Deltoid|Sciatic nerve|Patella|Median nerve)\b/i.test(r.name));
  this.el.count.textContent=q?(matches.length+' matches'+(matches.length>32?' · refine to see more':'')):this.rows.length+' named entries · try a landmark below';
  this.el.results.replaceChildren();
  for(const row of matches.slice(0,32)){
   const li=this.doc.createElement('li');const btn=this.doc.createElement('button');
   btn.type='button';btn.textContent=row.name;btn.addEventListener('click',()=>{this.inspect(row);if(matchMedia('(max-width:850px)').matches)this.viewer.scrollIntoView({block:'start'});});
   li.append(btn);this.el.results.append(li);
  }
 }
 /** Fit a bounding sphere for the chosen anatomy without clipping it during rotation. */
 frame(obj) {
  const s=new T.Box3().setFromObject(obj).getBoundingSphere(new T.Sphere());
  const dist=Math.max(.04,s.radius/Math.sin(T.MathUtils.degToRad(this.camera.fov/2))*1.12*Math.max(1,1/this.camera.aspect));
  const direction=this.home?this.camera.position.clone().sub(this.orbit.target).normalize():new T.Vector3(0,0,1);
  this.orbit.target.copy(s.center);
  this.camera.position.copy(s.center).addScaledVector(direction,dist);
  this.orbit.update();
  this.draw();
 }
 /** Fixed presets are accessible alternatives to free orbit and pinch. */
 view(mode) {
  if(!this.home)return;
  this.stopTour();
  if(mode==='reset'){this.setRegion('');this.clearSelection();}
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
