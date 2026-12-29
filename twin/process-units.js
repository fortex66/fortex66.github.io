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

// One lamp die, used on the inspection jig and the mirrored photometry rig.
// Each slim optical bank folds back around the fender independently. Surfaces
// follow the sweep, including the cover, guides and individual reflector cups.
export function buildLampModule({piece,trim,steel,black,cobalt,light,amber},side){
  const zones=[];
  const cover=new THREE.MeshBasicMaterial({color:0x91bde3,transparent:true,opacity:.115,
    side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
  const position=(u,row,v,d)=>{
    const taper=.44+.56*ease(u,0,.075)-.27*ease(u,.776,1);
    const rise=.056*u+.171*u**4;
    return [side*(.117+2.046*u),1.431+rise+.163*row+.123*taper*v,
      .386+.052*Math.sin(Math.PI*u)-.461*u**4+d-.017*v*v];
  };
  // A ribbon profile in the lens cross-section, sampled along the lamp.
  function strip(m,row,profile,a=0,b=1,n=22){
    const p=[],uv=[],indices=[],stride=profile.length;
    for(let i=0;i<=n;i++){
      const u=a+(b-a)*i/n;
      for(let j=0;j<stride;j++){
        const [v,d]=profile[j],k=p.length/3;
        p.push(...position(u,row,v,d));
        uv.push(i/n,j/(stride-1));
        if(i&&j){
          const l=k-stride;
          if(side<0)indices.push(l-1,l,k,k,k-1,l-1);
          else indices.push(l-1,k,l,k,l-1,k-1);
        }
      }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    shape.setIndex(indices);shape.computeVertexNormals();
    return piece(shape,m,0,0,0);
  }
  // Rear moulding and the body-coloured bridge between the two apertures.
  strip(trim,0,[[-2.51,-.547],[-2.5,-.135],[-2.35,-.021],[2.32,-.021],[2.49,-.13],[2.49,-.54],[-2.51,-.547]]);
  strip(steel,0,[[-.56,-.085],[-.43,.024],[-.33,.049],[.383,.049],[.508,.008],[.55,-.086]]);
  for(const row of [-1,1]){
    strip(black,row,[[-1.15,-.185],[-1.12,.042],[-.97,.06],[-.901,.016],[.91,.016],[1,.059],[1.127,.035],[1.163,-.167]]);
    strip(steel,row,[[-.99,.058],[-.883,.069],[-.807,.032]],.011,.972);
    strip(steel,row,[[.79,.022],[.906,.069],[1.016,.056]],.011,.973);
    strip(cover,row,[[-.96,.067],[-.28,.092],[.4,.087],[.954,.064]]).castShadow=false;
    // Continuous light guide and a fine leading edge above the MLA windows.
    strip(light,row,[[.27,.067],[.338,.081],[.661,.079],[.711,.054]],.017,.983);
    strip(cobalt,row,[[-.661,.058],[-.587,.063]],.036,.841);
    for(let k=0;k<8;k++){
      const u=.06+.089*k;
      strip(steel,row,[[-.695,.045],[-.548,.073],[.128,.071],[.201,.038]],u-.039,u+.04,2);
      strip(black,row,[[-.56,.074],[.107,.073]],u-.033,u+.034,2);
      strip(cobalt,row,[[-.514,.076],[-.178,.083],[.047,.079]],u-.027,u+.028,2);
      strip(light,row,[[-.507,.081],[-.344,.088]],u-.025,u+.017,1);
    }
    for(let k=0;k<4;k++){
      const u=.794+.036*k;
      strip(amber,row,[[-.548,.051],[.034,.062]],u,u+.023,1);
    }
  }
  // The radiometer tests three addressable fields on both levels.
  for(let i=0;i<3;i++){
    const u=.106+.258*i;
    const material=light.clone();
    const [x,y,z]=position(u,0,0,.108);
    for(const row of [-1,1])strip(material,row,[[-.177,.093],[-.019,.093]],u-.099*(i?1:.59),u+.106,4);
    zones.push({x,y,z,material});
  }
  return zones;
}

// Parallel to the aisle, the two rotary links keep the tool vertical at
// the commanded wrist point. Bake each link separately so the casting,
// strain relief, servo cover and dress pack travel in just two draws.
function toolingArm(b,x,y,z,upper,fore,r){
  const {box,cyl,tube,bolt,white,steel,black,trim,satin,rubber,cobalt,rigid}=b;
  const bend=-Math.sign(x);
  function link(length,radius,distal){
    const parts=[],h=radius;
    const cover=(x,r)=>{
      const disc=(size,d,mat,offset)=>parts.push(cyl(r*size,r*d,mat,x,0,r*offset).rotateX(quarter));
      disc(1,1.64,white,0);
      disc(.89,.51,trim,.896);
      disc(.664,.112,steel,1.179);
      disc(.443,.094,black,1.247);
      disc(.777,.513,rubber,-.952);
      for(const side of sides)parts.push(bolt(x+side*r*.54,0,r*1.26,r*.089));
    };
    cover(0,h);
    if(distal)cover(length,h*.787);
    const m=length*.5;
    parts.push(
      box(length,1.273*h,1.264*h,white,m,0,0),
      box(.616*length,.582*h,1.404*h,satin,m,0,0),
      box(.49*length,.406*h,1.482*h,white,m,0,0),
      box(length*.259,.11*h,.06*h,cobalt,m,0,h*.756),
      box(.553*length,.482*h,1.05*h,trim,m,-bend*h*.562,0)
    );
    // Harness runs along the outside of each casting, terminating at
    // the rear of the coaxial drives so the loop clears the bearing.
    parts.push(tube([[0,0,-1.13*h],[.038*length,bend*h,-1.105*h],
      [.32*length,1.171*bend*h,-.524*h],[.76*length,.986*bend*h,-.588*h],
      [length,.764*bend*h,-.847*h],[length,0,-h]],.184*h,rubber));
    for(const s of sides)parts.push(box(.208*h,.623*h,.724*h,trim,m+s*length*.168,bend*h*.783,-.556*h));
    return rigid(distal?'Tool forearm':'Tool shoulder',...parts);
  }
  const first=link(upper,r,false),second=link(fore,.91*r,true);
  first.position.set(x,y,z);
  return (wx,wy)=>{
    // Intersection of the two link circles, choosing the high elbow.
    const dx=wx-x,dy=wy-y,d2=dx*dx+dy*dy;
    const u=(upper*upper-fore*fore+d2)/(2*d2);
    const v=bend*Math.sqrt(Math.max(0,upper*upper/d2-u*u));
    const ax=u*dx-v*dy,ay=u*dy+v*dx;
    first.rotation.z=Math.atan2(ay,ax);
    second.position.set(x+ax,y+ay,z);
    second.rotation.z=Math.atan2(dy-ay,dx-ax);
  };
}

// Paired swept lamp housings on independent locating jigs. The profile
// wraps around the outer projector and tapers toward the vehicle centre.
function lampTester(b){
  const {box,rounded,cyl,tube,bolt,trim,steel,stainless,satin,aluminum,white,
    yellow,rubber,black,cobalt,light,cyan,moving,rigid,glow,animate}=b;
  const emitters=[],inspectors=[];
  // Recess the rear service panel to leave room for the lamp connectors.
  box(4.47,.16,1.41,trim,0,.08,0);
  box(4.34,.092,1.18,satin,0,.198,0);
  box(4.136,1.842,.094,trim,0,1.164,-.704);
  for(const y of [.626,.912,2.041])box(4.136,.065,.155,satin,0,y,-.586);
  box(4.423,.103,.375,steel,0,2.082,-.626);
  box(3.815,.028,.064,light,0,2.034,-.429);
  for(const s of sides){
    const x=s*2.131;
    box(.186,1.963,.259,aluminum,x,1.17,-.601);
    for(const dx of [-.037,.037])box(.021,1.907,.016,trim,x+dx,1.19,-.468);
    box(.283,.126,.448,cobalt,x,.291,-.506);

    // Side-mounted optical probes follow the upper lamp seam. The light
    // detector on the lower rail is free to traverse both modules.
    const axis=s*1.832;
    box(.573,.245,.762,trim,s*1.968,2.107,-.303);
    box(.561,.134,.179,white,s*1.968,2.18,-.012);
    cyl(.179,.272,cobalt,axis,2.087,.037).rotateX(quarter);
    const move=toolingArm(b,axis,2.087,.208,.588,.594,.136);
    const probe=rigid('Lamp seam probe',
      box(.175,.114,.178,trim,0,-.104,0),
      cyl(.073,.094,stainless,0,-.177,0),
      cyl(.061,.066,black,0,-.231,0),
      cyl(.054,.016,cobalt,0,-.264,0));
    inspectors.push({s,move,probe});

    // Pneumatic toggle clamps, datum pads and supply looms.
    for(const u of [.529,1.54]){
      const a=s*u;
      box(.399,.095,.797,steel,a,.279,.074);
      for(const d of sides)bolt(a+d*.132,.337,.375,.029,'y');
      box(.235,.603,.282,cobalt,a,.633,-.012);
      box(.132,.454,.103,yellow,a,.659,.14);
      cyl(.079,.296,stainless,a,.894,.025);
      box(.343,.139,.391,trim,a,.988,.067);
      box(.164,.202,.146,satin,a,.867,.249);
      cyl(.069,.032,black,a,.893,.331).rotation.x=quarter;
      bolt(a,.893,.351,.037);
      tube([[a,.808,.219],[a-.098*s,.563,.328],[a-.198*s,.42,.309],[a-.205*s,.249,.175]],.023,rubber);
    }
    for(const z of [-.174,-.306]){
      tube([[s*1.89,1.326,z],[s*2.051,.926,z],[s*1.971,.601,z],
        [s*1.385,.493,z],[s*.953,.248,z]],.044,rubber);
    }
    box(.206,.57,.357,satin,s*1.968,.653,.064);
    box(.141,.223,.201,black,s*1.968,1.007,.108);
    box(.152,.342,.119,yellow,s*1.932,1.088,.26).rotation.z=-s*.33;
    bolt(s*1.947,1.02,.323,.045);

    // The inboard edge sits in a lower nest. The outboard pad follows the
    // rise of the wraparound tail, leaving the measuring rail unobstructed.
    for(const [u,h] of [[.529,.177],[1.54,.238]]){
      box(.31,h,.281,black,s*u,1.032+h/2,.024);
    }
    for(const {x,material} of buildLampModule(b,s)){
      emitters.push({x,material});
    }
  }

  // A single photometer traverses the paired lamps. Each module ramps
  // up as the sensor passes its optical axis.
  box(4.27,.185,.208,satin,0,.164,.793);
  box(4.27,.115,.04,black,0,.164,.908);
  cyl(.026,4.27,stainless,0,.164,.931).rotation.z=quarter;
  for(const x of [-2.057,2.057]){
    box(.243,.328,.307,trim,x,.164,.797);
    box(.133,.301,.039,yellow,x,.17,.96);
    bolt(x,.186,.985,.036);
  }
  const probe=cyl(.116,.137,black,0,1.43,.654);
  probe.rotation.x=quarter;
  const meter=rigid('Photometer carriage',probe,
    box(.426,.287,.331,cobalt,0,.217,.807),
    box(.336,.124,.034,satin,0,.217,.983),
    box(.144,1.012,.148,steel,0,.829,.794),
    box(.069,.882,.025,trim,0,.825,.875),
    box(.198,.207,.213,black,0,.46,.798),
    rounded(.305,.319,.236,yellow,0,1.427,.812),
    box(.218,.197,.033,trim,0,1.437,.936),
    box(.064,.057,.023,steel,0,1.389,.965),
    tube([[.087,1.315,.803],[.129,1.081,.82],[.119,.634,.818],[.087,.401,.793]],.024,rubber));
  const pilot=moving('Photometer indicator',box(.136,.054,.015,cyan,0,1.477,.964));
  const halo=glow(0,1.43,.583,.951,0xb9e6ff);
  animate(t=>{
    const x=1.709*Math.sin(t*1.07);
    meter.position.x=pilot.position.x=x;
    let intensity=0;
    for(const {s,move,probe} of inspectors){
      const f=.5+.5*Math.sin(t*1.07+s*.674);
      const wx=s*(.705+.537*f),wy=2.068+.049*f;
      move(wx,wy);
      probe.position.set(wx,wy,.208);
    }
    for(const {x:axis,material} of emitters){
      const power=1-ease(Math.abs(axis-x),.084,1.023);
      material.color.setHex(0xd8efff).multiplyScalar(.107+power*1.29);
      intensity=Math.max(intensity,power);
    }
    halo.position.x=x;
    halo.material.opacity=.153+.832*intensity;
  });
}

// Illustrative residuals. The transfer slide visits the central optical
// station every other stop, then carries the aligned part out for exchange.
export function alignmentSample(t){
  const u=(t/1.65+.235)%2;
  const locked=u>=.407&&u<.576;
  const residual=1-ease(u,0,.407)+ease(u,.576,1);
  return {phase:locked?'Lock':u<.407?'Align':'Load',locked,
    dx:7.8*residual+.08,dy:-4.4*residual-.04,dz:3.8*residual+.07,score:.96-.63*residual};
}

// The Siemens star moves with the optic, the reference cross remains fixed.
export function drawAlignment(c,w,h,t,side){
  const {phase,dx,dy,dz,score,locked}=alignmentSample(t);
  const color=locked?'#63ffad':'#58e8ff';
  c.save();
  c.scale(w/320,h/244);
  c.fillStyle='#071622';c.fillRect(0,0,320,244);
  if(side<0){
    c.translate(160,122);
    c.strokeStyle='#375268';c.lineWidth=1.5;
    for(let i=-6;i<=6;i++){
      c.beginPath();c.moveTo(i*24,-122);c.lineTo(i*24,122);
      c.moveTo(-160,i*24);c.lineTo(160,i*24);c.stroke();
    }
    c.save();c.translate(dx*6,-dy*6);
    c.fillStyle='#162941';c.beginPath();c.arc(0,0,93,0,2*Math.PI);c.fill();
    c.fillStyle='#ffffff';c.globalAlpha=score;
    for(let i=0;i<18;i++){
      const angle=i*Math.PI/9;
      c.beginPath();c.moveTo(0,0);c.arc(0,0,92,angle,angle+Math.PI/18);c.fill();
    }
    c.globalAlpha=1;c.fillStyle='#ffb552';
    c.beginPath();c.arc(0,0,10,0,2*Math.PI);c.fill();c.restore();
    c.strokeStyle=color;c.lineWidth=4;
    for(const r of [23,102]){c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();}
    for(let i=0;i<4;i++){c.fillStyle=color;c.fillRect(16,-2,142,4);c.rotate(quarter);}
  }else{
    c.fillStyle=color;c.font='bold 38px monospace';c.fillText(phase.toUpperCase(),16,41);
    c.fillStyle='#9fbed6';c.font='bold 32px monospace';c.fillText('Δ µm',219,40);
    c.font='bold 42px monospace';
    for(const [i,value] of [dx,dy,dz].entries()){
      c.fillStyle='#8da9c6';c.fillText('XYZ'[i],18,92+48*i);
      c.fillStyle='#edf9ff';c.fillText((value>=0?'+':'')+value.toFixed(2),99,92+48*i);
    }
    c.fillStyle='#28465c';c.fillRect(16,210,288,15);
    c.fillStyle=color;c.fillRect(16,210,288*score,15);
  }
  c.restore();
}

function alignmentBridge(b){
  const {box,rounded,cyl,ring,tube,bolt,white,steel,stainless,satin,enamel,trim,black,cobalt,rubber,yellow,green,cyan,light,moving,rigid,glow,liveScreen,animate}=b;
  box(4.531,.16,1.804,trim,0,.08,0);
  const grippers=[];
  for(const s of sides){
    const x=s*1.976;
    box(.427,.19,.688,cobalt,x,.249,-.515);
    box(.265,2.18,.31,steel,x,1.39,-.535);
    for(const dx of [-.065,.065])box(.038,2.091,.023,trim,x+dx,1.391,-.373);
    box(.43,.328,.461,cobalt,x,2.456,-.48);
    for(const dx of sides)bolt(x+.139*dx,2.47,-.239,.046);
    box(.144,1.36,.147,satin,s*2.146,.991,-.683);
    tube([[s*2.17,.22,-.653],[s*2.22,1.163,-.684],[s*2.193,2.222,-.69],
      [x,2.511,-.64],[s*.927,2.513,-.666]],.046,rubber);

    // Two short-reach handlers flank the nest. Their vertical pick strokes
    // land on the outer datum pads, clear of the illuminated optical path.
    const z=.386;
    cyl(.313,.106,black,x,.207,z);
    cyl(.26,.296,enamel,x,.399,z);
    cyl(.256,.069,trim,x,.557,z);
    const move=toolingArm(b,x,.684,z,.644,.571,.152);
    const gripper=rigid('Locating clamp',
      box(.194,.159,.206,cobalt,0,.994,z),
      cyl(.057,.207,stainless,0,.878,z),
      box(.147,.078,.146,trim,0,.765,z),
      cyl(.061,.081,rubber,0,.683,z));
    grippers.push({s,x:s*1.13,gripper,move});
  }
  box(3.792,.317,.399,white,0,2.462,-.445);
  for(const y of [2.364,2.541])box(3.596,.04,.061,satin,0,y,-.229);
  box(3.676,.126,.1,trim,0,2.426,-.215);
  box(3.777,.101,.146,black,0,2.393,-.708);
  // A driveside collar and a leadscrew behind the front rail.
  box(.38,.371,.639,trim,2.048,.371,-.021);
  cyl(.055,3.802,stainless,0,.296,.373).rotation.z=quarter;
  box(3.758,.091,.063,satin,0,.251,.85);
  for(let k=-6;k<=6;k++)bolt(.26*k,.25,.89,.023);
  for(const side of sides){
    const x=side*1.144;
    box(.159,.47,.15,steel,x,2.237,-.397);
    rounded(1.324,1.044,.128,trim,x,1.753,-.297);
    liveScreen(1.23,.945,x,1.753,-.225,(c,w,h,t)=>drawAlignment(c,w,h,t,side));
  }
  // Coaxial ring light and microscope over the central metrology stop.
  const tilt=.47,dy=Math.cos(tilt),dz=Math.sin(tilt);
  {
    const x=0;
    const y=t=>2.25-t*dy, z=t=>-.416+t*dz;
    box(.78,.25,.46,trim,x,2.47,-.174);
    rounded(.72,.51,.47,cobalt,x,y(.138),z(.138)).rotation.x=-tilt;
    for(const u of [-.226,-.149,-.072])box(.034,.235,.039,trim,x+u,2.14,-.106).rotation.x=-tilt;
    box(.102,.077,.049,green,x+.17,2.206,-.046);
    box(.63,.098,.054,satin,x,2.362,-.091).rotation.x=-tilt;
    for(const s of sides)bolt(x+s*.222,2.364,-.061,.028);
    for(const t of [.552,.597,.697,.743])cyl(.268,.017,t<.62?trim:satin,x,y(t),z(t)).rotation.x=-tilt;
    cyl(.341,.05,satin,x,y(.8),z(.8)).rotation.x=-tilt;
    cyl(.152,.049,black,x,y(.996),z(.996)).rotation.x=-tilt;
    cyl(.07,.014,cyan,x,y(1.022),z(1.022)).rotation.x=-tilt;
    tube([[x+.112,2.31,-.412],[x+.052,2.753,-.481],[x+.287,2.692,-.691],
      [x+.308,2.429,-.708]],.027,cobalt);
    tube([[x,2.29,-.38],[x-.16,2.724,-.44],[x-.45,2.681,-.52],[x-.5,2.443,-.47]],.035,rubber);
    for(const [d,r,h,m] of [[.48,.299,.21,steel],[.692,.254,.28,black],[.884,.389,.16,trim],[.96,.18,.05,cobalt]]){
      cyl(r,h,m,x,y(d),z(d)).rotation.x=-tilt;
    }
    ring(.31,.057,light,x,y(.978),z(.978)).rotation.x=quarter-tilt;
  }
  box(3.597,.108,1.117,steel,0,.209,.32);
  for(const z of [.009,.687])box(3.62,.112,.107,trim,0,.299,z);
  const pads=[];
  for(const s of sides){
    pads.push(cyl(.086,.077,stainless,s*.475,.559,.386));
    for(const dz of sides)pads.push(box(.165,.072,.117,satin,s*.485,.559,.363+dz*.406));
  }
  for(const s of sides)for(let i=-3;i<=3;i++){
    pads.push(box(.034,.015,.064,yellow,i*.061,.623,.421+s*.208));
  }
  const nest=rigid('Transfer nest',...pads,
    rounded(1.199,.171,1.04,black,0,.439,.329),
    box(1.129,.122,.061,cobalt,0,.44,.868),
    cyl(.437,.072,trim,0,.555,.421),
    box(.553,.049,.521,black,0,.599,.421),
    box(.426,.013,.303,stainless,0,.626,.421),
    box(.394,.014,.265,cobalt,0,.637,.421));
  const lock=cyan.clone();
  const target=ring(.363,.018,lock,0,.654,.421);
  target.rotation.x=quarter;
  const reticle=moving('Alignment reticle',target,
    box(.551,.01,.013,lock,0,.655,.421),
    box(.013,.01,.51,lock,0,.655,.421));

  // The cone is tied to the fixed optical axis, never to the moving bed.
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.111,.423,.87,24,1,true),
    new THREE.MeshBasicMaterial({color:0x53dfff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  beam.castShadow=false;
  beam.position.set(0,1.001,.226);
  beam.rotation.x=-tilt;
  const optic=glow(0,1.363,.124,1.16,0x55ddff);
  const scan=moving('Camera field',beam,optic);
  const stripe=moving('Line scan',box(.06,.018,.574,light,0,0,0));
  stripe.position.set(0,.668,.419);
  const stops=[-1.13,0,1.13,0];
  animate(t=>{
    const phase=t/1.65+1.235,i=Math.floor(phase)%4,u=phase%1;
    const start=stops[i],end=stops[(i+1)%4];
    const power=ease(u,0,.145)*(1-ease(u,.403,.576));
    const {dx,dy,locked}=alignmentSample(t);
    nest.position.x=start+(end-start)*ease(u,.576,1);
    reticle.position.set(nest.position.x+.009*dx,0,.009*dy);
    for(const {s,x,gripper,move} of grippers){
      const dock=x===start?1-ease(u,.596,.977):x===end?ease(u,.582,.971):0;
      const wx=s*(1.32+.285*dock);
      const lift=.071+.086*(1-dock)-(x===start?.116*power:0);
      gripper.position.set(wx,lift,0);
      move(wx,1.08+lift);
    }
    scan.visible=reticle.visible=start===0;
    beam.material.opacity=.239*power;
    optic.material.opacity=.842*power;
    stripe.position.x=start-.38+.76*ease(u,.05,.448);
    stripe.visible=start===0&&power>0;
    stripe.scale.z=power;
    lock.color.copy(cyan.color).lerp(green.color,locked?1:0);
  });
}

// Ticks remain physical geometry so the needles can pass in front.
function gauge({cyl,box,white,black,stainless,orange},x,y,z,r){
  const bezel=(radius,d,m,depth)=>cyl(radius,d,m,x,y,z+depth).rotation.x=quarter;
  bezel(1.13*r,.139,stainless,-.076);
  bezel(r,.039,black,-.012);
  bezel(.885*r,.02,white,.013);
  for(let i=-4;i<=4;i++){
    const a=i*.498;
    box(.087*r,.182*r,.013,i===4?orange:black,x+.689*r*Math.sin(a),y+.689*r*Math.cos(a),z+.029).rotation.z=-a;
  }
  bezel(.131*r,.042,black,.051);
}

function meteringRig(b){
  const {box,rounded,cyl,tube,bolt,steel,satin,stainless,enamel,black,cobalt,blue,orange,trim,rubber,cyan,moving,rigid,glow,animate}=b;
  // Independent pressure pots, colour-coded supply hoses and mixing head.
  box(.649,2.32,.341,trim,0,1.16,-.733);
  box(.704,.273,.486,satin,0,2.129,-.576);
  const needles=[];
  for(const s of sides){
    box(.097,2.112,.133,steel,s*.229,1.163,-.532);
    box(.147,.132,.747,satin,s*.249,1.755,-.369);
    box(.118,.241,.119,trim,s*.249,1.618,-.018);
    const x=s*1.71,m=s===1?orange:blue;
    cyl(.564,.118,trim,x,.064,-.061);
    cyl(.483,1.402,enamel,x,.831,-.061);
    for(const y of [.283,1.37]){
      cyl(.503,.145,m,x,y,-.061);
      for(const d of sides)cyl(.509,.034,satin,x,y+d*.082,-.061);
    }
    cyl(.533,.131,stainless,x,1.561,-.061);
    cyl(.462,.085,satin,x,1.653,-.061);
    cyl(.241,.327,trim,x,1.852,-.061);
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      bolt(x+.477*Math.cos(angle),1.643,-.061+.477*Math.sin(angle),.052,'y');
    }
    cyl(.1,.23,trim,x,1.904,.195).rotation.x=quarter;
    gauge(b,x,1.91,.307,.182);
    const pointer=rigid('Regulator needle',box(.023,.158,.018,black,0,.073,0));
    pointer.position.set(x,1.91,.355);
    needles.push(pointer);
    box(.256,.82,.067,satin,x,.814,.421);
    box(.157,.708,.046,black,x,.823,.471);
    box(.081,s>0?.489:.36,.025,m,x,s>0?.721:.661,.504);
    for(let i=0;i<5;i++)box(.058,.019,.017,enamel,x+.065,.56+.129*i,.504);
    for(const y of [.444,1.194])box(.224,.073,.104,trim,x,y,.48);
    for(const dx of [-.358,.358]){
      cyl(.031,1.419,stainless,x+dx,.906,.344);
      for(const y of [.218,1.518])cyl(.064,.153,trim,x+dx,y,.344);
      bolt(x+dx,1.619,.344,.048,'y');
    }
    const regulator=x+s*.544;
    cyl(.086,.251,steel,regulator,1.828,-.064);
    cyl(.109,.112,trim,regulator,1.993,-.064);
    cyl(.051,.354,satin,x+s*.39,1.82,-.064).rotation.z=quarter;
    tube([[regulator,1.786,-.064],[x+s*.613,1.476,.061],[x+s*.569,.85,.135],
      [x+s*.525,.169,.226]],.035,rubber);
    tube([[x,1.875,-.06],[x,2.34,-.15],[s*1.326,2.642,-.194],[s*.743,2.576,-.217],
      [s*.461,2.323,-.184],[s*.168,2.063,-.18]],.072,m);
    cyl(.113,.177,rubber,x,1.936,-.06);
    cyl(.098,.128,stainless,x,2.059,-.089);
    cyl(.106,.169,satin,s*.292,2.169,-.18).rotation.z=-s*.781;
    tube([[x-s*.289,1.663,-.224],[s*1.329,2.172,-.286],[s*.88,2.358,-.304],
      [s*.475,2.205,-.382],[s*.197,2.181,-.533]],.033,rubber);
  }
  cyl(.312,.37,trim,0,2,-.18);
  for(const y of [1.869,2.169])cyl(.321,.039,satin,0,y,-.18);
  cyl(.128,.105,steel,0,2,.118).rotation.x=quarter;

  // The robot drives the mixing head along a linear guide. The workpiece
  // sits forward of the pressure vessels, clear of the arm's return stroke.
  const z=.647,span=.791;
  for(const side of sides){
    const x=side*1.105;
    box(.173,1.362,.241,trim,x,.686,.046);
    box(.103,1.277,.058,satin,x,.682,.17);
    box(.262,.094,.497,steel,x,.047,.047);
    box(.107,.291,.342,orange,x,1.368,.144);
  }
  box(2.163,.324,.222,steel,0,1.369,.053);
  box(2.109,.075,.089,black,0,1.372,.174);
  for(const d of sides)cyl(.036,2.18,stainless,0,1.37+d*.113,.195).rotateZ(quarter);
  const carriage=rigid('Dispense slide',
    box(.429,.334,.22,cobalt,0,1.365,.281),
    box(.288,.239,.369,trim,0,1.369,.46),
    cyl(.154,.116,black,0,1.329,z),
    cyl(.132,.237,steel,0,1.24,z));
  const nozzle=rigid('Retractable dispenser',
    cyl(.098,.233,steel,0,1.312,z),
    cyl(.169,.062,stainless,0,1.181,z),
    cyl(.168,.214,orange,0,1.057,z),
    cyl(.15,.054,stainless,0,.941,z),
    cyl(.115,.088,trim,0,.872,z),
    cyl(.083,.078,cobalt,0,.796,z),
    cyl(.048,.181,steel,0,.708,z));
  const root=1.279;
  box(.424,.084,.587,trim,root,.046,.671);
  cyl(.199,1.046,enamel,root,.604,z);
  for(const y of [.187,1.023]){
    cyl(.223,.105,trim,root,y,z);
    cyl(.227,.034,steel,root,y+.063,z);
  }
  rounded(.402,.272,.236,trim,root,1.173,z-.023);
  const drive=toolingArm(b,root,1.289,z,1.111,1.083,.212);

  // Expose the machined channel and its contrasting fresh seal from the
  // low road camera. The four clamps sit outside the needle's travel.
  box(2.193,.196,1.412,trim,0,.098,.277);
  box(2.071,.193,1.303,steel,0,.292,.317);
  box(1.972,.078,1.015,black,0,.426,.423);
  rounded(1.797,.085,.823,satin,0,.498,.518);
  rounded(1.726,.034,.611,trim,0,.548,.571);
  box(1.663,.018,.199,black,0,.571,z);
  for(const s of sides){
    for(const d of sides){
      const x=s*.984,v=.446+d*.389;
      box(.171,.213,.157,cobalt,x,.489,v);
      box(.244,.051,.118,satin,x-s*.037,.576,v);
      bolt(x,.619,v,.045,'y');
    }
    box(.727,.114,.025,black,s*.462,.292,.979);
    for(let i=0;i<6;i++)box(.047,.083,.017,satin,s*(.162+i*.118),.292,.997);
    for(let i=0;i<5;i++)box(.059,.024,.193,steel,s*(.139+i*.139),.574,.389);
  }
  // Keep the manifold coupling fixed and bend only the free hose span.
  const hose=tube([[0,2,.136],[0,1.966,.294],[0,1.858,.312],[0,1.654,.277],[0,1.492,.282]],.048,rubber);
  moving('Metering hose',hose);
  // Move whole cross sections and rotate their normals. Offsetting each
  // vertex independently would flatten the hose on an extended stroke.
  const {path,tubularSegments:n,radialSegments:m,radius}=hose.geometry.parameters;
  const {position,normal}=hose.geometry.attributes,rest=normal.array.slice();
  const sections=Array.from({length:n+1},(_,i)=>{
    const origin=path.getPointAt(i/n);
    return {origin,axis:path.getTangentAt(i/n),center:origin.clone(),fraction:ease(i/n,0,1)};
  });
  const rotation=new THREE.Quaternion(),direction=new THREE.Vector3(),p=new THREE.Vector3();
  function flex(x){
    for(const row of sections)row.center.x=x*row.fraction;
    for(const [i,{center,axis}] of sections.entries()){
      direction.subVectors(sections[Math.min(i+1,n)].center,sections[Math.max(0,i-1)].center);
      rotation.setFromUnitVectors(axis,direction.normalize());
      for(let j=0;j<=m;j++){
        const k=i*(m+1)+j;
        p.fromArray(rest,3*k).applyQuaternion(rotation);
        normal.setXYZ(k,p.x,p.y,p.z);
        p.multiplyScalar(radius).add(center);
        position.setXYZ(k,p.x,p.y,p.z);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  }
  const deposit=cyan.clone();
  const bead=moving('Metered bead',cyl(.072,1,deposit,0,.599,z).rotateZ(quarter));
  const tip=glow(0,.645,z+.102,.654,0x69eaff);
  animate(t=>{
    const u=(t+1.08)%4.89;
    const fill=ease(u,0,2.88);
    const x=span*(2*(fill-ease(u,3.387,4.489))-1);
    carriage.position.x=nozzle.position.x=tip.position.x=x;
    nozzle.position.y=.193*(ease(u,2.88,3.365)-ease(u,4.489,4.89));
    drive(x,1.473+nozzle.position.y);
    needles.forEach((p,i)=>p.rotation.z=(i?1:-1)*(.184+.506*Math.sin(t*1.7+i)+nozzle.position.y*2));
    flex(x);
    bead.scale.x=2*span*fill;
    bead.position.x=span*(fill-1);
    bead.visible=fill>0;
    deposit.color.copy(cyan.color).lerp(black.color,ease(u,3.279,4.452));
    tip.material.opacity=.957*ease(u,0,.365)*(1-ease(u,2.639,2.945));
  });
}

// This panel sits between the two sight glasses. Its readback follows the
// same PLC acknowledgement as the full SCADA view across the line.
function pumpPanel(b){
  const {box,rounded,bolt,cyl,satin,trim,black,steel,liveScreen}=b;
  box(.265,1.082,.792,steel,0,1.616,.237);
  rounded(2.032,1.204,.177,satin,0,1.727,.737,.06);
  rounded(1.983,1.146,.09,black,0,1.727,.83,.047);
  for(const s of sides){
    for(const d of sides)bolt(.959*s,1.727+.523*d,.879,.021);
    box(.068,.421,.12,trim,s,1.74,.913);
    cyl(.037,.502,satin,s,1.74,.986);
  }
  liveScreen(1.862,1.039,0,1.727,.878,(c,w,h,t)=>{
    const {command,active,levels}=b.waterCycle(t);
    const aqua='#70e6ff',mint='#77ffc3',white='#eaf6ff';
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const text=(s,x,y,color=white,size=18)=>{
      c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(s,x,y);
    };
    rect('#071829',0,0,w,h);rect('#14405a',0,0,w,34);
    text('REMOTE',10,24,aqua,22);
    text('PLC / '+command.toUpperCase(),152,24,command==='Write'?'#ffb347':mint);
    rect('#597890',46,79,216,4);
    for(let i=0;i<2;i++){
      const x=11+i*228,level=levels[i];
      rect('#9dbacb',x,43,70,76);rect('#122e4a',x+3,46,64,70);
      rect('#137eb7',x+5,114-66*level,60,66*level);
      rect(aqua,x+5,114-66*level,60,3);
      text(Math.round(100*level)+'%',x+12,91,white,25);
      const running=active===i,px=9+154*i;
      rect(running?'#15615a':'#183449',px,130,148,41);
      text('P0'+(i+1)+(running?'  RUN':'  IDLE'),px+14,158,running?mint:'#a3c1d7',22);
    }
    const x=89+((t*.6)%1)*131;
    rect(aqua,x,77,11,8);
    for(let i=0;i<2;i++){
      c.beginPath();
      for(let n=0;n<=38;n++){
        const y=110*(.489-b.waterCycle(t+(n-38)*.42).levels[i]);
        c.lineTo(97+n*3.3,81+y);
      }
      c.strokeStyle=i?mint:aqua;c.lineWidth=3.5;c.stroke();
    }
  });
}

function treatmentSkid(b){
  const {box,rounded,cyl,tube,ring,piece,bolt,stainless,satin,steel,enamel,white,
    black,cobalt,blue,trim,cyan,orange,moving,rigid,animate}=b;
  const levels=[];
  // Pressure vessels with rolled shoulders, pipe flanges and a service
  // frame supporting both the front draw-off and rear return manifolds.
  const section=[[.651,.296],[.661,.34],[.661,1.621],[.656,1.693],
    [.624,1.774],[.561,1.863],[.433,1.934],[.287,1.976],[.147,1.992]];
  const drum=new THREE.LatheGeometry(section.map(row=>new THREE.Vector2(...row)),28);
  box(4.26,.131,.149,satin,0,2.141,-.828);
  for(const s of sides){
    const x=1.43*s;
    const frame=s*2.072;
    box(.246,.096,.274,steel,frame,.053,-.825);
    box(.125,2.178,.144,satin,frame,1.166,-.825);
    box(.177,.206,.172,cobalt,frame,2.133,-.825);
    cyl(.743,.103,trim,x,.052,-.152);
    cyl(.626,.245,satin,x,.198,-.152);
    piece(drum,b.vesselSteel,x,0,-.152);
    for(const y of [.316,1.619]){
      cyl(.697,.104,stainless,x,y,-.152);
      cyl(.672,.037,trim,x,y-.072,-.152);
    }
    cyl(.503,.083,cobalt,x,1.937,-.152);
    cyl(.391,.096,satin,x,2.012,-.152);
    cyl(.156,.198,steel,x,2.15,-.152);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      bolt(x+.442*Math.cos(a),1.993,-.152+.442*Math.sin(a),.04,'y');
    }
    cyl(.214,.062,cobalt,x,2.187,-.152);
    cyl(.219,.054,stainless,x,2.246,-.152);
    // Separate bypass lines carry the two fluids behind the main header.
    const outer=x+s*.74;
    tube([[x+s*.274,2.023,-.287],[x+s*.321,2.228,-.369],[outer-s*.102,2.245,-.406],
      [outer,2.103,-.389],[outer,1.508,-.389],[outer,.341,-.389],
      [outer-s*.135,.238,-.389],[x+s*.433,.241,-.389]],.062,cobalt);
    for(const y of [.481,1.594,1.817])cyl(.098,.068,steel,outer,y,-.389);
    cyl(.118,.248,satin,outer,1.706,-.389);
    cyl(.076,.203,trim,outer,1.706,-.261).rotation.x=quarter;
    box(.155,.121,.126,orange,outer,1.706,-.148);
    // Recessed sight glass with a fixed scale and independent level.
    rounded(.406,.961,.144,satin,x,1.034,.51);
    box(.292,.867,.044,trim,x,1.029,.597);
    const fill=box(.186,1,.021,cyan,x,1,.627);
    levels.push(fill);
    moving('Vessel sight glass',fill);
    for(let i=0;i<8;i++)box(i%2?.091:.058,.018,.029,white,x+.114,.67+.104*i,.637);
    for(const y of [.614,1.452]){
      box(.464,.077,.112,black,x,y,.597);
      for(const d of sides)bolt(x+d*.178,y,.664,.026);
    }
    for(const dx of sides){
      cyl(.024,.822,stainless,x+dx*.181,1.036,.608);
    }
    tube([[x,.465,.391],[x,.492,.696],[x-.182*s,.533,.795],
      [s*.892,.533,.805],[s*.265,.533,.805]],.087,blue);
    cyl(.152,.05,satin,x,.49,.558).rotation.x=quarter;
    for(const u of [.667,.984,1.052]){
      cyl(.147,.057,steel,s*u,.533,.805).rotation.z=quarter;
    }
    cyl(.151,.24,cobalt,s*.814,.533,.805).rotation.z=quarter;
    cyl(.052,.244,stainless,s*.814,.744,.805);
    cyl(.102,.043,trim,s*.814,.757,.805);
    cyl(.108,.159,trim,s*.814,.916,.829).rotation.x=quarter;
    ring(.177,.027,orange,s*.814,.916,.936);
    for(const a of [0,quarter,Math.PI,quarter*3])
      box(.159,.032,.039,orange,s*.814+.088*Math.cos(a),.916+.088*Math.sin(a),.936).rotation.z=a;
    bolt(s*.814,.916,.959,.049);
    for(const x of [.549,1.297]){
      box(.074,.396,.078,satin,x*s,.207,.806);
      box(.19,.05,.228,satin,x*s,.034,.806);
      box(.151,.056,.153,trim,x*s,.412,.806);
    }
  }
  const header=tube([[-1.43,2.188,-.152],[-1.43,2.407,-.152],[-1.263,2.556,-.152],[-.87,2.566,-.152],
    [.87,2.566,-.152],[1.263,2.556,-.152],[1.43,2.407,-.152],[1.43,2.188,-.152]],.109,blue);
  for(const s of sides){
    for(const x of [.226,.947,1.049])cyl(.155,.066,stainless,x*s,2.566,-.152).rotation.z=quarter;
    box(.094,.449,.087,satin,s*.947,2.346,-.771);
    box(.101,.092,.712,satin,s*.947,2.451,-.457);
    box(.212,.107,.156,trim,s*.287,.187,.256);
  }
  box(1.13,.17,1.407,trim,0,.085,.171);
  cyl(.332,1.132,cobalt,0,.528,.253).rotation.x=quarter;
  for(const z of [-.216,.431,.739])cyl(.36,.093,steel,0,.528,z).rotation.x=quarter;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    box(.037,.076,.501,trim,.349*Math.sin(a),.528+.349*Math.cos(a),.094).rotation.z=-a;
    if(i%2===0)bolt(.307*Math.cos(a),.528+.307*Math.sin(a),.801,.028);
  }
  ring(.247,.032,black,0,.528,.804);
  cyl(.209,.065,blue,0,.528,.827).rotation.x=quarter;
  cyl(.091,1.791,blue,0,1.694,-.152);
  for(const y of [1.05,1.129,2.19,2.265])cyl(.153,.059,stainless,0,y,-.152);
  // Pressure transmitters rise above the sight glasses on the tank shoulders.
  const needles=[];
  for(const x of [-1.43,1.43]){
    cyl(.136,.255,trim,x,1.83,.448).rotation.x=quarter;
    gauge(b,x,1.83,.663,.2);
    const needle=moving('Pressure dial',box(.023,.122,.018,trim,0,.061,0));
    needle.position.set(x,1.83,.713);
    needles.push(needle);
  }
  pumpPanel(b);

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
    const {levels:values}=b.waterCycle(t);
    for(let i=0;i<2;i++){
      const fill=levels[i],marker=tracers[i];
      fill.scale.y=values[i];
      fill.position.y=.611+fill.scale.y*.5;
      const u=(.167+.328*t+.5*i)%1;
      path.getPointAt(u,marker.position);
      marker.quaternion.setFromUnitVectors(vertical,path.getTangentAt(u,tangent));
      marker.scale.y=.207*ease(u,0,.038)*(1-ease(u,.962,1));
    }
    rotor.rotation.z=-t*2.932;
    needles.forEach((needle,i)=>needle.rotation.z=(values[i]-.489)*4.1-.3);
  });
}
