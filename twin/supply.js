import * as THREE from '../vendor/three.module.min.js';

// One short transfer bed per operation. Local +X follows the line, +Z
// faces the assembly aisle. Only the dunnage and parts change between bays.
export function buildSupply(parent,kit,count){
  const {geom,mesh,batchStatic,steel,graphite,shell,cobalt,trim,black,orange,light}=kit;
  const glass=kit.standard(0x315878,.82,.19);
  const cell=new THREE.Group();
  cell.name='Parts supply';
  parent.add(cell);
  const cube=geom('supply-beam',()=>new THREE.BoxGeometry());
  const roll=geom('supply-roller',()=>new THREE.CylinderGeometry(1,1,1,8,1,true));
  const hub=geom('supply-hub',()=>new THREE.CylinderGeometry(1,1,1,12));
  const tire=geom('supply-tire',()=>new THREE.LatheGeometry([
    [.23,-.12],[.32,-.12],[.37,-.08],[.37,.08],[.32,.12],[.23,.12]
  ].map(p=>new THREE.Vector2(...p)),20));
  function beam(g,m,x,y,z,w,h,d){
    const p=mesh(g,cube,m,x,y,z);
    p.scale.set(w,h,d);
    return p;
  }
  function drum(g,m,x,y,z,r,d,shape=hub){
    const p=mesh(g,shape,m,x,y,z);
    p.scale.set(r,d,r);
    p.rotation.x=Math.PI/2;
  }

  // Plinths, conveyor drive and outward-facing sill of the roller track.
  function bed(g){
    for(const x of [-3.44,0,3.44]){
      beam(g,trim,x,.082,0,.41,.158,1.94);
      for(const s of [-1,1])beam(g,steel,x,.411,s*.782,.16,.69,.146);
      beam(g,graphite,x,.718,0,.23,.124,1.906);
    }
    beam(g,trim,0,.821,0,7.73,.144,1.834);
    for(const s of [-1,1]){
      beam(g,cobalt,0,.863,s*.972,7.85,.255,.118);
      beam(g,steel,0,.995,s*.972,7.83,.036,.14);
    }
    for(let i=-12;i<=12;i++)drum(g,steel,i*.308,.886,0,.117,1.84,roll);
    beam(g,graphite,-1.579,.521,0,2.566,.492,1.81);
    for(const x of [-2.21,-.95]){
      beam(g,shell,x,.521,.923,1.223,.425,.041);
      beam(g,trim,x+.428,.521,.958,.051,.168,.032);
    }
    // The taller reserve rack sits behind the transfer bed. Clearances
    // between levels leave a sight line through to the hall wall.
    for(const x of [-3.87,3.87]){
      for(const z of [-3.86,-1.61]){
        beam(g,steel,x,1.796,z,.149,3.59,.151);
        beam(g,trim,x,.085,z,.312,.17,.317);
        beam(g,orange,x,.449,z,.165,.512,.164);
      }
      beam(g,graphite,x,3.569,-2.734,.212,.176,2.56);
    }
    beam(g,cobalt,0,3.615,-1.51,7.98,.288,.231);
    beam(g,steel,0,3.784,-1.51,7.984,.065,.282);
    beam(g,light,0,3.441,-1.462,7.425,.056,.065);
    for(const y of [.363,1.794]){
      beam(g,graphite,0,y,-2.69,7.846,.128,2.346);
      for(const x of [-2.465,0,2.465]){
        beam(g,cobalt,x,y+.398,-2.68,2.22,.655,1.819);
        beam(g,trim,x,y+.754,-2.68,2.31,.076,1.895);
        beam(g,shell,x-.648,y+.514,-1.759,.46,.164,.035);
      }
    }
  }

  function wheel(g,x,y,z){
    mesh(g,tire,black,x,y,z).rotation.x=Math.PI/2;
    drum(g,steel,x,y,z,.255,.25);
    drum(g,graphite,x,y,z+.129,.211,.015);
    for(let i=0;i<3;i++)beam(g,steel,x,y,z+.152,.042,.449,.024).rotation.z=i*Math.PI/3;
    drum(g,shell,x,y,z+.173,.065,.038);
  }

  // Tapered glazing, supported on its lower edge in a tilted stillage.
  function pane(g,w,h,base,rake,frame){
    const corners=[[-w/2,base,0],[w/2,base,0],[.412*w,base+h,-rake],[-.412*w,base+h,-rake]];
    const shape=geom('supply-glass-'+[w,h,base,rake],()=>{
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(corners.flat(),3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
      geometry.setIndex([0,1,2,2,3,0]);
      geometry.computeVertexNormals();
      return geometry;
    });
    mesh(g,shape,glass);
    if(base<.65){
      for(const s of [-1,1]){
        const x=s*w*.337;
        beam(g,trim,x,base/2,0,.122,base,.197);
        beam(g,steel,x,(base+.73*h)/2,-.73*rake-.039,.048,base+.73*h,.06);
      }
    }
    const axis=new THREE.Vector3(1,0,0);
    const vertices=corners.map(p=>new THREE.Vector3(...p));
    vertices.forEach((a,i)=>{
      const b=vertices[(i+1)%4],v=b.clone().sub(a);
      const edge=beam(g,frame,0,0,0,v.length()+.031,.054,.069);
      edge.position.lerpVectors(a,b,.5);
      edge.quaternion.setFromUnitVectors(axis,v.normalize());
    });
  }

  function load(g,i){
    // Local Y zero is the upper surface of the transfer pallet.
    switch(i){
      case 0: // Nested stamped crossmembers
        beam(g,cobalt,0,.128,0,1.811,.178,1.006);
        for(const y of [.258,.513,.768]){
          beam(g,steel,0,y,0,1.64,.167,.856);
          for(const side of [-1,1]){
            beam(g,shell,side*.676,y+.106,0,.195,.163,1.064);
            beam(g,graphite,side*.227,y+.076,0,.127,.095,.69);
          }
        }
        break;
      case 1: // Paired cabin seats
        for(const x of [-.39,.39]){
          beam(g,steel,x,.077,0,.45,.151,.674);
          beam(g,black,x,.234,.091,.581,.185,.624);
          beam(g,graphite,x,.562,-.187,.54,.784,.141).rotation.x=-.167;
          beam(g,steel,x,.96,-.254,.165,.081,.021);
          beam(g,black,x,1.073,-.272,.296,.224,.141);
          for(const s of [-1,1])beam(g,black,x+s*.235,.546,-.119,.095,.677,.165).rotation.x=-.167;
        }
        break;
      case 2: // Pairs of lamp modules on two shelves
        for(const x of [-.838,.838])beam(g,steel,x,.481,0,.048,.96,.683);
        for(const y of [.072,.54]){
          beam(g,graphite,0,y,0,1.71,.057,.704);
          for(const x of [-.39,.39]){
            beam(g,black,x,y+.197,0,.718,.286,.412);
            for(const dx of [-.185,0,.185])drum(g,steel,x+dx,y+.177,.21,.069,.079);
            beam(g,light,x,y+.303,.209,.632,.024,.017);
          }
        }
        break;
      case 3: // Windscreen
        pane(g,1.56,.906,.11,.48,trim);
        break;
      case 4: // Panoramic roof in a shallow cradle
        pane(g,1.464,.756,.163,.901,steel);
        break;
      case 5: // Outer door skin and upper frame
      case 7: // Liftgate
        beam(g,shell,0,.361,0,i===5?1.177:1.595,.638,.178);
        beam(g,steel,0,.683,0,i===5?1.217:1.61,.053,.214);
        beam(g,trim,i===5?-.334:0,.551,.096,i===5?.204:.473,.054,.03);
        pane(g,i===5?1.14:1.58,.52,.698,.202,shell);
        break;
      case 6: // Side window and mirror modules
        pane(g,1.181,.563,.277,.132,trim);
        for(const x of [-.542,.542])beam(g,shell,x,.441,.148,.196,.129,.265);
        break;
      case 8: case 9:
        for(const x of [-.409,.409])wheel(g,x,.45,0);
        break;
      case 10: // Bumper and lower lip
        beam(g,shell,0,.325,0,1.579,.44,.289);
        beam(g,trim,0,.217,.161,1.42,.128,.071);
        for(const s of [-1,1])beam(g,shell,s*.817,.354,-.148,.213,.443,.529).rotation.y=-s*.31;
        break;
    }
  }
  for(let i=0;i<count;i++){
    const bay=new THREE.Group();
    bay.position.set(-6.832,0,5-11*i);
    bay.rotation.y=Math.PI/2;
    cell.add(bay);
    bed(bay);
    for(const x of [-2.5,0,2.5]){
      beam(bay,trim,x,1.063,0,2.215,.119,1.691);
      beam(bay,steel,x,1.145,0,2.167,.053,1.65);
      const rack=new THREE.Group();
      rack.position.set(x,1.172,0);
      rack.rotation.y=-.58;
      bay.add(rack);
      for(const s of [-1,1])beam(rack,cobalt,s*.567,.054,-.098,.108,.108,1.073);
      load(rack,i);
    }
  }
  batchStatic(cell);
}
