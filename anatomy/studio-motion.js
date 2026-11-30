/**
 * Plays the approved Option 3 rigid-joint choreography on the native bone
 * meshes. It owns only transient mesh matrices; selecting, layering, orbiting,
 * framing, reduced-motion behavior and accessibility remain in AnatomyStudio.
 * The binary streams are sampled from the approved preview rig, not a new atlas.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

const durationSeconds = 22;
// Revalidate the approved Female bake without invalidating the unchanged Male pose URL.
const poseRevision = Object.freeze({male:'option3-1',female:'option3-female-r2'});
const sourceMeshCount = Object.freeze({male:238,female:164});

/** Own one model's pose stream and its original, flat glTF mesh matrices. */
export class StudioMotion {
 static #streams=new Map();
 static get duration(){return durationSeconds;}

 /**
  * Load and validate the requested stream without mutating the scene.
  * A failed request may be retried. The caller keeps the original camera-only
  * tour when the active asset cannot be posed or uses an unrigged tissue layer.
  */
 static async load(layer,model){
  if(!sourceMeshCount[model]||!layer?.group||!layer?.meshes)throw new Error('Motion model is not available.');
  if(!this.#streams.has(model)){
   const pending=this.#loadData(model).catch(error=>{this.#streams.delete(model);throw error;});
   this.#streams.set(model,pending);
  }
  return new StudioMotion(layer,await this.#streams.get(model),model);
 }

 static async #loadData(model){
  const source=new URL(`./studio-motion-${model}.bin?v=${poseRevision[model]}`,import.meta.url);
  const response=await fetch(source);
  if(!response.ok)throw new Error('Motion stream could not be loaded.');
  const buffer=await response.arrayBuffer();
  const view=new DataView(buffer);
  if(view.byteLength<8||view.getUint32(0,false)!==0x53534f33)throw new Error('Motion stream header does not match.');
  const bytes=view.getUint32(4,true);
  if(bytes<2||bytes>view.byteLength-8)throw new Error('Motion stream index does not match.');
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,bytes)));
  const {fps,frames,joints,parts}=header;
  if(fps!==18||frames!==397||!Array.isArray(joints)||!Array.isArray(parts)||
   joints.length!==parts.length||joints.length<15||joints.length>50)throw new Error('Motion rig dimensions do not match.');
  const stride=3+(joints.length-1)*4, start=8+bytes;
  if(start+stride*frames*2!==view.byteLength)throw new Error('Motion stream length does not match.');
  return {fps,frames,joints,parts,stride,start,view};
 }

 constructor(layer,data,model){
  this.duration=durationSeconds;
  this.data=data;
  this.posed=false;
  this.position=new Vector3();
  this.q=new Quaternion();
  this.nextQ=new Quaternion();
  this.unit=new Vector3(1,1,1);
  const seen=new Set();
  this.nodes=data.joints.map((binding,index)=>{
   if(!Array.isArray(binding)||binding.length!==4||!binding.every(Number.isFinite))
    throw new Error('Motion binding is invalid.');
   const [parent,x,y,z]=binding;
   if(!Number.isInteger(parent)||(index===0?parent!==-1:parent<0||parent>=index))
    throw new Error('Motion hierarchy is invalid.');
   if(!Array.isArray(data.parts[index]))throw new Error('Motion mesh index is invalid.');
   const pivot=new Vector3(x,y,z), localRest=pivot.clone();
   if(index) localRest.sub(new Vector3(...data.joints[parent].slice(1)));
   const meshes=data.parts[index].map(id=>{
    const mesh=Object.hasOwn(layer.meshes,id)?layer.meshes[id]:null;
    if(!mesh||mesh.parent!==layer.group||seen.has(mesh))throw new Error('Motion does not match the active bone atlas.');
    seen.add(mesh);
    // Match Object3D's own neutral TRS composition without mutating the mesh.
    const rest=mesh.matrixAutoUpdate?new Matrix4().compose(mesh.position,mesh.quaternion,mesh.scale):mesh.matrix.clone();
    return {mesh, rest, automatic:mesh.matrixAutoUpdate};
   });
   return {parent,localRest,meshes,world:new Matrix4(),
    inverseRest:new Matrix4().makeTranslation(-x,-y,-z)};
  });
  if(seen.size!==sourceMeshCount[model]||seen.size!==Object.keys(layer.meshes).length)
   throw new Error('Motion does not cover all bones in the active atlas.');
  this.local=new Matrix4();
  this.delta=new Matrix4();
 }

 /** Return the approved, eased orbit angle. Negate it for a camera orbit. */
 angleAt(seconds){
  if(!Number.isFinite(seconds))return 0;
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x));};
  return (32*ease((seconds-.40)/8.0)+18*ease((seconds-8.5)/5.6)+310*ease((seconds-16.25)/4.85))*Math.PI/180;
 }

 /**
  * Seek a sampled pose in seconds. Interpolate adjacent quaternions, compose
  * joint world matrices in parent order, then apply each relative pose to the
  * corresponding mesh. Never accumulate transforms from a prior frame.
  */
 setTime(seconds){
  if(!Number.isFinite(seconds)||seconds<=0||seconds>=this.duration){this.reset();return;}
  const {fps,frames,stride,start,view}=this.data;
  const frame=Math.min(frames-1,seconds*fps);
  const lower=Math.floor(frame), upper=Math.min(frames-1,lower+1), fraction=frame-lower;
  const a=start+2*stride*lower,b=start+2*stride*upper;
  const sample=(offset,i)=>view.getInt16(offset+2*i,true);
  const blend=i=>(sample(a,i)*(1-fraction)+sample(b,i)*fraction)*.00001;
  let j=0;
  for(const node of this.nodes){
   this.position.copy(node.localRest);
   if(j===0){
    this.position.set(this.position.x+blend(0),this.position.y+blend(1),this.position.z+blend(2));
    this.q.identity();
   }else{
    const x=3+(j-1)*4;
    this.q.set(sample(a,x),sample(a,x+1),sample(a,x+2),sample(a,x+3)).normalize();
    this.nextQ.set(sample(b,x),sample(b,x+1),sample(b,x+2),sample(b,x+3)).normalize();
    this.q.slerp(this.nextQ,fraction);
   }
   this.local.compose(this.position,this.q,this.unit);
   if(j===0)node.world.copy(this.local);
   else node.world.multiplyMatrices(this.nodes[node.parent].world,this.local);
   this.delta.multiplyMatrices(node.world,node.inverseRest);
   for(const state of node.meshes){
    state.mesh.matrixAutoUpdate=false;
    state.mesh.matrix.multiplyMatrices(this.delta,state.rest);
    state.mesh.matrixWorldNeedsUpdate=true;
   }
   j++;
  }
  this.posed=true;
 }

 /** Restore the native rest matrix and its original auto-update policy. */
 reset(){
  if(!this.posed)return;
  for(const node of this.nodes)for(const state of node.meshes){
   state.mesh.matrix.copy(state.rest);
   state.mesh.matrixAutoUpdate=state.automatic;
   state.mesh.matrixWorldNeedsUpdate=true;
  }
  this.posed=false;
 }
}
