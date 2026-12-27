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
function lampTester({box,cyl,tube,trim,steel,white,yellow,rubber,black,cobalt,light,amber,cyan}){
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
    box(1.77,.82,.55,trim,x,1.431,0);
    box(1.69,.752,.08,black,x,1.43,.287);
    box(.42,.73,.46,trim,s*1.88,1.522,0).rotation.z=-s*.28;
    for(const y of [1.154,1.712]){
      box(1.524,.056,.066,light,s*.942,y,.356);
      box(.392,.056,.065,light,s*1.88,y+.078,.356).rotation.z=s*.42;
    }
    box(.068,.412,.039,amber,s*1.91,1.529,.347).rotation.z=-s*.28;
    for(const u of [.48,.955,1.43]){
      const lens=(r,d,z,m)=>cyl(r,d,m,s*u,1.43,z).rotation.x=quarter;
      lens(.212,.129,.375,steel);
      lens(.172,.054,.445,cobalt);
      lens(.112,.025,.481,cyan);
      lens(.067,.025,.496,light);
    }
  }
}

function alignmentBridge({box,cyl,ring,tube,white,steel,trim,black,cobalt,rubber,green,cyan,light}){
  box(4.26,.16,1.72,trim,0,.08,0);
  for(const s of sides){
    const x=s*1.92;
    box(.42,.19,.62,cobalt,x,.246,-.37);
    box(.209,2.18,.32,steel,x,1.399,-.37);
    box(.076,2.1,.04,trim,x,1.405,-.2);
    box(.38,.29,.42,cobalt,x,2.456,-.37);
    box(.27,.276,1.25,steel,s*1.274,.307,.149);
    box(.19,.115,.53,trim,s*1.274,.496,.397);
    box(.43,.077,.22,cobalt,s*1.136,.587,.397);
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
    box(.72*k,.51,.47,cobalt,x,y(.138),z(.138)).rotation.x=-tilt;
    box(.102,.077,.049,green,x+.17*k,2.206,-.046);
    tube([[x,2.29,-.38],[x-.16,2.724,-.44],[x-.45,2.681,-.52],[x-.5,2.443,-.47]],.035,rubber);
    for(const [d,r,h,m] of [[.48,.299,.21,steel],[.692,.254,.28,black],[.884,.389,.16,trim],[.96,.18,.05,cobalt]]){
      cyl(r*k,h,m,x,y(d),z(d)).rotation.x=-tilt;
    }
    ring(.31*k,.057*k,light,x,y(.978),z(.978)).rotation.x=quarter-tilt;
  }
  box(1.728,.21,1.25,steel,0,.265,.255);
  box(1.356,.156,1.04,black,0,.441,.329);
  cyl(.437,.072,trim,0,.555,.421);
  ring(.397,.036,cyan,0,.602,.421).rotation.x=quarter;
  box(.62,.013,.04,cyan,0,.599,.421);
  box(.04,.013,.62,cyan,0,.599,.421);
}

function meteringRig({box,cyl,tube,white,steel,black,cobalt,blue,orange,trim,rubber,cyan}){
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
    tube([[x,1.869,-.06],[x,2.34,-.15],[s*1.326,2.642,-.194],[s*.743,2.552,.079],
      [s*.448,2.323,.353],[s*.179,2.077,.41]],.075,m);
    cyl(.109,.177,rubber,x,1.936,-.06);
  }
  for(const [y,r,h,m] of [[2,.312,.37,trim],[1.554,.216,.552,steel],[1.244,.269,.119,orange],
    [1.019,.125,.337,trim],[.731,.042,.278,steel]])cyl(r,h,m,0,y,.384);
  box(1.864,.254,1.297,trim,0,.127,.198);
  box(1.636,.211,1.139,steel,0,.359,.233);
  box(1.472,.069,1.064,black,0,.498,.243);
  tube([[-.59,.561,.026],[-.59,.561,.543],[-.512,.561,.668],[-.142,.561,.668],
    [-.026,.561,.572],[0,.561,.384]],.043,cyan);
}

function treatmentSkid({box,cyl,tube,ring,steel,white,cobalt,blue,trim,cyan,orange}){
  // Paired filter vessels, common discharge header and a recirculation pump.
  for(const s of sides){
    const x=1.43*s;
    cyl(.758,.152,trim,x,.076,-.152);
    cyl(.677,1.651,white,x,.955,-.152);
    for(const y of [.316,1.62])cyl(.698,.109,steel,x,y,-.152);
    cyl(.701,.167,cobalt,x,1.849,-.152);
    cyl(.545,.127,white,x,1.988,-.152);
    cyl(.186,.187,steel,x,2.134,-.152);
    box(.18,1.09,.084,trim,x+.25*s,.995,.494);
    box(.086,.67+s*.198,.03,cyan,x+.25*s,.811+s*.099,.543);
    tube([[x,.533,.41],[x,.533,.696],[x-.182*s,.533,.792],[x-.445*s,.533,.805],
      [s*.891,.533,.805],[s*.265,.533,.805]],.094,blue);
    for(const u of [.688,.948])cyl(.147,.081,steel,s*u,.533,.805).rotation.z=quarter;
    cyl(.067,.346,trim,s*.813,.774,.805);
    ring(.149,.029,orange,s*.813,.959,.824);
    box(.288,.046,.046,orange,s*.813,.959,.824);
  }
  tube([[-1.43,2.188,-.152],[-1.43,2.407,-.152],[-1.263,2.556,-.152],[-.87,2.566,-.152],
    [.87,2.566,-.152],[1.263,2.556,-.152],[1.43,2.407,-.152],[1.43,2.188,-.152]],.109,blue);
  box(1.13,.17,1.407,trim,0,.085,.171);
  cyl(.332,1.132,cobalt,0,.528,.253).rotation.x=quarter;
  for(const z of [-.216,.431,.739])cyl(.36,.093,steel,0,.528,z).rotation.x=quarter;
  cyl(.209,.065,blue,0,.528,.827).rotation.x=quarter;
  cyl(.091,1.791,blue,0,1.694,-.152);
  for(const y of [1.05,2.19])cyl(.145,.098,steel,0,y,-.152);
  cyl(.217,.164,trim,0,1.743,.006).rotation.x=quarter;
  cyl(.182,.018,white,0,1.743,.098).rotation.x=quarter;
  box(.043,.183,.028,trim,.036,1.776,.116).rotation.z=-.68;
}
