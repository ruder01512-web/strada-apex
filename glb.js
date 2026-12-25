// Replaces the look of Strada's first two cars with the player's GLB models.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const files=[['m4',/^Material_692$/],['challenger',/carpaint/i]]
export async function skin(car,id,gl){
  if(!files[id]||car.userData.skinned)return
  car.userData.skinned=true
  const [name,paint]=files[id]
  const model=(await new GLTFLoader().loadAsync(`./models/${name}.glb`)).scene
  const fit=new T.Group();fit.add(model)
  let box=new T.Box3().setFromObject(fit),size=box.getSize(new T.Vector3())
  if(size.x>size.z)fit.rotation.y=Math.PI/2
  fit.updateMatrixWorld(true)
  const front=new T.Box3()
  model.traverse(o=>{if(/front|headlight/i.test(o.name))front.expandByObject(o)})
  const mid=new T.Box3().setFromObject(fit).getCenter(new T.Vector3())
  // Strada cars face -Z
  if(!front.isEmpty()&&front.getCenter(new T.Vector3()).z>mid.z)fit.rotation.y+=Math.PI
  fit.updateMatrixWorld(true);box.setFromObject(fit);box.getSize(size)
  fit.scale.setScalar(4.55/size.z);fit.updateMatrixWorld(true);box.setFromObject(fit)
  const c=box.getCenter(new T.Vector3());fit.position.set(-c.x,-box.min.y,-c.z)
  const env=new T.PMREMGenerator(gl).fromScene(new RoomEnvironment()).texture
  model.traverse(o=>{
    if(!o.isMesh)return
    if(paint.test(o.material.name))o.material=new T.MeshPhysicalMaterial({name:o.material.name,color:0x050506,metalness:.3,roughness:.32,clearcoat:1})
    o.material.envMap=env;o.material.envMapIntensity=.45
  })
  car.traverse(o=>o.layers.set(30))
  car.add(fit);car.updateMatrixWorld(true)
  const parts=[],wheels=[],v=new T.Vector3()
  const local=o=>car.worldToLocal(new T.Box3().setFromObject(o).getCenter(v))
  model.traverse(o=>{if(!o.isMesh)return;let n='';for(let q=o;q&&q!==model;q=q.parent)n+=q.name+' '
    if(/wheel|tire|rim/i.test(n)&&!/steering/i.test(n))parts.push(o)})
  for(const f of [true,false])for(const l of [true,false]){
    const mine=parts.filter(o=>{const c=local(o);return Math.abs(c.x)>.4&&(c.z<0)===f&&(c.x>0)===l})
    if(!mine.length)continue
    const all=new T.Box3();mine.forEach(o=>all.expandByObject(o))
    const pivot=new T.Group(),spin=new T.Group();car.worldToLocal(all.getCenter(pivot.position));pivot.add(spin);car.add(pivot);pivot.updateMatrixWorld(true)
    mine.forEach(o=>spin.attach(o));wheels.push({pivot,spin,f})
  }
  const pose=car.pose
  car.pose=function(roll,steer,...rest){
    pose.call(this,roll,steer,...rest)
    for(const w of wheels){w.spin.rotation.x=-roll;w.pivot.rotation.y=w.f?-steer:0}
  }
  fit.traverse(o=>o.layers.set(2));wheels.forEach(w=>w.pivot.traverse(o=>o.layers.set(2)))
  const sun=new T.HemisphereLight(0xdfeaff,0x40382c,1.4),key=new T.DirectionalLight(0xfff0d8,1.8)
  key.position.set(4,8,3);sun.layers.enableAll();key.layers.enableAll()
  car.add(sun,key)
}
