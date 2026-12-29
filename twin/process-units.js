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
  return armDrive(first,second,x,y,z,upper,fore);
}

// Swivel the shoulder into the vertical plane through the target, then
// solve the elbow in that plane. A fixed-depth tool has zero swivel.
export function armDrive(first,second,x,y,z,upper,fore){
  const bend=-Math.sign(x);
  first.position.set(x,y,z);
  return (wx,wy,wz=z)=>{
    // Intersection of the two link circles, choosing the high elbow.
    const dx=bend*Math.hypot(wx-x,wz-z),dy=wy-y,d2=dx*dx+dy*dy;
    const yaw=Math.atan2(bend*(z-wz),bend*(wx-x));
    const u=(upper*upper-fore*fore+d2)/(2*d2);
    const v=bend*Math.sqrt(Math.max(0,upper*upper/d2-u*u));
    const ax=u*dx-v*dy,ay=u*dy+v*dx;
    first.rotation.set(0,yaw,Math.atan2(ay,ax),'YXZ');
    second.position.set(x+ax*Math.cos(yaw),y+ay,z-ax*Math.sin(yaw));
    second.rotation.set(0,yaw,Math.atan2(dy-ay,dx-ax),'YXZ');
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

// Demonstration residuals in micrometres, followed by the image contrast
// after each correction. Every cycle is anchored to the simulation clock.
const opticalSteps=[
  [8.14,-4.68,3.92,.31],
  [5.71,-3.76,2.41,.51],
  [3.88,-1.43,1.95,.73],
  [1.92,-.76,.81,.87],
  [.08,-.04,.07,.96]
];

export function alignmentSample(t){
  // Begin on the fine adjustment. Each pass includes four distinct
  // move / settle / expose intervals before the slide changes ends.
  const pass=Math.floor((t+2.8)/5.7),clock=t+2.8-pass*5.7;
  const loading=clock>=3.4,locked=clock>=3.11&&!loading;
  const step=Math.min(4,1+Math.floor(clock/.86)),age=clock-(step-1)*.86;
  const engage=ease(clock,0,.19)*(1-ease(clock,3.21,3.4));
  const settle=step===1?.44:step===4?.302:.349;
  const move=ease(age,step===1?.19:step===4?.142:.085,settle);
  const settled=age>=settle&&!loading;
  const open=settle+.013,close=step===4?.526:.823;
  const edge=(close-open)*.414;
  const scan=ease(age,open,close);
  const capture=ease(age,open,open+edge)*(1-ease(age,close-edge,close));
  const [x,y,z,q]=opticalSteps[step-1], [tx,ty,tz,tq]=opticalSteps[step];
  // Keep the last measurement through handoff, then prepare a fresh
  // sample while the camera is idle. Only update contrast on capture.
  const reset=ease(clock,4.19,4.96);
  const value=(a,b,k,amount=move)=>THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a,b,amount),opticalSteps[0][k],reset);
  return {clock,side:pass%2?-1:1,phase:loading?'Load':locked?'Lock':'Align',
    step,settled,capture,scan,engage,locked,dx:value(x,tx,0),dy:value(y,ty,1),
    dz:value(z,tz,2),score:value(q,tq,3,ease(age,settle+.037,settle+.145))};
}

// Fixed reference cross, measured centre and tracking brackets. The dark
// central blur of the spatial-frequency target contracts as focus improves.
function recognitionView(c,sample){
  const {dx,dy,locked,score,scan,capture}=sample;
  const color=locked?'#63ffad':'#60e8ff';
  c.translate(160,122);
  c.strokeStyle='#284257';c.lineWidth=1.5;
  for(let i=-6;i<=6;i++){
    c.beginPath();c.moveTo(i*24,-122);c.lineTo(i*24,122);
    c.moveTo(-160,i*24);c.lineTo(160,i*24);c.stroke();
  }
  c.save();
  c.translate(dx*7,-dy*7);
  c.fillStyle='#12293d';
  c.beginPath();c.arc(0,0,83,0,2*Math.PI);c.fill();
  c.fillStyle='#ffffff';c.globalAlpha=.29+.68*score;
  for(let i=0;i<18;i++){
    const angle=i*Math.PI/9;
    c.beginPath();c.moveTo(0,0);c.arc(0,0,82,angle,angle+Math.PI/18);c.fill();
  }
  c.globalAlpha=1;
  const blur=13+88*(1-score),shade=c.createRadialGradient(0,0,8,0,0,blur);
  shade.addColorStop(0,'#21334a');shade.addColorStop(1,'#21334a00');
  c.fillStyle=shade;c.fillRect(-blur,-blur,2*blur,2*blur);
  c.strokeStyle=locked?color:'#ffb552';
  c.fillStyle=c.strokeStyle;
  c.beginPath();c.arc(0,0,8,0,2*Math.PI);c.fill();
  c.lineWidth=5;
  const radius=51+19*(1-score);
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(radius-22,radius);c.lineTo(radius,radius);c.lineTo(radius,radius-22);c.stroke();
    c.rotate(quarter);
  }
  c.restore();
  c.strokeStyle=color;c.lineWidth=3;
  for(const r of [19,102]){c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();}
  c.fillStyle=color;
  for(let i=0;i<4;i++){c.fillRect(19,-2,138,4);c.rotate(quarter);}
  if(capture>0){
    c.globalAlpha=.66*capture;
    c.fillRect(192*scan-98,-93,4,186);
  }
}

export function drawAlignment(c,w,h,t,side){
  const sample=alignmentSample(t);
  const {phase,dx,dy,dz,step,score,locked,capture}=sample;
  const color=locked?'#63ffad':'#58e8ff';
  c.save();
  c.scale(w/320,h/244);
  c.fillStyle='#071622';c.fillRect(0,0,320,244);
  if(side<0){
    recognitionView(c,sample);
  }else{
    c.fillStyle=color;c.font='bold 36px monospace';c.fillText(phase.toUpperCase(),16,38);
    c.fillStyle='#a9cbe5';c.font='bold 30px monospace';c.fillText('Δ µm',225,36);
    c.font='bold 40px monospace';
    for(const [i,value] of [dx,dy,dz].entries()){
      c.fillStyle='#8da9c6';c.fillText('XYZ'[i],16,87+44*i);
      c.fillStyle='#edf9ff';c.fillText((value>=0?'+':'')+value.toFixed(2),74,87+44*i);
    }
    // Four exposure marks and a separate measured contrast bar.
    for(let i=1;i<=4;i++){
      c.fillStyle=phase==='Load'?'#294c61':i<step||locked?color:i===step?'#fbb553':'#294c61';
      c.fillRect(252,49+i*31,49,14);
      if(i===step&&capture>0){
        c.globalAlpha=capture;c.fillStyle='white';c.fillRect(252,49+i*31,49,14);c.globalAlpha=1;
      }
    }
    c.fillStyle='#28465c';c.fillRect(16,205,190,16);
    c.fillStyle=color;c.fillRect(16,205,190*score,16);
    c.font='bold 34px monospace';c.fillText(Math.round(score*100)+'%',239,226);
  }
  c.restore();
}

// Orient the same two-link drive in each cardinal plane. The front and
// rear shoulders swivel around their fixed bases as the mount translates.
function alignmentArm(b,direction,x,y,z){
  const frame=b.moving('Alignment robot '+direction),offset=new THREE.Group();
  frame.position.set(x,y,z);
  frame.add(offset);
  const depth=x===0,side=depth?-1:Math.sign(x);
  offset.position.x=-side;
  const local={...b,rigid:(name,...parts)=>{
    const node=b.rigid(name,...parts);
    offset.add(node);
    return node;
  }};
  const reach=toolingArm(local,side,0,0,.656,.594,depth?.119:.152);
  if(!depth)return (wx,wy)=>reach(side+wx-x,wy-y);
  const ahead=new THREE.Vector3(),out=new THREE.Vector3(),cross=new THREE.Vector3();
  const pose=new THREE.Matrix4();
  return (wx,wy,wz)=>{
    ahead.set(wx-x,wy-y,wz-z);
    const distance=ahead.length();
    ahead.normalize();
    out.set(-Math.sign(z),z<0?.549:.081,0);
    cross.crossVectors(ahead,out).normalize();
    out.crossVectors(cross,ahead);
    frame.quaternion.setFromRotationMatrix(pose.makeBasis(ahead,out,cross));
    reach(side+distance,0);
  };
}

function alignmentBridge(b){
  const {box,rounded,cyl,ring,tube,bolt,white,steel,stainless,satin,enamel,trim,black,cobalt,rubber,yellow,green,cyan,light,moving,rigid,liveScreen,animate}=b;
  box(4.531,.16,1.804,trim,0,.08,0);
  const grippers=[],datum=.036,pitch=.218;
  // Blackened barrel, polished spacer, anti-reflective glass and mount.
  const lens=(x,y)=>[
    box(.318,.029,.308,trim,x,y+.014,0),
    cyl(.156,.021,stainless,x,y+.036,0),
    cyl(.143,.076,black,x,y+.083,0),
    cyl(.128,.014,yellow,x,y+.123,0),
    cyl(.106,.014,cobalt,x,y+.135,0)
  ];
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

    // Twin vacuum cups exchange the finished barrel for a fresh one in
    // a single half turn at the end of the slide. Both cups rise first.
    cyl(.272,.106,black,x,.207,datum);
    cyl(.226,.296,enamel,x,.399,datum);
    cyl(.219,.069,trim,x,.557,datum);
    const move=alignmentArm(b,s<0?'West':'East',x,.684,datum);
    const pads=[];
    for(const d of sides){
      pads.push(cyl(.059,.092,stainless,d*pitch,.851,0),
        cyl(.086,.044,rubber,d*pitch,.786,0));
    }
    const gripper=rigid('Locating clamp',
      box(.182,.129,.186,cobalt,0,1.028,0),
      cyl(.083,.097,stainless,0,.945,0),
      box(.546,.079,.157,trim,0,.9,0),
      ...pads,...lens(s*pitch,.622));
    grippers.push({s,gripper,move});
  }
  box(3.792,.317,.399,white,0,2.462,-.445);
  for(const y of [2.364,2.541])box(3.596,.04,.061,satin,0,y,-.229);
  box(3.676,.126,.1,trim,0,2.426,-.215);
  box(3.777,.101,.146,black,0,2.393,-.708);
  // A driveside collar and a leadscrew behind the front rail.
  box(.308,.307,.259,trim,1.815,.279,-.287);
  cyl(.055,3.802,stainless,0,.296,datum).rotation.z=quarter;
  box(3.758,.091,.063,satin,0,.251,.85);
  for(let k=-6;k<=6;k++)bolt(.26*k,.25,.89,.023);
  for(const side of sides){
    const x=side*1.173;
    box(.159,.47,.15,steel,x,2.237,-.397);
    rounded(1.348,.979,.128,trim,x,1.805,-.297);
    const draw=(c,w,h,t)=>drawAlignment(c,w,h,t,side);
    const display=liveScreen(1.258,.886,x,1.805,-.225,draw);
    display.name=side<0?'Vision fiducials':'Alignment residuals';
  }
  // Coaxial ring light and microscope over the central metrology stop.
  const exposure=light.clone();
  const tilt=Math.atan2(datum+.416,2.389-.734),dy=Math.cos(tilt),dz=Math.sin(tilt);
  {
    const x=0;
    const y=t=>2.389-t*dy, z=t=>-.416+t*dz;
    box(.78,.25,.46,trim,x,2.47,-.174);
    rounded(.72,.51,.47,cobalt,x,y(.138),z(.138)).rotation.x=-tilt;
    for(const u of [-.226,-.149,-.072])box(.034,.235,.039,trim,x+u,2.218,-.114).rotation.x=-tilt;
    box(.102,.077,.049,cyan,x+.17,2.248,-.094);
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
    const collar=ring(.31,.057,exposure,x,y(.978),z(.978));
    collar.rotation.x=quarter-tilt;
    moving('Inspection light',collar);
  }
  box(3.422,.108,.996,steel,0,.209,datum);
  for(const z of [-.317,.389])box(3.439,.112,.107,trim,0,.299,z);
  const pads=[];
  for(const s of sides){
    for(const d of sides)pads.push(box(.116,.053,.104,satin,s*.435,.535,d*.31));
    for(let i=-3;i<=3;i++)pads.push(box(.031,.017,.091,yellow,i*.056,.59,s*.232));
  }
  const nest=rigid('Transfer nest',...pads,
    rounded(1.052,.157,.822,black,0,.438,0),
    box(1.012,.088,.044,cobalt,0,.434,.433),
    cyl(.372,.053,trim,0,.54,0),
    box(.518,.037,.518,black,0,.571,0),
    box(.382,.012,.375,stainless,0,.591,0));
  nest.position.z=datum;
  const barrel=rigid('Optical module',...lens(0,0));
  const lock=cyan.clone();
  const target=ring(.258,.016,lock,0,0,0);
  target.rotation.x=quarter;
  const reticle=moving('Alignment reticle',target);

  // The two depth-axis robots hold opposing edges of the lens mount.
  // Their elbows open to opposite sides, keeping the camera axis clear.
  const adjusters=[];
  for(const s of sides){
    const z=s*.845,y=s>0?.372:.957;
    box(.429,.16,.427,trim,0,.08,s*.818);
    cyl(.19,.066,trim,0,.187,z);
    cyl(.167,y-.284,enamel,0,(y+.156)*.5,z);
    cyl(.159,.054,trim,0,y-.083,z);
    const move=alignmentArm(b,s<0?'North':'South',0,y,z);
    const extension=s>0?.076:0;
    const jaw=rigid(s<0?'North alignment fork':'South alignment fork',
      box(.137,.107,.165,cobalt,0,s*.051,0),
      box(.185,.078,.165,trim,0,s*.111,0),
      ...sides.map(d=>box(.041,.035,.278+extension,stainless,.068*d,s*.122,-s*(.177+.5*extension))));
    adjusters.push({s,move,jaw,extension});
  }
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.09,.289,.734,24,1,true),
    new THREE.MeshBasicMaterial({color:0x53dfff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  beam.castShadow=false;
  beam.position.set(0,1.081,datum-.095);
  beam.rotation.x=-tilt;
  const scan=moving('Camera field',beam);
  const stripe=moving('Line scan',box(.023,.008,.369,light,0,0,0));
  stripe.position.set(0,.763,datum);
  animate(t=>{
    const {clock,side,dx,dy,dz,locked,engage,capture,scan:sweep}=alignmentSample(t);
    const end=side*1.13;
    const dock=ease(clock,3.43,4)*(1-ease(clock,5.04,5.66));
    const u=(clock-4.06)*.576/.95;
    nest.position.x=end*(ease(clock,3.4,4.06)-ease(clock,5.01,5.7));
    // Magnify the physical motion. The jaws and lens share one position,
    // while the fixed annulus makes even the final increment visible.
    const x=.014*dx*engage,y=.012*dz*engage,z=.014*dy*engage;
    barrel.position.set(nest.position.x+x,.596+y,datum+z);
    reticle.position.set(nest.position.x,.617,datum);
    barrel.rotation.y=0;
    const pick=ease(u,.012,.114)*(1-ease(u,.135,.221));
    const place=ease(u,.34,.418)*(1-ease(u,.443,.561));
    for(const {s,gripper,move} of grippers){
      const approach=s===side?dock:0;
      const wx=s*(1.405+(1.13+pitch-1.405)*approach);
      const lift=.101+approach*(.068-.195*(pick+place));
      // The two identical barrels trade positions at the end of the turn.
      // Keep one mesh with the stage and one with the returning wrist.
      const turning=s===side && u>.13 && u<.435;
      const angle=turning?Math.PI*ease(u,.205,.362):0;
      gripper.position.set(wx,lift,datum);
      gripper.rotation.y=angle;
      move(wx,1.086+lift,datum);
      if(turning){
        barrel.rotation.y=angle;
        barrel.position.set(wx-s*pitch*Math.cos(angle),.622+lift,datum+s*pitch*Math.sin(angle));
      }
    }
    for(const {s,move,jaw,extension} of adjusters){
      const height=(s<0?.876:.627)-.135*engage+y;
      const depth=datum+s*(.64-(.168-extension)*engage)+z;
      move(x,height,depth);
      jaw.position.set(x,height,depth);
    }
    scan.visible=reticle.visible=engage>0;
    beam.material.opacity=(.118+.219*capture)*engage;
    exposure.color.setHex(0x96cadf).lerp(light.color,capture);
    stripe.position.x=-.184+.368*sweep;
    stripe.position.y=.751+y;
    stripe.visible=capture>.01;
    stripe.scale.z=capture;
    lock.color.copy(locked?green.color:cyan.color).lerp(light.color,.54*capture);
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

// Two fixtures hold the same swept lamp seal at different inclinations.
// Sample by arc length, and trim the indexed tube at the travelling tip.
export function sealPath(transform){
  const profile=[[-.79,-.225],[-.637,-.003],[-.362,.135],[.032,.173],[.448,.115],[.69,.007],[.79,-.112]];
  const path=new THREE.CatmullRomCurve3(profile.map(([x,d])=>transform(x,d)));
  const tip=new THREE.Vector3();
  return {
    path,
    trace(bead,t){
      const {fill,travel,lift,flow,fade}=dispenseCycle(t);
      const geometry=bead.geometry;
      const {tubularSegments:n,radialSegments:m}=geometry.parameters;
      geometry.setDrawRange(0,Math.floor(fill*n)*m*6);
      path.getPointAt(travel,tip);
      return {tip,lift,flow,fade};
    }
  };
}

export function dispenseCycle(t){
  const u=THREE.MathUtils.euclideanModulo(t+1.78,5.8);
  // Short acceleration and braking ramps, steady feed through the bend.
  const v=Math.min(3.6,u),ramp=.4;
  const fill=(v<ramp?v*v/(2*ramp):v>3.6-ramp?3.2-(3.6-v)**2/(2*ramp):v-ramp/2)/3.2;
  const lift=ease(u,3.6,4.04)-ease(u,5.36,5.8);
  const fade=ease(u,4.04,5.36),travel=fill-fade;
  const flow=Math.min(1,v/ramp,(3.6-v)/ramp)*(48+3*Math.sin(fill*2*Math.PI));
  return {fill,travel,lift,flow,fade};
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

  // A depth slide lets the swivelling wrist follow the swept housing.
  const z=.647;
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
    box(.173,.149,.61,trim,0,1.369,.56),
    ...sides.map(s=>cyl(.029,.592,stainless,s*.114,1.369,.561).rotateX(quarter)));
  const nozzle=rigid('Retractable dispenser',
    cyl(.098,.332,steel,0,1.327,z),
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

  // The machined channel sits on a tilted jig so the bead is visible
  // at a grazing angle from the aisle. Both lips follow the needle path.
  const sweep=sealPath((x,d)=>new THREE.Vector3(x,.622-.72*d,z+d));
  box(2.193,.196,1.412,trim,0,.098,.277);
  box(2.071,.161,1.303,steel,0,.276,.317);
  const slope=Math.atan(.72);
  rounded(1.966,.123,.699,satin,0,.477,.522).rotateX(slope);
  rounded(1.814,.08,.666,trim,0,.557,.58).rotateX(slope);
  const groove=new THREE.TubeGeometry(sweep.path,64,.069,8,false);
  b.piece(groove,black,0,-.05,-.036);
  for(const t of [.05,.2,.4,.6,.8,.95]){
    const p=sweep.path.getPointAt(t);
    box(.069,.029,.14,steel,p.x,p.y+.072,p.z-.143).rotateX(slope);
  }
  for(const s of sides){
    b.piece(new THREE.TubeGeometry(sweep.path,64,.021,7,false),stainless,0,-.022-s*.046,-.016+s*.064);
    for(const d of sides){
      const x=s*.984,v=.522+d*.209,y=.568-.72*(v-.522);
      box(.154,y-.334,.157,cobalt,x,(y+.334)*.5,v);
      box(.206,.051,.118,satin,x-s*.037,y,v).rotateX(slope);
      bolt(x,y+.046,v,.045,'y');
    }
    box(.727,.114,.025,black,s*.462,.292,.979);
    for(let i=0;i<6;i++)box(.047,.083,.017,satin,s*(.162+i*.118),.292,.997);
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
  const bead=b.piece(new THREE.TubeGeometry(sweep.path,112,.04,8,false),deposit,0,0,0);
  moving('Metered bead',bead);
  const point=glow(0,0,0,.49,0x69eaff);
  animate(t=>{
    const {tip:{x,y,z:depth},lift,flow,fade}=sweep.trace(bead,t);
    carriage.position.x=x;
    nozzle.position.set(x,y-.584+.154*lift,depth-z);
    drive(x,1.451+nozzle.position.y,depth);
    needles.forEach((p,i)=>p.rotation.z=(i?1:-1)*(-.68+.024*flow+.12*Math.sin(t*1.7+i)));
    flex(x);
    deposit.color.copy(cyan.color).lerp(black.color,fade);
    point.position.set(x,y+.044,depth+.032);
    point.material.opacity=flow/52;
  });
}

// A small local operator station repeats the plant diagram and the
// independent remote terminal shown on the other side of the aisle.
function pumpPanel(b){
  const {box,rounded,bolt,cyl,satin,trim,black,steel,enamel,green,orange,liveScreen}=b;
  const x=1.102,y=1.872;
  box(.29,2.24,.27,steel,x,1.13,-.225);
  box(.749,.128,.676,trim,x,.077,-.198);
  box(.176,.321,.749,black,x,1.8,.111);
  rounded(2.36,1.422,.173,satin,x,y,.487,.065);
  rounded(2.327,1.395,.092,black,x,y,.571,.054);
  for(const s of sides){
    for(const d of sides)bolt(x+1.132*s,y+.656*d,.619,.017);
    box(.05,.237,.045,steel,x+s*1.157,y,.642);
  }
  const plant=liveScreen(2.233,1.256,x,y,.621,(c,w,h,t)=>{
    c.save();c.scale(w/960,h/540);
    b.waterDiagram(c,t,b.waterCycle(t));
    c.restore();
  });
  plant.name='Treatment overview';
  // Sloped keypad and a separate remote readback on the cabinet door.
  rounded(1.129,1.053,.83,enamel,1.672,.573,.167,.063);
  rounded(1.01,.859,.059,satin,1.669,.575,.61,.037);
  rounded(.912,.688,.112,trim,1.666,.674,.682);
  const remote=liveScreen(.795,.596,1.666,.674,.743,(c,w,h,t)=>b.waterRemote(c,b.waterCycle(t)));
  remote.name='Remote pump feedback';
  for(let i=0;i<5;i++)box(.107,.066,.07,i===4?orange:i===3?green:trim,1.355+i*.157,.255,.69);
  for(let j=0;j<2;j++)for(let i=0;i<6;i++)box(.178,.02,.077,trim,1.3+.146*j,.376+.066*i,-.253);
  box(1.156,.059,.304,trim,.471,1.053,.627);
  for(let i=0;i<10;i++)for(let j=0;j<3;j++)box(.091,.028,.061,satin,.008+i*.103,1.091,.529+j*.089);
  cyl(.066,.026,green,2.094,1.111,.415);
}

function treatmentPump(b,x){
  const {box,cyl,bolt,ring,rigid,trim,satin,steel,cobalt,blue,orange,white,black,green}=b;
  box(.639,.101,1.084,trim,x,.105,.384);
  for(const dx of sides)box(.091,.103,.726,steel,x+dx*.158,.204,.344);
  cyl(.224,.837,cobalt,x,.443,.344).rotateX(quarter);
  for(const z of [.041,.574,.755])cyl(.251,.061,satin,x,.443,z).rotateX(quarter);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,px=x+.229*Math.sin(a),y=.443+.229*Math.cos(a);
    box(.028,.069,.402,blue,px,y,.311).rotation.z=-a;
    if(i%2===0)bolt(px,y,.797,.02);
  }
  cyl(.196,.064,black,x,.443,.795).rotateX(quarter);
  const blades=[];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    blades.push(box(.049,.114,.032,white,-.109*Math.sin(a),.109*Math.cos(a),0).rotateZ(a+.384));
  }
  const rotor=rigid('Recirculation pump',...blades);
  rotor.position.set(x,.443,.849);
  ring(.181,.019,steel,x,.443,.858);
  cyl(.068,.066,orange,x,.443,.856).rotateX(quarter);
  box(.259,.106,.303,trim,x,.718,.343);
  const indicator=box(.185,.04,.027,green.clone(),x,.723,.507);
  b.moving('Pump run light',indicator);
  return {rotor,indicator};
}

function treatmentSkid(b){
  const {box,cyl,tube,ring,piece,bolt,vesselSteel:chrome,stainless,satin,steel,enamel,white,
    black,cobalt,blue,trim,cyan,orange,yellow,green,moving,animate}=b;
  const levels=[],needles=[];
  const xs=[-1.863,-1.116,-.369],z=-.396;
  const section=[[0,.449],[.243,.48],[.304,.537],[.321,.617],[.321,1.811],[.31,1.894],
    [.282,1.947],[.212,2.003],[.139,2.034],[0,2.051]];
  const drum=new THREE.LatheGeometry(section.map(row=>new THREE.Vector2(...row)),32);
  box(2.403,.086,1.358,satin,-1.136,.393,-.208);
  for(const x of [-2.231,-1.306,-.152]){
    for(const d of [-.761,.34]){
      box(.078,.38,.084,steel,x,.191,d);
      box(.148,.049,.153,trim,x,.028,d);
    }
    box(.074,1.994,.079,steel,x,1.431,-.772);
  }
  box(2.327,.089,.089,steel,-1.139,2.392,-.769);
  for(const [i,x] of xs.entries()){
    cyl(.341,.083,trim,x,.477,z);
    piece(drum,chrome,x,0,z);
    for(const y of [.606,1.841]){
      cyl(.328,.034,trim,x,y,z);
      cyl(.336,.038,chrome,x,y+.031,z);
    }
    cyl(.201,.077,cobalt,x,2.038,z);
    cyl(.113,.308,chrome,x,2.197,z);
    for(const y of [2.116,2.273])cyl(.147,.047,blue,x,y,z);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      bolt(x+.17*Math.cos(a),2.086,z+.17*Math.sin(a),.022,'y');
    }
    // Level transmitter, calibrated sight tube and analogue pressure gauge.
    box(.244,.834,.086,trim,x,1.128,-.069);
    box(.201,.781,.038,black,x,1.128,-.012);
    const fill=box(.124,1,.022,cyan,x,1,.019);
    levels.push(fill);
    const glass=moving('Vessel sight glass',fill);
    glass.scale.y=.77;
    glass.position.y=.748;
    for(let k=0;k<8;k++)box(k%2?.054:.032,.012,.022,white,x+.074,.775+.098*k,.028);
    for(const y of [.733,1.524])box(.277,.056,.116,steel,x,y,-.004);
    for(const d of sides)cyl(.016,.831,chrome,x+d*.115,1.128,.037);
    cyl(.081,.179,trim,x,1.742,-.013).rotateX(quarter);
    gauge(b,x,1.743,.133,.121);
    const needle=moving('Pressure dial',box(.015,.078,.016,trim,0,.035,0));
    needle.position.set(x,1.743,.178);
    needles.push(needle);
    const valve=x-.185;
    tube([[valve,.862,-.204],[valve,.862,.105],[valve,.794,.194],[valve,.606,.195]],.036,chrome);
    cyl(.059,.122,blue,valve,.67,.195);
    ring(.088,.015,orange,valve,.68,.274);
    cyl(.031,.08,steel,valve,.68,.238).rotateX(quarter);
    for(const angle of [0,quarter])box(.168,.019,.025,orange,valve,.68,.273).rotateZ(angle);
    if(i===1)cyl(.078,.236,blue,x,2.438,z);
  }
  // Main header, bypass and a row of replaceable filter cartridges.
  const header=tube([[-1.863,2.238,z],[-1.863,2.427,z],[-1.759,2.542,z],[-1.562,2.554,z],
    [-.663,2.554,z],[-.462,2.542,z],[-.369,2.427,z],[-.369,2.238,z]],.076,blue);
  for(const x of [-1.579,-1.501,-.721,-.643])cyl(.107,.042,chrome,x,2.554,z).rotateZ(quarter);
  tube([[-2.046,1.966,z],[-2.082,2.203,z],[-2.241,2.211,z],[-2.283,2.052,z],
    [-2.283,.798,z],[-2.26,.656,-.311],[-2.221,.622,.194],[-2.089,.616,.195]],.043,chrome);
  for(const y of [.741,1.269,1.934])cyl(.066,.063,blue,-2.283,y,z);
  cyl(.054,1.906,blue,-1.196,.615,.195).rotateZ(quarter);
  for(let i=0;i<6;i++){
    const x=-1.996+i*.213;
    cyl(.042,.589,chrome,x,.378,.686);
    cyl(.086,.421,enamel,x,.377,.686);
    for(const y of [.159,.588])cyl(.094,.049,cobalt,x,y,.686);
  }
  for(const y of [.095,.659]){
    cyl(.044,1.398,chrome,-1.501,y,.686).rotateZ(quarter);
    for(const x of [-2.128,-.902])cyl(.068,.058,blue,x,y,.686).rotateZ(quarter);
  }
  for(const x of [-2.137,-1.568,-.841]){
    box(.032,.75,.032,yellow,x,.818,.446);
    box(.07,.082,.065,trim,x,.475,.446);
  }
  for(const y of [.913,1.173])box(1.331,.031,.036,yellow,-1.493,y,.446);
  tube([[-2.195,.095,.686],[-2.232,.095,.576],[-2.232,.103,.272],
    [-2.232,.217,.193],[-2.221,.511,.195],[-2.149,.617,.195]],.044,blue);
  tube([[-.821,.659,.686],[-.688,.664,.584],[-.648,.71,.173],[-.643,.794,-.181],
    [-.51,.837,-.243],[.62,.837,-.243],[.729,.759,-.243],[.729,.428,-.243],[.729,.428,.011]],.054,chrome);
  const pumps=[-.041,.729].map(x=>treatmentPump(b,x));
  tube([[-.041,.428,.013],[-.041,.428,-.174],[-.041,.507,-.244],[-.041,.837,-.244]],.054,blue);
  pumpPanel(b);
  const path=header.geometry.parameters.path;
  const marker=cyl(.085,.116,cyan,0,0,0);
  moving('Header flow',marker);
  const tangent=new THREE.Vector3(),vertical=new THREE.Vector3(0,1,0);
  animate(t=>{
    const {levels:values,active,runTimes}=b.waterCycle(t);
    for(const [i,fill] of levels.entries()){
      fill.scale.y=values[i];
      fill.position.y=values[i]*.5;
      needles[i].rotation.z=(values[i]-.489)*4.1-.3;
    }
    const u=(.142+.417*t)%1;
    path.getPointAt(u,marker.position);
    marker.quaternion.setFromUnitVectors(vertical,path.getTangentAt(u,tangent));
    marker.scale.y=.116*ease(u,0,.06)*(1-ease(u,.94,1));
    pumps.forEach(({rotor,indicator},i)=>{
      rotor.rotation.z=-5.1*runTimes[i];
      indicator.material.color.copy(i===active?green.color:black.color);
    });
  });
}
