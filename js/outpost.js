import * as T from 'three';
import { H,reshape } from './world.js';
import { places, jobs, maxHp } from './atlas.js';
const {sin,cos}=Math;

// 共享三批实例。营地工位、守卫、舰体和战损只更新矩阵，不在战斗中反复创建材质。
export function outpost(scene,world,G) {
  const make=(geo,n)=>{
    const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),n);
    m.frustumCulled=false; m.count=0; scene.add(m); return m;
  };
  const cubes=make(new T.BoxGeometry(),540), poles=make(new T.CylinderGeometry(.75,1,1,8),280),
    caps=make(new T.OctahedronGeometry(),200), batches=[cubes,poles,caps];
  const water=new T.Mesh(new T.RingGeometry(.5,34,72),new T.MeshBasicMaterial({color:0x398ab1,transparent:true,opacity:.49,depthWrite:false,side:T.DoubleSide}));
  water.rotation.x=-Math.PI/2;water.visible=false;scene.add(water);
  const o=new T.Object3D(), tint=new T.Color();
  function put(m,x,y,z,w,h,d,c,a=0,r=0){
    if(m.count>=m.instanceMatrix.count)return;
    o.position.set(x,y,z); o.rotation.set(0,a,r); o.scale.set(w,h,d);o.updateMatrix();
    m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,tint.set(c));
  }
  const box=(...a)=>put(cubes,...a), rod=(x,y,z,w,h,c)=>put(poles,x,y,z,w,h,w,c);
  const iron=0x344555, brass=0xc98644, light=0xffd67c, teal=0x75ebdb;
  function ship(x,z,y,c) {
    box(x,y,z,3.6,.6,1.6,iron);box(x,y+.42,z,2.8,.35,1.25,c);
    box(x-.5,y+1,z,1.1,.8,1,0xabb7b7);rod(x+.6,y+1.3,z,.09,2.7,brass);
    box(x+.2,y+2.35,z,.85,.55,.12,c);rod(x,y+1.55,z,.2,.28,light);
  }
  function battery(b,i,v) {
    const {x,z}=places[i], y=H(x,z)+.1;
    if(!b) {
      if(G.mode==='camp'){rod(x,y,z,1,.15,iron);rod(x,y+.09,z,.76,.06,brass);}
      return;
    }
    const id=b.id,a=b.dir||0,c=b.wet?0x497584:b.hp>maxHp(b)*.4?teal:0xff6d50;
    rod(x,y,z,1.45,.42,iron);
    if(!b.hp){for(let j=-1;j<=1;j++)box(x+j*.55,y+.42,z,.5,.62,.7,0x563b31,.5,j*.6);return;}
    const top=y+.38+b.lv*.12;
    rod(x,top,z,1,.46,brass);
    if([3,10,13,14].includes(id)){
      const angle=Math.atan2(x,z);
      for(let j=-3;j<=3;j++)box(x+j*.55*Math.cos(angle),top,z-j*.55*Math.sin(angle),.38,id===14?.35:id===3?1.25:2.2,.5,id===14?0x4b95b8:0x77513d,angle);
      box(x,top+.3,z,4,.18,.6,c,angle);
    } else if([0,1,2,5,9,11].includes(id)){
      rod(x,top+.6,z,.69,1.05,iron);
      box(x,top+1.15,z,1.2,.85,1.25,id===5?0xad4c24:0x506478,a);
      box(x+Math.sin(a),top+1.25,z+Math.cos(a),id===11?.52:.27,.3,2.1,id===2?light:0x918776,a);
      if(id===0)box(x,top+1.42,z,2.6,.13,.2,brass,a);
      rod(x,top+1.64,z,.28,.22,id===9?0x95beff:c);
    } else {
      box(x,top+.38,z,1.45,.8,1.45,id===6?0x577758:iron);
      if(id===6)for(let j=0;j<2;j++)box(x,top+.82,z,j?.32:1,.1,j?1:.32,0xffffff);
      else if(id===7) for(let j=-1;j<=1;j++)rod(x+j*.46,top+1,z,.2,1.3,c);
      else put(caps,x,top+1,z,.62,id===4?.28:1,.62,[0,0,0,0,0xff6846,0,0,0,light][id]||brass);
    }
    for(let j=0;j<b.lv;j++)box(x+(j-1)*.35,top,z+1,.23,.18,.22,c);
  }
  function unit(p,id,hp=1){
    const {x,z}=p,y=Math.max(-.35,H(x,z)),c=jobs[id]?.[3]||teal,lean=hp<.3?.35:0;
    rod(x,y+.8,z,.52,1.5,c);box(x,y+1.7,z,.74,.7,.7,0xad826a,0,lean);
    rod(x,y+2.05,z,.59,.4,iron);box(x,y+1.8,z+.37,.62,.14,.1,light);
    const a=p.dir||0;
    box(x+.55,y+1.4,z,id===5?.18:.32,id===5?2.3:.4,id===5?.25:1.7,id===5?0xddeefa:brass,a,id===5?-.32:0);
    if(id===1||id===6){rod(x-.65,y+1.3,z,.08,2.4,brass);put(caps,x-.65,y+2.5,z,.32,.54,.32,c);}
    if(id===2)box(x,y+2.2,z,1.5,.24,.7,iron);
    if(id===3||id===4)box(x,y+1,z-.5,.86,.96,.54,c);
  }
  function draw(v,r) {
    for(const m of batches)m.count=0;
    const t=G.t;
    if(v.research)for(let j=0;j<4+v.research;j++){
      const a=j*Math.PI*2/(4+v.research)+t*.25;
      put(caps,3*sin(a),7.6+sin(t+j)*.38,3*cos(a),.32,.72,.32,[teal,brass,teal,0xb478ff,0xe58350,0xfff0b2][v.research],a);
    }
    water.visible=r.tide>.05;
    if(water.visible){water.scale.setScalar(1);water.position.y=.42;water.scale.z=1;
      const pos=water.geometry.attributes.position;
      for(let i=0;i<73;i++){const a=2*Math.PI*i/72,rad=20-r.tide*13;pos.setXYZ(i,Math.cos(a)*rad,Math.sin(a)*rad,0);}
      pos.needsUpdate=true;
    }
    if(v.map===1){
      box(20,.6,0,4,1.2,4,iron);rod(20,2,0,1,2.4,brass);rod(20,3.4,0,.55,.7,v.bridge?teal:0xff5544);
      if(v.bridge)for(let i=0;i<15;i++)box(10+i*.48,.59,0,.43,.26,3,0x946644);
    }
    if(v.map===2)for(let i=-1;i<=1;i+=2)for(let j=0;j<7;j++)
      box(i*(10+j*2.7),.58,0,2.54,.2,i===r.ice?5:1.4,i===r.ice?0x8dc6dc:0x355575,.04*j);
    if(v.map===3)for(const i of [-1,1])for(const j of [-1,1]){
      box(11*i,1.1,11*j,4,2.5,3,iron);rod(12*i,2.5,11*j,.64,5,0x837965);
    }
    if(v.map===4)for(const i of [-1,1]) for(let j=0;j<9;j++)box(i*(8+2*j),.65,Math.sin(j),2,.24,1.6,r.lava?0xe34f17:0x673526);
    if(v.map===5)for(let i=0;i<18;i++)rod(Math.sin(i)*19,.5,Math.cos(i)*19,.7,2+Math.cos(i),0x3d6b5c);
    if(v.map===7)for(const i of [-1,1]){box(i*13.8,.78,0,.48,1.2,49,iron);for(let j=-4;j<=4;j++)box(i*12,.5,j*5,1,.25,2,brass);}
    v.slots.forEach((b,i)=>battery(b,i,v));
    for(const p of v.team) if(p.hp>0)unit(p,p.id,p.hp/p.max);
    for(const p of r.souls)unit(p,-1);
    for(let i=0;i<r.drones;i++){const a=t*1.6+6.28*i/r.drones,x=7*Math.sin(a),z=7*Math.cos(a);
      box(x,4,z,1.2,.46,1,iron,a);rod(x,4.3,z,.38,.28,teal);box(x,4.55,z,2.4,.08,.16,brass,t*12);}
    const tone=[brass,0xcc6550,0xab84ff,light,0x88e799,0xc58de5,0x72e3ff,teal][v.tower];
    for(let i=0;i<6;i++){const a=i*Math.PI/3;
      const x=Math.sin(a)*2.15,z=Math.cos(a)*2.15;
      if(v.trim)put(caps,x,3.4,z,.18,.36,.18,0xffe498,t);
      if(v.tower||G.path)put(caps,x,4.2,z,.33,.76,.33,G.path==='storm'?0x87caff:G.path==='guild'?teal:tone);
      if(i<v.tech.length){const k=v.tech[i];rod(x,5.45,z,.48,2,iron);put(caps,x,6.6,z,.49,.74,.49,[brass,light,teal,0xe46353,teal,0xffcc00,0x7b9bff,0x87d953,0xd698ff][k]);}
      if(G.hp/G.maxHp<.55)for(let j=0;j<4;j++)box(x,.9+j*.46,z,.2,.68,.26,0x281f21,a,(j%2-.5)*.8);
    }
    if(G.hp<G.maxHp*.75){
      for(let j=0;j<12*(1-G.hp/G.maxHp);j++){
        const a=j*2.4;rod(2.33*sin(a),1+j*.35,2.33*cos(a),.21,.24,0x1c1716);
      }
    }
    if(r.boat)ship(r.boat.x,r.boat.z,.4,0xffa642);
    if(G.mode==='win')ship(6,-24,.25,teal);
    for(const p of r.markers){
      if(p.ship)ship(p.x,p.z,.45,0x8c62b9);
      const h=Math.max(.6,H(p.x,p.z)+.45);
      rod(p.x,h+1,p.z,.18,2,p.c||light);put(caps,p.x,h+2.35,p.z,.7,1,.7,p.c||light,t);
    }
    for(const m of batches){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  }
  return {draw,reset(map){reshape(world,map);water.visible=false;for(const m of batches)m.count=0;}};
}
