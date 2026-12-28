import * as THREE from '../vendor/three.module.min.js';

const {smootherstep,lerp}=THREE.MathUtils;
const sides=[-1,1];
function group(parent,name){
  const g=new THREE.Group();
  g.name=name;parent.add(g);
  return g;
}

// A traversing optical gauge. The lower side cameras run on two floor
// guides. The roof gauge rides up the columns to clear the departing body.
function inspection(parent,kit){
  const {box,cylinder,rounded,steel,trim,shell,orange,cobalt,light,batchEnamel}=kit;
  const blue=new THREE.MeshBasicMaterial({color:0x5ddcff,toneMapped:false});
  const bed=group(parent,'Gauge guides');
  const truck=group(parent,'Side scanners');
  const arch=group(parent,'Inspection arch');
  const extension=group(parent,'Gauge slides');
  const leds=group(parent,'Inspection lights');
  const lamps=group(parent,'Camera lights');
  for(const s of sides){
    const x=s*2.92;
    box(bed,.85,.14,6.85,trim,x,.081,0);
    box(bed,.78,.075,6.78,cobalt,x,.186,0);
    for(const sign of sides){
      box(bed,.084,.075,6.57,steel,x+sign*.242,.252,0);
      box(bed,.78,.193,.185,orange,x,.284,sign*3.285);
      for(let k=-2;k<=2;k++)box(bed,.063,.013,.194,trim,x+k*.148,.384,sign*3.285).rotation.y=.42;
    }
    // Motor carriage, vertical slide, service loops and a paired set
    // of cameras looking inwards at the rocker panel and roof rail.
    box(truck,.79,.157,1.34,trim,x,.366,0);
    rounded(truck,.74,.39,1.22,shell,x,.614,0);
    rounded(truck,.49,2.38,.66,trim,x,1.98,0);
    rounded(truck,.32,2.13,.69,shell,s*3.056,1.922,0);
    for(const y of [.967,2.889]){
      for(const u of [-.087,.087])
        cylinder(truck,.022,.018,steel,s*3.056+u,y,.351).rotation.x=Math.PI/2;
    }
    box(truck,.187,1.79,.026,cobalt,s*3.051,1.96,.355);
    box(truck,.124,.094,.026,orange,s*3.051,2.711,.371);
    box(truck,.56,.13,.753,steel,x,3.107,0);
    box(extension,.248,1,.458,steel,x,.5,0);
    box(extension,.09,1,.463,trim,x,.5,0);
    for(const y of [1.095,1.991]){
      rounded(truck,.661,.354,.461,cobalt,s*2.436,y,0);
      box(truck,.12,.326,.461,trim,s*2.141,y,0);
      cylinder(truck,.143,.15,steel,s*2.057,y,0).rotation.z=Math.PI/2;
      cylinder(truck,.124,.127,trim,s*1.953,y,0).rotation.z=Math.PI/2;
      cylinder(lamps,.092,.016,blue,s*1.887,y,0).rotation.z=Math.PI/2;
      box(lamps,.23,.026,.019,blue,s*2.409,y+.05,.234);
    }
    for(const sign of sides){
      box(truck,.26,1.984,.108,trim,s*2.591,1.783,sign*.421);
      box(lamps,.14,1.921,.052,light,s*2.461,1.783,sign*.421);
      box(lamps,.069,1.92,.055,blue,s*2.49,1.783,sign*.459);
    }
    kit.tube(truck,[[x,2.676,-.327],[x,2.976,-.592],[x,.82,-.714],[x,.61,-.548]],.04,trim);

    // Sloped shoulders leave the sightline down the line open.
    rounded(arch,.514,.559,.755,shell,x,3.46,0);
    rounded(arch,.376,.382,.05,trim,x,3.46,.382,.025);
    for(const [r,d,m] of [[.153,.09,steel],[.119,.128,trim],[.077,.132,cobalt]]){
      cylinder(arch,r,d,m,x,3.46,.407).rotation.x=Math.PI/2;
    }
    cylinder(leds,.043,.018,blue,x,3.46,.476).rotation.x=Math.PI/2;
    kit.tube(arch,[[x,3.7,0],[x,3.962,-.086],[s*2.71,4.183,-.107],
      [s*2.36,4.23,-.13],[s*2.13,4.125,-.13]],.041,trim);
    box(arch,.24,1.055,.632,shell,s*2.488,3.673,0).rotation.z=s*.855;
    box(arch,.17,1.003,.59,trim,s*2.382,3.547,0).rotation.z=s*.855;
    box(leds,.081,.926,.602,light,s*2.304,3.462,0).rotation.z=s*.855;
    box(arch,.314,.511,.62,trim,s*1.201,3.853,0);
    cylinder(arch,.157,.142,steel,s*1.201,3.58,0);
    cylinder(arch,.127,.156,trim,s*1.201,3.49,0);
    cylinder(leds,.114,.023,blue,s*1.201,3.408,0);
    for(let k=0;k<4;k++)box(arch,.034,.15,.021,trim,s*(1.65+.08*k),4.035,.346);
  }
  rounded(arch,4.29,.465,.678,shell,0,4.041,0,.065);
  box(arch,3.96,.09,.52,trim,0,4.282,-.026);
  box(arch,4.066,.193,.604,trim,0,3.781,0);
  rounded(arch,2.955,.238,.068,trim,0,4.024,.346,.022);
  box(arch,2.71,.084,.032,cobalt,0,4.024,.384);
  box(leds,2.625,.029,.021,blue,0,4.024,.403);
  for(const s of sides)for(const y of [3.91,4.151])
    cylinder(arch,.024,.031,steel,s*2.018,y,.344).rotation.x=Math.PI/2;
  for(const s of sides)box(leds,4.001,.067,.079,light,0,3.676,s*.281);
  batchEnamel(bed,true);batchEnamel(truck);batchEnamel(arch);batchEnamel(extension);
  for(const lighting of [leds,lamps]){
    kit.batchStatic(lighting);
    for(const led of lighting.children)led.castShadow=false;
  }
  arch.add(leds);truck.add(lamps);
  extension.position.y=3.164;
  return (offset,time)=>{
    const lift=smootherstep(-offset,0,6.3);
    const z=lerp(1.915*Math.sin(.72*time),-.787,lift);
    arch.position.z=extension.position.z=truck.position.z=z;
    arch.position.y=3.54*lift;
    extension.scale.y=.08+arch.position.y;
    return parent.position.z+z;
  };
}

// A vacuum yoke with a panel-specific pad pattern. Windshield cups are
// normal to the sloped glazing. The liftgate has a cantilevered side mast
// and vertical spreader so the operator has access to the rear aperture.
function vacuumFrame(yoke,kit,index){
  const {box,cylinder,trim,shell,cobalt,orange,steel}=kit;
  function cup(x,y,z,angle){
    for(const [r,h,d,m] of [[.092,.036,.018,trim],[.061,.038,.055,cobalt],[.027,.121,.131,steel]]){
      cylinder(yoke,r,h,m,x,y+d*Math.cos(angle),z+d*Math.sin(angle)).rotation.x=angle;
    }
  }
  if(index===7){
    box(yoke,2.29,.119,.13,orange,.412,.314,.254);
    box(yoke,1.757,.034,.015,steel,.179,.308,.321);
    box(yoke,.251,.286,.277,trim,1.49,.364,.254);
    box(yoke,.218,.128,.261,cobalt,1.385,.341,.273);
    for(const s of sides){
      box(yoke,.092,.642,.111,steel,s*.608,.102,.187);
      box(yoke,.155,.147,.137,trim,s*.608,.312,.262);
      for(const y of [-.153,.149])cup(s*.608,y,0,Math.PI/2);
    }
    kit.tube(yoke,[[1.49,.433,.211],[1.263,.529,.211],[.972,.351,.211],[.612,.355,.211]],.022,trim);
  }else{
    const slope=index===3?-.675:0,span=index===3?.239:.451;
    const c=Math.cos(slope),s=Math.sin(slope);
    const halfWidth=index===3?.507:.45;
    box(yoke,1.262,.109,.099,orange,0,.205*c,.205*s).rotation.x=slope;
    cylinder(yoke,.129,.21,trim,0,.31*c,.31*s).rotation.x=slope;
    for(const side of sides){
      box(yoke,.084,.083,span*2+.13,steel,side*halfWidth,.172*c,.172*s).rotation.x=slope;
      for(const z of [-span,span])cup(side*halfWidth,-z*s,z*c,slope);
      kit.tube(yoke,[[side*.102,.37,.31*s],[side*.321,.384,.244*s],
        [side*halfWidth,.274*c,.274*s]],.019,trim);
    }
    box(yoke,.346,.166,.338,shell,0,.397,index===3?-.131:0);
  }
  kit.batchEnamel(yoke);
}

export function buildGantry(parent,kit,index){
  if(index===0)return inspection(parent,kit);
  const {box,cylinder,trim,shell,cobalt,orange,steel,light,batchEnamel}=kit;
  const tail=index===7,roof=index===4;
  const track=group(parent,'Hoist runway');
  const trolley=group(parent,'Hoist carriage');
  const yoke=group(parent,'Vacuum gripper');
  const mastX=tail?1.49:0,mastZ=tail?.254:index===3?-.131:0;
  const mid=tail?3.48:roof?1.34:.52;
  const depth=7.4;
  // Suspend all three runways so the windshield hoist leaves a clear
  // view of the vision cameras and project board on the left.
  for(const x of [-3.76,3.76])box(track,.158,.175,depth+.71,steel,x,8.62,mid);
  for(const z of [mid-depth/2,mid+depth/2])box(track,7.93,.187,.188,steel,0,8.534,z);
  for(const x of tail?[mastX]:[-3.42,3.42]){
    for(const z of [mid-depth/2,mid+depth/2]){
      box(track,.155,.984,.155,steel,x,8.178,z);
      box(track,.35,.152,.454,cobalt,x,7.797,z);
    }
    box(track,.264,.327,depth+.482,cobalt,x,7.693,mid);
    for(const y of [7.535,7.845])box(track,.394,.065,depth+.461,steel,x,y,mid);
    if(!tail)box(trolley,.588,.424,.864,trim,x,7.389,0);
  }
  batchEnamel(track,true);
  if(!tail){
    box(trolley,6.968,.411,.31,roof?shell:orange,0,7.353,0);
    for(const y of [7.172,7.539])box(trolley,6.858,.067,.448,trim,0,y,0);
  }else box(trolley,.598,.179,.892,trim,mastX,7.467,0);
  box(trolley,.738,.491,.814,cobalt,mastX,7.219,0);
  box(trolley,.496,.171,.559,trim,mastX,6.993,0);
  cylinder(trolley,.145,.489,steel,mastX+.493,7.233,0).rotation.x=Math.PI/2;
  batchEnamel(trolley);
  box(trolley,.389,.048,.021,light,mastX,7.226,.411).castShadow=false;
  vacuumFrame(yoke,kit,index);
  // The lower piston pulls out the pneumatic line on the return stroke.
  // Deform only the pitch of the spring; its fittings remain rigid.
  const upper=group(parent,'Mast guide');
  box(upper,.227,1,.225,trim);
  box(upper,.123,.94,.026,shell,0,0,.118);
  box(upper,.047,.94,.024,cobalt,0,0,.133);
  batchEnamel(upper);
  const lower=box(parent,.137,1,.137,steel,mastX);
  lower.castShadow=false;
  const collar=group(parent,'Piston gland');
  box(collar,.27,.169,.255,orange);
  box(collar,.278,.051,.261,trim,0,-.047);
  cylinder(collar,.095,.108,trim,.176,.013,0);
  batchEnamel(collar);
  const hose=kit.mesh(parent,kit.geom('hoist-vacuum-line',()=>{
    const turns=8;
    const points=Array.from({length:turns*12+1},(_,i)=>{
      const a=i*Math.PI/6;
      return new THREE.Vector3(-.075*Math.cos(a),2*i/(12*turns),.075*Math.sin(a));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),turns*16,.019,6);
  }),cobalt,mastX+.186);
  hose.castShadow=false;
  upper.position.x=collar.position.x=mastX;
  return (offset,time,contact)=>{
    // The slide follows the same carrier-relative contact as the panel.
    // Stop travelling at hand-off, then reel in before the camera passes.
    const lift=smootherstep(-offset,0,tail?4.7:6.1);
    const z=Math.min(3.18,Math.max(0,offset))+contact[2];
    const y=lerp(contact[1]+.51*smootherstep(offset,3.08,5.6),6.48,lift);
    yoke.position.set(0,y,z);
    upper.position.z=lower.position.z=collar.position.z=hose.position.z=trolley.position.z=z+mastZ;
    const bottom=y+.415,height=6.954-bottom;
    upper.position.y=6.954-height*.28;
    lower.position.y=bottom+height*.28;
    upper.scale.y=lower.scale.y=height*.56;
    hose.position.y=bottom;hose.scale.y=height*.22;
    collar.position.y=bottom+height*.44;
  };
}
