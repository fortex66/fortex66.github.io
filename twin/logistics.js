import * as THREE from '../vendor/three.module.min.js';

export function buildLogistics(g, kit) {
  const {geom, mesh, box, graphite, black, rubber, steel, aluminum, white, cobalt, standard} = kit;
  const yellow = standard(0xffaf0a,.24,.32);
  const timber = standard(0xd4a675,.08,.7);
  const navy = standard(0x183d5b,.47,.34);
  const amber = new THREE.MeshBasicMaterial({color:0xff9505,toneMapped:false});
  const red = new THREE.MeshBasicMaterial({color:0xee4b2b,toneMapped:false});
  const lamp = new THREE.MeshBasicMaterial({color:0xfff3c2,toneMapped:false});

  function group(name,x,z) {
    const node = new THREE.Group();
    node.name = name;
    node.position.set(x,0,z);
    g.add(node);
    return node;
  }
  function drum(parent,mat,r,h,x,y,z,axis='y') {
    const m=mesh(parent,geom('logistics-drum',()=>new THREE.CylinderGeometry(1,1,1,16)),mat,x,y,z);
    m.scale.set(r,h,r);
    if(axis==='z') m.rotation.x=Math.PI/2;
    if(axis==='x') m.rotation.z=Math.PI/2;
    return m;
  }
  // A single casting for the curved rear counterweight, cowling and fenders.
  function profile(points,depth,bevel) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geometry=new THREE.ExtrudeGeometry(shape,{
      depth:depth-bevel*2,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1
    });
    geometry.translate(0,0,bevel-depth/2);
    return geometry;
  }
  const truck=group('Counterbalance forklift',-6.4,6.96);
  const chassis=[
    [-1.52,.39],[-1.49,.79],[-1.444,.938],[-1.322,1.014],[-.796,1.014],
    [-.73,.926],[-.668,.804],[-.037,.804],[.033,.666],[.324,.666],
    [.491,.829],[.625,.919],[.969,.919],[1.099,.851],[1.139,.76]
  ];
  for(let i=2;i<=10;i++) {
    const a=i*Math.PI/10;
    chassis.push([.763+.457*Math.cos(a),.394+.447*Math.sin(a)]);
  }
  chassis.push([.294,.265],[-.556,.265]);
  for(let i=0;i<=10;i++) {
    const a=i*Math.PI/10;
    chassis.push([-.963+.385*Math.cos(a),.318+.382*Math.sin(a)]);
  }
  mesh(truck,profile(chassis,1.274,.035),yellow);
  box(truck,2.532,.253,.997,graphite,-.149,.387,0);
  box(truck,.667,.064,1.125,graphite,-1.126,1.053,0);
  for(let i=0;i<6;i++)box(truck,.041,.018,.608,black,-1.328+i*.074,1.09,0);
  box(truck,.042,.167,1.113,graphite,-1.535,.529,0);
  box(truck,.672,.067,1.019,navy,-.309,.867,0);
  box(truck,.538,.089,1.186,graphite,.272,.734,0);
  const sides=[-1,1];

  // The two axles have different wheel diameters. The tyre and both sidewall
  // shoulders are one revolved surface; the visible hubs get individual studs.
  const tire=geom('forklift-tyre',()=>new THREE.LatheGeometry([
    [.47,-.386],[.861,-.386],[.958,-.32],[1,-.19],[1,.19],[.958,.32],[.861,.386],[.47,.386]
  ].map(([r,y])=>new THREE.Vector2(r,y)),24));
  for(const side of sides) {
    for(const [x,r] of [[-.963,.315],[.763,.388]]) {
      const z=side*.625;
      const wheel=mesh(truck,tire,rubber,x,r,z);
      wheel.scale.setScalar(r);
      wheel.rotation.x=Math.PI/2;
      for(let i=0;i<16;i++) {
        const angle=Math.PI*i/8;
        box(truck,.098*r,.045*r,.628*r,black,x+Math.sin(angle)*r*.9775,
          r+Math.cos(angle)*r*.9775,z).rotation.z=-angle;
      }
      drum(truck,aluminum,r*.556,r*.797,x,r,z,'z');
      drum(truck,graphite,r*.457,r*.066,x,r,z+side*r*.425,'z');
      drum(truck,yellow,r*.214,r*.149,x,r,z+side*r*.464,'z');
      for(let i=0;i<6;i++) {
        const angle=Math.PI*i/3;
        box(truck,.031,.031,.022,steel,x+r*.34*Math.cos(angle),
          r+r*.34*Math.sin(angle),z+side*r*.46).rotation.z=angle;
      }
    }
    const z=side*.636;
    box(truck,.635,.077,.164,black,-.095,.366,z);
    box(truck,.503,.043,.159,steel,-.071,.426,z);
    box(truck,.568,.106,.032,graphite,-.171,.674,z);
    box(truck,.339,.017,.037,white,-.151,.677,z);
    box(truck,.167,.061,.036,red,-1.346,.861,z);
    box(truck,.071,.053,.035,amber,.863,.812,z);
    // Sloped front and rear pillars, with high mounted work lights.
    box(truck,.099,1.152,.092,graphite,-.727,1.543,z*.86).rotation.z=-.109;
    box(truck,.084,1.342,.088,graphite,.527,1.454,z*.86).rotation.z=.129;
    box(truck,.141,.122,.175,black,.531,2.025,z*.81);
    box(truck,.026,.073,.134,lamp,.608,2.027,z*.81);
    box(truck,1.277,.106,.094,black,-.134,2.099,z*.87);
    box(truck,1.251,.033,.078,yellow,-.134,2.169,z*.87);
  }
  // Open operator cage with overhead guard slats and amber beacon.
  for(const x of [-.751,.468])box(truck,.089,.115,1.066,graphite,x,2.108,0);
  for(let i=0;i<6;i++)box(truck,.067,.054,1.026,graphite,-.6+.188*i,2.132,0);
  drum(truck,black,.082,.067,-.709,2.184,-.411);
  drum(truck,amber,.066,.107,-.709,2.269,-.411);
  drum(truck,black,.071,.019,-.709,2.331,-.411);

  // Bucket seat, controls, wheel and steering column.
  box(truck,.532,.132,.572,rubber,-.254,.963,0);
  box(truck,.127,.556,.576,rubber,-.518,1.252,0).rotation.z=.165;
  box(truck,.148,.149,.382,black,-.572,1.542,0);
  for(const z of [-.294,.294])box(truck,.426,.137,.052,black,-.323,1.067,z);
  box(truck,.217,.407,.548,graphite,.394,.954,0);
  drum(truck,steel,.031,.271,.308,1.207,0).rotation.z=.492;
  const wheel=mesh(truck,new THREE.TorusGeometry(.164,.022,5,18),black,.244,1.327,0);
  wheel.rotation.x=Math.PI/2;
  wheel.rotation.y=.492;
  box(truck,.025,.028,.321,black,.244,1.327,0);
  drum(truck,black,.055,.053,.244,1.328,0).rotation.z=.492;
  for(const z of [.319,.424]) {
    drum(truck,steel,.016,.367,.236,.951,z).rotation.z=-.165;
    drum(truck,black,.036,.069,.27,1.152,z);
  }

  // Nested mast channels and lift pistons. Both forks taper to a shallow toe.
  const tine=profile([[0,.101],[1.146,.101],[1.196,.13],[1.188,.147],
    [.187,.195],[.116,.271],[.111,.899],[0,.899]],.168,.008);
  for(const side of sides) {
    const z=side*.48;
    box(truck,.154,2.069,.126,graphite,1.186,1.189,z);
    box(truck,.088,2.014,.086,steel,1.218,1.187,z+side*.048);
    box(truck,.086,1.994,.104,black,1.284,1.169,z);
    drum(truck,black,.066,.828,1.206,.85,z*.674);
    drum(truck,steel,.038,.864,1.206,1.684,z*.674);
    drum(truck,graphite,.082,.104,1.211,2.086,z*.677,'z');
    mesh(truck,tine,graphite,1.399,0,side*.387);
    box(truck,.136,.061,.171,steel,1.449,.903,side*.387);
  }
  for(const y of [.355,2.189])box(truck,.172,.109,1.097,graphite,1.192,y,0);
  for(const y of [.371,.814,1.252])box(truck,.073,.074,1.309,black,1.371,y,0);
  for(let i=0;i<6;i++)box(truck,.043,.903,.045,graphite,1.373,.809,-.627+i*.251);

  function pallet(x,z) {
    const load=group('Shipping skid',x,z);
    for(const dx of [-.71,0,.71]) {
      box(load,.204,.051,1.336,timber,dx,.026,0);
      for(const dz of [-.547,0,.547])box(load,.193,.123,.213,timber,dx,.113,dz);
    }
    for(let i=0;i<6;i++)box(load,1.728,.072,.194,timber,0,.21,-.565+.226*i);
    return load;
  }
  // Nested transit cases with standing corner guards, latches and handles.
  function transitCase(load,base,paint) {
    box(load,1.483,.605,1.087,paint,0,base+.31,0);
    box(load,1.518,.061,1.127,graphite,0,base+.035,0);
    box(load,1.557,.084,1.162,paint,0,base+.627,0);
    for(const side of sides) {
      const x=side*.709;
      box(load,.043,.543,.481,graphite,x*1.055,base+.309,0);
      box(load,.042,.073,.266,black,x*1.071,base+.448,0);
      box(load,.154,.018,1.073,graphite,side*.464,base+.671,0);
      for(const dz of [-.51,.51])box(load,.096,.646,.109,aluminum,x,base+.334,dz);
      box(load,.127,.553,1.155,graphite,side*.465,base+.339,0);
      box(load,.111,.117,.033,yellow,side*.465,base+.476,.581);
    }
    box(load,.337,.135,.022,white,0,base+.357,.548);
  }
  const tall=pallet(17.06,6.98);
  transitCase(tall,.246,navy);
  transitCase(tall,.926,cobalt);
  transitCase(pallet(15.16,6.98),.246,navy);

  // A machined annular profile makes the bores readable at map scale.
  const parts=pallet(-16.92,6.93);
  const housing=new THREE.LatheGeometry([
    [.162,0],[.315,0],[.315,.089],[.267,.105],[.267,.295],[.299,.316],
    [.299,.379],[.279,.402],[.175,.402],[.162,.388],[.162,0]
  ].map(([r,y])=>new THREE.Vector2(r,y)),20);
  for(const x of [-.393,.393])for(const z of [-.324,.324]){
    mesh(parts,housing,aluminum,x,.248,z);
    drum(parts,graphite,.16,.026,x,.271,z);
    drum(parts,steel,.279,.048,x,.471,z);
  }
}
