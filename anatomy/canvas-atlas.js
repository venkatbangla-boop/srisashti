/** CPU triangle painter for systems without WebGL 2. Shares model and camera coordinates
 * with the main viewer and leaves input, labels, and selection to AnatomyStudio. */
import { Matrix4, Vector3 } from 'three';

/** Renders reduced geometry only, using per-mesh projected vertices cached between draws. */
export class CanvasAtlas {
 constructor(doc) {
  this.domElement=doc.createElement('canvas');
  this.ctx=this.domElement.getContext('2d',{alpha:true});
  if(!this.ctx) throw new Error('Canvas 2D is unavailable');
  this.cache=new WeakMap();
  this.view=new Matrix4();
  this.matrix=new Matrix4();
  this.vector=new Vector3();
  this.palette=new Map();
 }
 /** Canvas stays at CSS pixel density to cap the CPU work. */
 setSize(w,h) {
  this.domElement.width=w;
  this.domElement.height=h;
  this.ctx.lineWidth=.68;
  this.ctx.lineJoin='round';
 }
 /** Project and shade visible triangles in the current camera view, then paint far to near. */
 render(scene,camera) {
  const xhalf=this.domElement.width/2, yhalf=this.domElement.height/2;
  const ctx=this.ctx;
  ctx.clearRect(0,0,xhalf*2,yhalf*2);
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const cameraPosition=camera.position;
  const faces=[];
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||!obj.geometry.attributes.position)return;
   const p=obj.geometry.attributes.position;
   const indices=obj.geometry.index?.array;
   let screen=this.cache.get(obj);
   if(!screen){screen=new Float32Array(p.count*4);this.cache.set(obj,screen);}
   const m=this.matrix.multiplyMatrices(this.view,obj.matrixWorld).elements;
   for(let i=0,k=0;i<p.count;i++,k+=4){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const w=m[3]*x+m[7]*y+m[11]*z+m[15];
    screen[k]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w)*xhalf;
    screen[k+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*yhalf;
    screen[k+2]=w;
   }
   const mat=Array.isArray(obj.material)?obj.material[0]:obj.material;
   const color=mat.color;
   const n=indices?.length??p.count;
   for(let i=0;i+2<n;i+=3){
    const ai=indices?indices[i]:i, bi=indices?indices[i+1]:i+1, ci=indices?indices[i+2]:i+2;
    const a=4*ai,b=4*bi,c=4*ci;
    if(Math.min(screen[a+2],screen[b+2],screen[c+2])<.003)continue;
    const ax=screen[a],ay=screen[a+1],bx=screen[b],by=screen[b+1],cx=screen[c],cy=screen[c+1];
    if((bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>=-.075)continue;
    if(Math.max(ax,bx,cx)<0||Math.max(ay,by,cy)<0||Math.min(ax,bx,cx)>xhalf*2||Math.min(ay,by,cy)>yhalf*2)continue;
    const ux=p.getX(bi)-p.getX(ai),uy=p.getY(bi)-p.getY(ai),uz=p.getZ(bi)-p.getZ(ai);
    const vx=p.getX(ci)-p.getX(ai),vy=p.getY(ci)-p.getY(ai),vz=p.getZ(ci)-p.getZ(ai);
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const nn=Math.hypot(nx,ny,nz)||1;
    const dx=cameraPosition.x-p.getX(ai),dy=cameraPosition.y-p.getY(ai),dz=cameraPosition.z-p.getZ(ai);
    const facing=Math.max(0,(nx*dx+ny*dy+nz*dz)/(nn*(Math.hypot(dx,dy,dz)||1)));
    const shade=Math.round(13*(.48+.30*facing+.23*Math.max(0,(.52*nx+.72*ny+.46*nz)/nn)));
    const id=mat.id*20+shade;
    if(!this.palette.has(id)){
     const s=shade/13;
     const channel=v=>Math.min(255,Math.round(246*Math.pow(Math.max(0,v*s),.49)));
     this.palette.set(id,'rgb('+[color.r,color.g,color.b].map(channel).join(',')+')');
    }
    faces.push([screen[a+2]+screen[b+2]+screen[c+2],ax,ay,bx,by,cx,cy,id,mat.opacity]);
   }
  });
  faces.sort((a,b)=>b[0]-a[0]);
  let prev=-1;
  for(const [,ax,ay,bx,by,cx,cy,id,opacity] of faces){
   if(prev!==id){ctx.fillStyle=ctx.strokeStyle=this.palette.get(id);prev=id;}
   // Transparent tissues share fill opacity with WebGL. Avoid a second blend
   // along each triangle edge, which would expose the internal tessellation.
   ctx.globalAlpha=opacity;
   ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx,cy);ctx.closePath();ctx.fill();
   if(opacity===1)ctx.stroke();
  }
  ctx.globalAlpha=1;
 }
}
