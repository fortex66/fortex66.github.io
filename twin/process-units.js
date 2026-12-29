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

// Paired swept lamp housings on independent locating jigs. The profile
// wraps around the outer projector and tapers toward the vehicle centre.
function lampTester(b){
  const {box,rounded,cyl,tube,bolt,trim,steel,stainless,satin,aluminum,white,
    yellow,rubber,black,cobalt,light,cyan,moving,rigid,glow,animate}=b;
  const emitters=[];
  // Recess the rear service panel to leave room for the lamp connectors.
  box(4.47,.16,1.41,trim,0,.08,0);
  box(4.34,.092,1.18,satin,0,.198,0);
  box(4.136,2.143,.094,trim,0,1.319,-.704);
  for(const y of [.626,.912,2.041])box(4.136,.065,.155,satin,0,y,-.586);
  box(4.468,.216,.794,white,0,2.371,-.368);
  box(4.341,.092,.048,trim,0,2.356,.042);
  box(3.83,.048,.14,light,0,2.244,-.089);
  for(const s of sides){
    const x=s*2.131;
    box(.186,2.13,.259,aluminum,x,1.242,-.601);
    for(const dx of [-.037,.037])box(.021,2.062,.016,trim,x+dx,1.245,-.468);
    box(.283,.126,.448,cobalt,x,.291,-.506);
    box(.296,.263,.222,cobalt,x,2.337,-.018);
    bolt(x,2.337,.096,.056);
    for(let k=0;k<6;k++)box(.031,.108,.017,trim,s*(.22+.071*k),2.379,.068);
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
    for(const {x,y,z,material} of buildLampModule(b,s)){
      emitters.push({x,material,halo:glow(x,y,z,.923,0xb9e6ff)});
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
  animate(t=>{
    const x=1.709*Math.sin(t*1.07);
    meter.position.x=pilot.position.x=x;
    for(const {x:axis,material,halo} of emitters){
      const power=1-ease(Math.abs(axis-x),.084,1.023);
      material.color.setHex(0xd8efff).multiplyScalar(.107+power*1.29);
      halo.material.opacity=.078+.908*power;
    }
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

function alignmentBridge({box,rounded,cyl,ring,tube,bolt,white,steel,stainless,satin,enamel,trim,black,cobalt,rubber,yellow,green,cyan,light,moving,rigid,glow,liveScreen,animate}){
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
    const joints=[[x,.684],[s*2.137,1.394],[s*1.606,1.173]];
    for(let j=1;j<joints.length;j++){
      const [ax,ay]=joints[j-1],[bx,by]=joints[j];
      const length=Math.hypot(bx-ax,by-ay),angle=Math.atan2(ax-bx,by-ay);
      box(.216,length,.196,enamel,(ax+bx)/2,(ay+by)/2,z).rotation.z=angle;
      box(.124,length*.49,.028,satin,(ax+bx)/2,(ay+by)/2,z+.102).rotation.z=angle;
    }
    for(const [i,[a,y]] of joints.entries()){
      const r=i===2?.119:.157;
      for(const [k,d,t,m] of [[1,.267,0,enamel],[.816,.061,.151,trim],[.43,.044,.192,steel]]){
        cyl(r*k,d,m,a,y,z+t).rotation.x=quarter;
      }
      bolt(a,y,z+.217,.034);
    }
    tube([[x,.522,z-.155],[s*2.248,.922,z-.119],[s*2.219,1.539,z-.126],
      [s*1.913,1.529,z-.103],[s*1.61,1.226,z-.105]],.038,rubber);
    box(.196,.229,.21,cobalt,s*1.605,1.024,z);
    const gripper=rigid('Locating clamp',
      cyl(.051,.211,stainless,s*1.605,.884,z),
      box(.147,.078,.146,trim,s*1.605,.765,z),
      cyl(.057,.084,rubber,s*1.605,.685,z));
    grippers.push({x:s*1.13,gripper});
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
    for(const {x,gripper} of grippers)gripper.position.y=.071-(x===start?.116*power:0);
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
  box(.704,.273,1.158,satin,0,2.129,-.295);
  for(const s of sides){
    box(.097,2.112,.133,steel,s*.229,1.163,-.532);
    box(.257,.267,1.131,satin,s*.363,1.739,-.237);
    const x=s*1.662,m=s===1?orange:blue;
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
    box(.022,.151,.018,black,x-s*.039,1.976,.355).rotation.z=s*.54;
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
    tube([[x,1.875,-.06],[x,2.34,-.15],[s*1.326,2.642,-.194],[s*.743,2.576,.079],
      [s*.461,2.323,.346],[s*.168,2.063,.41]],.072,m);
    cyl(.113,.177,rubber,x,1.936,-.06);
    cyl(.098,.128,stainless,x,2.059,-.089);
    cyl(.106,.169,satin,s*.292,2.169,.383).rotation.z=-s*.781;
    tube([[x-s*.289,1.663,-.224],[s*1.329,2.172,-.286],[s*.88,2.358,-.304],
      [s*.475,2.205,-.382],[s*.197,2.181,-.533]],.033,rubber);
  }
  cyl(.312,.37,trim,0,2,.384);
  for(const y of [1.869,2.169])cyl(.321,.039,satin,0,y,.384);
  cyl(.128,.105,steel,0,2,.674).rotation.x=quarter;
  for(const d of sides)box(1.862,.032,.084,stainless,0,1.767+d*.101,.376);
  box(1.981,.278,.391,steel,0,1.763,.189);
  box(1.862,.078,.054,black,0,1.771,.39);
  for(const s of sides)box(.139,.313,.426,orange,s*.946,1.767,.2);
  const carriage=rigid('Dispense slide',
    box(.347,.028,.05,satin,0,1.797,.599),
    box(.303,.108,.075,satin,0,1.736,.615),
    cyl(.146,.05,stainless,0,1.421,.384),
    cyl(.085,.133,steel,0,1.508,.591).rotateX(quarter),
    rounded(.387,.293,.331,cobalt,0,1.764,.428),
    box(.317,.291,.346,trim,0,1.523,.385),
    cyl(.126,.277,steel,0,1.32,.384));
  const nozzle=rigid('Retractable dispenser',
    cyl(.158,.054,satin,0,1.209,.384),
    cyl(.139,.048,stainless,0,.966,.384),
    cyl(.083,.078,cobalt,0,.805,.384),
    cyl(.172,.192,orange,0,1.082,.384),cyl(.11,.19,trim,0,.91,.384),
    cyl(.048,.265,steel,0,.728,.384));
  box(1.864,.254,1.297,trim,0,.127,.198);
  box(1.636,.211,1.139,steel,0,.359,.233);
  box(1.472,.069,1.064,black,0,.498,.243);

  for(const s of sides){
    box(.157,.214,1.168,satin,s*.838,.347,.223);
    for(const d of sides){
      const x=s*.676,z=.206+d*.444;
      box(.209,.094,.163,cobalt,x,.558,z);
      bolt(x,.623,z,.042,'y');
    }
    box(.527,.102,.039,black,s*.384,.351,.813);
    for(let i=0;i<6;i++)box(.029,.085,.041,satin,s*(.173+i*.083),.351,.841);
  }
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
    piece(drum,enamel,x,0,-.152);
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
  cyl(.173,.238,trim,0,1.743,-.006).rotation.x=quarter;
  gauge(b,0,1.743,.218,.256);
  const needle=moving('Pressure dial',box(.026,.176,.018,trim,0,.076,0));
  needle.position.set(0,1.743,.268);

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
    needle.rotation.z=(values[1]-.489)*2.53-.3;
  });
}
