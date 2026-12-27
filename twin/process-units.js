import * as THREE from '../vendor/three.module.min.js';

const {smootherstep:ease}=THREE.MathUtils;
// A second view of each process, facing the aisle. Dimensions are relative
// to the top face of the common equipment deck.
export function buildProcessUnit(id,b){
  if(id==='g90')lampTester(b);
  if(id==='vision')alignmentBridge(b);
  if(id==='process')meteringRig(b);
  if(id==='water')treatmentSkid(b);
}

const sides=[-1,1],quarter=Math.PI/2;

// Left/right optical fixtures hold a matched pair of headlamp assemblies.
function lampTester({box,rounded,cyl,tube,trim,steel,white,yellow,rubber,black,cobalt,light,amber,cyan,moving,rigid,glow,animate}){
  const emitters=[];
  box(4.47,.16,1.41,trim,0,.08,0);
  box(4.34,.12,.25,steel,0,1.29,-.49);
  box(4.24,.14,.31,white,0,2.36,-.49);
  box(3.83,.048,.14,light,0,2.268,-.424);
  for(const s of sides){
    box(.12,2.16,.21,steel,s*2.06,1.23,-.49);
    box(.14,.49,.23,yellow,s*2.06,.46,-.49);
    for(const u of [.54,1.56]){
      box(.35,.12,.82,steel,s*u,.22,.06);
      box(.15,.77,.25,yellow,s*u,.651,.07);
      box(.31,.17,.39,trim,s*u,.99,.07);
    }
    tube([[s*1.86,1.42,-.12],[s*2.08,.9,.15],[s*1.9,.3,.33],[s*1.26,.18,.08]],.049,rubber);
    const x=s*1.03;
    rounded(1.77,.82,.55,trim,x,1.431,0,.115);
    rounded(1.69,.752,.128,black,x,1.43,.264,.045);
    rounded(.42,.73,.46,trim,s*1.88,1.522,0,.081).rotation.z=-s*.28;
    for(const u of [.251,1.787])cyl(.031,.042,steel,s*u,1.43,.343).rotation.x=quarter;
    for(const y of [1.154,1.712]){
      box(1.524,.056,.066,light,s*.942,y,.356);
      box(.392,.056,.065,light,s*1.88,y+.078,.356).rotation.z=s*.42;
    }
    box(.068,.412,.039,amber,s*1.91,1.529,.347).rotation.z=-s*.28;
    for(const u of [.48,.955,1.43]){
      const lens=(r,d,z,m)=>{
        const part=cyl(r,d,m,s*u,1.43,z);
        part.rotation.x=quarter;
        return part;
      };
      lens(.212,.129,.375,steel);
      lens(.172,.054,.445,cobalt);
      const led=cyan.clone();
      moving('Projector',lens(.135,.025,.481,led));
      lens(.051,.025,.496,light);
      emitters.push({x:s*u,led,halo:glow(s*u,1.43,.53,1.38,0x9deaff)});
    }
  }

  // A single photometer traverses the paired lamps. Each module ramps
  // up as the sensor passes its optical axis.
  box(4.27,.126,.158,steel,0,.163,.776);
  box(4.21,.049,.037,black,0,.166,.861);
  for(const x of [-2.057,2.057])box(.169,.304,.248,yellow,x,.152,.778);
  const foot=box(.422,.259,.247,cobalt,0,.217,.772);
  const probe=cyl(.113,.19,black,0,1.43,.694);
  probe.rotation.x=quarter;
  const meter=rigid('Photometer carriage',foot,probe,
    box(.124,1.013,.139,steel,0,.813,.768),
    rounded(.281,.297,.218,yellow,0,1.427,.777),
    box(.196,.148,.026,trim,0,1.437,.893));
  const pilot=moving('Photometer indicator',box(.124,.054,.015,cyan,0,1.438,.917));
  animate(t=>{
    const x=1.709*Math.sin(t*1.07);
    meter.position.x=pilot.position.x=x;
    for(const {x:axis,led,halo} of emitters){
      const power=1-ease(Math.abs(axis-x),.084,1.023);
      led.color.copy(cyan.color).multiplyScalar(.107+power*1.29);
      halo.material.opacity=.078+.908*power;
    }
  });
}

function alignmentBridge({box,rounded,cyl,ring,tube,white,steel,trim,black,cobalt,rubber,green,cyan,light,moving,rigid,glow,animate}){
  box(4.26,.16,1.72,trim,0,.08,0);
  for(const s of sides){
    const x=s*1.92;
    box(.42,.19,.62,cobalt,x,.246,-.37);
    box(.209,2.18,.32,steel,x,1.399,-.37);
    box(.076,2.1,.04,trim,x,1.405,-.2);
    box(.38,.29,.42,cobalt,x,2.456,-.37);
    box(.214,.448,.68,steel,s*1.876,.379,.511);
    box(.115,.315,.424,cobalt,s*1.876,.389,.717);
  }
  box(4.42,.27,.36,white,0,2.462,-.37);
  box(3.57,.07,.06,trim,0,2.427,-.178);
  // Each camera axis intersects the moving nest. Distance along that axis
  // drives all the barrel segments and the concentric inspection light.
  const tilt=.47,dy=Math.cos(tilt),dz=Math.sin(tilt);
  for(const x of [-1.13,0,1.13]){
    const k=x===0?1:.67;
    const y=t=>2.25-t*dy, z=t=>-.416+t*dz;
    box(.78*k,.25,.46,trim,x,2.47,-.174);
    rounded(.72*k,.51,.47,cobalt,x,y(.138),z(.138)).rotation.x=-tilt;
    for(const u of [-.226,-.149,-.072])box(.034,.235,.039,trim,x+u*k,2.14,-.106).rotation.x=-tilt;
    box(.102,.077,.049,green,x+.17*k,2.206,-.046);
    tube([[x,2.29,-.38],[x-.16,2.724,-.44],[x-.45,2.681,-.52],[x-.5,2.443,-.47]],.035,rubber);
    for(const [d,r,h,m] of [[.48,.299,.21,steel],[.692,.254,.28,black],[.884,.389,.16,trim],[.96,.18,.05,cobalt]]){
      cyl(r*k,h,m,x,y(d),z(d)).rotation.x=-tilt;
    }
    ring(.31*k,.057*k,light,x,y(.978),z(.978)).rotation.x=quarter-tilt;
  }
  box(3.597,.108,1.117,steel,0,.209,.32);
  for(const z of [.009,.687])box(3.62,.112,.107,trim,0,.299,z);
  const nest=rigid('Transfer nest',
    rounded(1.199,.171,1.04,black,0,.439,.329),
    box(1.129,.122,.061,cobalt,0,.44,.868),
    cyl(.437,.072,trim,0,.555,.421));
  const lock=cyan.clone();
  const target=ring(.397,.036,lock,0,.602,.421);
  target.rotation.x=quarter;
  const reticle=moving('Alignment reticle',target,
    box(.62,.013,.04,lock,0,.599,.421),
    box(.04,.013,.62,lock,0,.599,.421));

  // The cone is tied to the fixed optical axis, never to the moving bed.
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.111,.423,.87,24,1,true),
    new THREE.MeshBasicMaterial({color:0x53dfff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  beam.castShadow=false;
  beam.position.set(0,1.001,.226);
  beam.rotation.x=-tilt;
  const optic=glow(0,1.363,.124,1.16,0x55ddff);
  const scan=moving('Camera field',beam,optic);
  const stripe=moving('Line scan',box(.06,.018,.574,light,0,0,0));
  stripe.position.set(0,.641,.419);
  const stops=[-1.13,0,1.13,0];
  animate(t=>{
    const phase=t/1.65+1.235,i=Math.floor(phase)%4,u=phase%1;
    const start=stops[i],end=stops[(i+1)%4];
    const power=ease(u,0,.145)*(1-ease(u,.403,.576));
    nest.position.x=reticle.position.x=start+(end-start)*ease(u,.576,1);
    scan.position.x=start;
    beam.material.opacity=.239*power;
    optic.material.opacity=.842*power;
    stripe.position.x=start-.38+.76*ease(u,.05,.448);
    stripe.visible=power>0;
    stripe.scale.z=power;
    lock.color.copy(cyan.color).lerp(green.color,ease(u,.389,.522)*(1-ease(u,.598,.766)));
  });
}

function meteringRig({box,rounded,cyl,tube,white,steel,black,cobalt,blue,orange,trim,rubber,cyan,moving,rigid,glow,animate}){
  // Two material supplies feed a common mixing head on a cantilever.
  box(.378,2.32,.379,trim,0,1.16,-.68);
  box(.536,.273,1.168,steel,0,2.129,-.281);
  for(const s of sides){
    const x=s*1.662,m=s===1?orange:blue;
    cyl(.562,.139,trim,x,.07,-.061);
    cyl(.483,1.423,white,x,.844,-.061);
    for(const y of [.283,1.38])cyl(.506,.145,m,x,y,-.061);
    cyl(.527,.13,steel,x,1.572,-.061);
    cyl(.199,.286,trim,x,1.746,-.061);
    cyl(.19,.118,black,x,1.781,.126).rotation.x=quarter;
    cyl(.151,.019,white,x,1.781,.193).rotation.x=quarter;
    box(.035,.17,.019,black,x,1.809,.209).rotation.z=s*.54;
    for(const dx of [-.384,.384]){
      cyl(.042,1.346,steel,x+dx,.915,.298);
      cyl(.063,.142,trim,x+dx,1.531,.298);
    }
    tube([[x,1.869,-.06],[x,2.34,-.15],[s*1.326,2.642,-.194],[s*.743,2.552,.079],
      [s*.448,2.323,.353],[s*.179,2.077,.41]],.075,m);
    cyl(.109,.177,rubber,x,1.936,-.06);
  }
  cyl(.312,.37,trim,0,2,.384);
  box(1.981,.278,.391,steel,0,1.763,.189);
  box(1.862,.078,.054,black,0,1.771,.39);
  for(const s of sides)box(.139,.313,.426,orange,s*.946,1.767,.2);
  const carriage=rigid('Dispense slide',
    rounded(.387,.293,.331,cobalt,0,1.764,.428),
    box(.317,.291,.346,trim,0,1.523,.385),
    cyl(.126,.277,steel,0,1.32,.384));
  const nozzle=rigid('Retractable dispenser',
    cyl(.172,.192,orange,0,1.082,.384),cyl(.11,.19,trim,0,.91,.384),
    cyl(.048,.265,steel,0,.728,.384));
  box(1.864,.254,1.297,trim,0,.127,.198);
  box(1.636,.211,1.139,steel,0,.359,.233);
  box(1.472,.069,1.064,black,0,.498,.243);

  // Keep the manifold coupling fixed and bend only the free hose span.
  const hose=tube([[0,2,.658],[0,1.986,.82],[0,1.878,.878],[0,1.625,.824],[0,1.552,.547]],.058,rubber);
  moving('Metering hose',hose);
  const vertices=hose.geometry.attributes.position;
  const rest=vertices.array.slice();
  const weight=Array.from({length:vertices.count},(_,i)=>ease(2-vertices.getY(i),0,.452));
  const deposit=cyan.clone();
  const bead=box(1,.091,.139,deposit,0,.566,.384);
  moving('Metered bead',bead);
  const tip=glow(0,.612,.504,.72,0x69eaff);
  animate(t=>{
    const u=(t+1.08)%4.89;
    const fill=ease(u,0,2.88);
    const x=-.623+1.246*(fill-ease(u,3.387,4.489));
    carriage.position.x=nozzle.position.x=tip.position.x=x;
    nozzle.position.y=.193*(ease(u,2.88,3.365)-ease(u,4.489,4.89));
    for(let i=0;i<vertices.count;i++)vertices.setX(i,rest[i*3]+x*weight[i]);
    vertices.needsUpdate=true;
    bead.scale.x=1.246*fill;
    bead.position.x=-.623+.623*fill;
    deposit.color.copy(cyan.color).lerp(black.color,ease(u,3.279,4.452));
    tip.material.opacity=.957*ease(u,0,.365)*(1-ease(u,2.639,2.945));
  });
}

function treatmentSkid({box,rounded,cyl,tube,ring,steel,white,cobalt,blue,trim,cyan,orange,moving,rigid,animate}){
  const levels=[];
  // Paired filter vessels, common discharge header and a recirculation pump.
  for(const s of sides){
    const x=1.43*s;
    cyl(.758,.152,trim,x,.076,-.152);
    cyl(.677,1.651,white,x,.955,-.152);
    for(const y of [.316,1.62])cyl(.698,.109,steel,x,y,-.152);
    cyl(.701,.167,cobalt,x,1.849,-.152);
    cyl(.545,.127,white,x,1.988,-.152);
    cyl(.186,.187,steel,x,2.134,-.152);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      cyl(.041,.064,steel,x+.624*Math.cos(a),1.946,-.152+.624*Math.sin(a));
    }
    rounded(.555,.992,.119,trim,x,1.034,.5);
    const fill=box(.349,1,.022,cyan,x,1,.572);
    levels.push(fill);
    moving('Vessel sight glass',fill);
    for(let i=0;i<5;i++)box(.063,.023,.029,white,x+.216,.721+.169*i,.57);
    tube([[x,.533,.41],[x,.533,.696],[x-.182*s,.533,.792],[x-.445*s,.533,.805],
      [s*.891,.533,.805],[s*.265,.533,.805]],.094,blue);
    for(const u of [.688,.948])cyl(.147,.081,steel,s*u,.533,.805).rotation.z=quarter;
    cyl(.067,.346,trim,s*.813,.774,.805);
    ring(.149,.029,orange,s*.813,.959,.824);
    box(.288,.046,.046,orange,s*.813,.959,.824);
  }
  const header=tube([[-1.43,2.188,-.152],[-1.43,2.407,-.152],[-1.263,2.556,-.152],[-.87,2.566,-.152],
    [.87,2.566,-.152],[1.263,2.556,-.152],[1.43,2.407,-.152],[1.43,2.188,-.152]],.109,blue);
  box(1.13,.17,1.407,trim,0,.085,.171);
  cyl(.332,1.132,cobalt,0,.528,.253).rotation.x=quarter;
  for(const z of [-.216,.431,.739])cyl(.36,.093,steel,0,.528,z).rotation.x=quarter;
  cyl(.209,.065,blue,0,.528,.827).rotation.x=quarter;
  cyl(.091,1.791,blue,0,1.694,-.152);
  for(const y of [1.05,2.19])cyl(.145,.098,steel,0,y,-.152);
  cyl(.217,.164,trim,0,1.743,.006).rotation.x=quarter;
  cyl(.182,.018,white,0,1.743,.098).rotation.x=quarter;
  const needle=moving('Pressure dial',box(.036,.165,.024,trim,0,.06,0));
  needle.position.set(0,1.743,.116);

  const blades=[];
  for(let k=0;k<4;k++){
    const a=quarter*k;
    const blade=box(.055,.159,.035,white,-.134*Math.sin(a),.134*Math.cos(a),0);
    blade.rotation.z=a+.397;
    blades.push(blade);
  }
  const rotor=rigid('Recirculation pump',...blades);
  rotor.position.set(0,.528,.902);
  cyl(.079,.077,orange,0,.528,.902).rotation.x=quarter;
  const path=header.geometry.parameters.path;
  const tracers=sides.map(()=>cyl(.132,.207,cyan,0,0,0));
  moving('Header flow',...tracers);
  const tangent=new THREE.Vector3(),vertical=new THREE.Vector3(0,1,0);
  animate(t=>{
    const level=.303*Math.sin(1.078*t-.27);
    for(let i=0;i<2;i++){
      const fill=levels[i],marker=tracers[i];
      fill.scale.y=.489+sides[i]*level;
      fill.position.y=.611+fill.scale.y*.5;
      const u=(.167+.328*t+.5*i)%1;
      path.getPointAt(u,marker.position);
      marker.quaternion.setFromUnitVectors(vertical,path.getTangentAt(u,tangent));
      marker.scale.y=.207*ease(u,0,.038)*(1-ease(u,.962,1));
    }
    rotor.rotation.z=-t*2.932;
    needle.rotation.z=level*1.42-.3;
  });
}
