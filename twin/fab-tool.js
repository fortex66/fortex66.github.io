import * as THREE from '../vendor/three.module.min.js';

// Shared corners on the folded enclosure, roof cassettes and recessed bezels.
// The window recess is real geometry: dark reflective backing, no alpha layers.
export function buildFabTool(parent, kit, variant=0) {
  const {mesh, geom, standard, shell, trim, light, wafer, steel} = kit;
  const glass=standard(0x142d49,.83,.12);
  const satin=standard(0x839ab1,.58,.35);
  const cube=geom('fab-block',()=>new THREE.BoxGeometry(1,1,1));
  const drum=geom('fab-lens',()=>new THREE.CylinderGeometry(1,1,1,32));
  const disk=geom('fab-disk',()=>new THREE.CylinderGeometry(1,1,1,18));

  function plate(x,y,z,w,h,d,m){
    mesh(parent,cube,m,x,y,z).scale.set(w,h,d);
  }
  function round(x,y,z,r,h,m,shape=drum){
    mesh(parent,shape,m,x,y,z).scale.set(r,h,r);
  }
  function casing(x,y,z,w,h,d,m,r=.10) {
    const bevel=Math.min(.018,h*.18,r*.3);
    const shape=geom('fab-'+[w,h,d,r].join('-'),()=>{
      const path=new THREE.Shape();
      const a=w*.5-bevel,b=d*.5-bevel;
      path.moveTo(-a+r,-b);
      path.lineTo(a-r,-b); path.lineTo(a,-b+r);
      path.lineTo(a,b-r); path.lineTo(a-r,b);
      path.lineTo(-a+r,b); path.lineTo(-a,b-r);
      path.lineTo(-a,-b+r); path.closePath();
      const g=new THREE.ExtrudeGeometry(path,{
        depth:h-2*bevel,bevelThickness:bevel,bevelSize:bevel,
        bevelSegments:1,steps:1
      });
      g.translate(0,0,bevel-h*.5);
      g.rotateX(-Math.PI/2);
      return g;
    });
    mesh(parent,shape,m,x,y,z);
  }
  function grille(x,y,z,width,depth,n) {
    plate(x,y,z,width,.044,depth,trim);
    for(let i=0;i<n;i++){
      plate(x,y+.028,z+depth*((i+.5)/n-.5),width-.044,.026,depth*.42/n,satin);
    }
  }
  function doors(x,w,count,top) {
    const pitch=w/count;
    for(let i=0;i<count;i++){
      const cx=x+pitch*(i-(count-1)/2);
      plate(cx,(top+.16)/2,1.463,pitch-.028,top-.16,.17,shell);
      plate(cx,top-.12,1.55,Math.min(pitch*.37,.38),.045,.019,trim);
    }
  }

  const stocker=variant===1;
  const roof=stocker?3.42:3.06;
  const sill=stocker?.546:.877;
  // Recessed kick space, cabinet backs, side covers, and front drawer joints.
  casing(0,.079,-.015,4.47,.158,2.854,trim,.16);
  casing(0,(roof+.134)/2,-.694,4.81,roof-.134,1.738,shell,.148);
  casing(0,(sill+.134)/2,.764,4.80,sill-.134,1.534,trim,.115);
  doors(0,4.302,stocker?3:4,sill-.038);
  for(const s of [-1,1]){
    casing(s*2.259,(roof+.14)*.5,.771,.285,roof-.14,1.56,shell,.09);
    // A clean vertical break between service cover and access door.
    plate(s*2.405,(roof+.16)/2,.099,.01,roof-.19,.034,trim);
    for(let i=0;i<5;i++)plate(s*2.407,.402+i*.064,-.79,.012,.029,.87,trim);
    plate(s*2.407,roof-.279,.8,.012,.072,.82,trim);
    plate(s*2.417,roof-.279,.85,.008,.044,.612,light);
  }
  casing(0,roof-.085,0,4.816,.209,3.14,shell,.148);
  casing(0,roof+.032,0,4.683,.044,3.008,trim,.124);
  casing(0,roof+.115,0,4.763,.125,3.096,shell,.139);

  if(!stocker){
    // Lithography column: concentric optics aligned with the vacuum chuck.
    const x=-.427;
    plate(x,1.885,.201,3.402,2.04,.06,glass);
    plate(x,.911,.822,3.402,.081,1.386,glass);
    for(const s of [-1,1]){
      plate(x+s*1.619,1.905,.879,.145,2.066,1.277,trim);
      plate(x+s*1.609,1.907,1.524,.044,1.648,.023,light);
      plate(x+s*1.257,1.852,.257,.058,1.63,.051,light);
    }
    plate(x,2.864,.882,3.312,.022,1.265,light);
    plate(x,2.821,1.468,3.305,.157,.115,glass);
    plate(x,2.828,1.534,1.439,.036,.019,light);
    round(x,1.053,.838,.682,.207,satin);
    round(x,1.173,.838,.74,.069,trim);
    round(x,1.221,.838,.699,.035,light);
    round(x,1.259,.838,.674,.045,glass);
    round(x,1.294,.838,.625,.032,wafer);
    round(x,2.623,.705,.514,.45,satin);
    round(x,2.383,.705,.533,.111,trim);
    round(x,2.293,.705,.447,.08,light);
    round(x,2.168,.705,.351,.182,steel);
    round(x,2.056,.705,.361,.066,glass);
    round(x,2.009,.705,.247,.048,light);

    // Right-hand service door and flush control strip.
    casing(1.69,1.89,.881,.873,2.07,1.334,shell,.062);
    plate(1.692,2.152,1.553,.632,.972,.046,trim);
    plate(1.692,2.195,1.58,.522,.706,.012,glass);
    plate(1.692,2.413,1.589,.436,.041,.009,light);
    for(let j=0;j<4;j++)plate(1.55+j*.094,2.197,1.589,.057,.073+.089*j,.009,satin);
    plate(1.693,1.288,1.555,.376,.061,.02,trim);

    // Top view exposes the lens flange, cooling ribs and removable FFU covers.
    casing(x,3.364,-.026,3.089,.282,2.648,shell,.31);
    round(x,3.508,.223,.937,.074,trim);
    round(x,3.557,.223,.865,.058,satin);
    round(x,3.599,.223,.752,.055,glass);
    round(x,3.634,.223,.649,.029,light);
    round(x,3.661,.223,.589,.046,trim);
    round(x,3.707,.223,.464,.074,steel);
    round(x,3.751,.223,.367,.038,glass);
    grille(x,3.526,-.96,2.065,.403,5);
    casing(1.711,3.315,-.066,.899,.211,2.709,shell);
    grille(1.711,3.439,-.353,.687,1.667,11);
    plate(1.711,3.438,1.003,.616,.042,.076,light);
    return;
  }

  // Three separate cassette lifts with contrasting slots and exposed wafer edges.
  for(const x of [-1.425,0,1.425]){
    plate(x,1.947,.275,1.408,2.81,.204,glass);
    for(const s of [-1,1]){
      plate(x+s*.648,1.942,.943,.121,2.802,1.128,trim);
      plate(x+s*.648,1.933,1.528,.089,2.801,.057,shell);
      plate(x+s*.552,1.918,.597,.046,2.738,.336,satin);
    }
    plate(x,3.105,1.434,1.179,.251,.151,glass);
    plate(x,3.118,1.519,.677,.058,.022,light);
    plate(x,.613,1.399,1.196,.128,.201,trim);
    for(const y of [.735,1.915]){
      plate(x,y,.941,1.153,.119,1.05,satin);
      plate(x,y+.048,1.47,.84,.033,.013,light);
      for(const s of [-1,1])plate(x+s*.509,y+.489,.845,.089,.924,.79,glass);
      for(let j=0;j<5;j++){
        round(x,y+.148+j*.171,.964,.483,.061,j===4?wafer:steel,disk);
      }
    }
    // Individual filter housings, each aligned to its access bay.
    casing(x,3.641,-.035,1.346,.148,2.833,shell,.118);
    grille(x,3.724,-.15,1.084,2.019,12);
    plate(x,3.729,1.135,.783,.025,.096,trim);
    plate(x,3.746,1.135,.605,.014,.057,light);
  }
}
