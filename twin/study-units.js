// Physical counterparts to the battery monitor, itinerary planner and farm
// marketplace. Each display sits on the same datum as the production skids.
export function buildStudyUnit(id,b){
  if(id==='battery')batteryBench(b);
  if(id==='journey')itinerary(b);
  if(id==='smartfarm')growingRack(b);
}

function batteryBench(b){
  const {box,cyl,tube,black,white,trim,steel,blue,light,green,orange}=b;
  // Exposed bus bars connect the rows of cylindrical cells.
  box(2.73,.19,1.58,trim,-.89,.095,.123);
  box(2.66,.075,1.53,steel,-.89,.223,.123);
  for(let col=0;col<5;col++){
    const x=-1.91+.51*col;
    for(const z of [-.375,.12,.615]){
      cyl(.229,1.016,blue,x,.762,z);
      cyl(.233,.103,white,x,1.205,z);
      cyl(.181,.071,black,x,1.302,z);
      cyl(.102,.095,steel,x,1.374,z);
    }
    box(.133,.044,.147,steel,x,1.431,.12);
  }
  for(const z of [-.375,.615])box(2.22,.044,.141,orange,-.89,1.431,z);
  // A large battery gauge remains readable behind the cells.
  for(const x of [-1.8,.07])box(.106,2,.121,steel,x,1,-.791);
  box(2.55,1.084,.187,white,-.865,2.182,-.761);
  box(2.42,.951,.04,black,-.865,2.18,-.654);
  box(1.85,.613,.026,light,-.925,2.18,-.626);
  box(.112,.26,.024,light,.052,2.18,-.626);
  box(1.743,.504,.024,trim,-.925,2.18,-.605);
  for(let i=0;i<5;i++)box(.282,.408,.021,i===4?steel:green,-1.585+.33*i,2.18,-.584);

  // Bidirectional power supply, isolated connectors and paired HV leads.
  box(1.298,2.411,1.297,white,1.531,1.206,-.144);
  box(1.16,2.27,.073,trim,1.531,1.206,.506);
  for(const y of [1.22,1.65,2.08]){
    box(1.104,.383,.09,steel,1.531,y,.581);
    box(.685,.244,.051,black,1.401,y,.643);
    box(.43,.061,.028,green,1.36,y,.674);
    cyl(.102,.087,trim,1.92,y,.651).rotation.x=Math.PI/2;
  }
  for(const x of [1.301,1.781]){
    cyl(.151,.175,black,x,.722,.624).rotation.x=Math.PI/2;
    cyl(.122,.071,orange,x,.722,.721).rotation.x=Math.PI/2;
  }
  tube([[1.301,.722,.742],[1.212,.712,.856],[.761,.693,.74],[.532,1.317,.627],[.129,1.43,.615]],.07,orange);
  tube([[1.781,.722,.742],[1.72,.33,.856],[.737,.311,.77],[.593,1.269,-.272],[.129,1.43,-.375]],.07,orange);
}

function itinerary(b){
  const {box,cyl,ring,tube,steel,trim,blue,white,cyan,light,red,amber}=b;
  box(4.55,.163,1.82,trim,0,.082,0);
  box(4.441,.064,1.73,blue,0,.194,0);
  box(4.361,.054,.88,steel,0,.249,-.372);
  // A miniature skyline and observation tower behind the raised route.
  for(const [x,h] of [[-1.785,.657],[-1.281,1.25],[-.785,.912],[.562,.752],[1.056,1.091],[1.571,.579]]){
    box(.405,h,.471,white,x,.275+h/2,-.387);
    for(let j=0;j<Math.floor(h/.21);j++){
      box(.341,.099,.036,trim,x,.39+j*.21,-.143);
    }
  }
  cyl(.144,1.702,white,-.126,1.124,-.42);
  cyl(.363,.101,white,-.126,1.927,-.42);
  cyl(.324,.238,trim,-.126,2.063,-.42);
  cyl(.334,.054,cyan,-.126,2.091,-.42);
  cyl(.363,.081,white,-.126,2.217,-.42);
  cyl(.044,.505,steel,-.126,2.509,-.42);
  cyl(.061,.072,red,-.126,2.777,-.42);

  tube([[-1.575,.272,.496],[-1.05,.272,.225],[-.29,.272,.706],[.392,.272,.684],[1.014,.272,.227],[1.485,.272,.462]],.049,cyan);
  // Teardrop pins with a bright inset face stand clear of the skyline.
  for(const [x,z,size,color] of [[-1.575,.496,.77,amber],[1.485,.462,1,red]]){
    cyl(.235,.084,light,x,.27,z);
    const y=.337+1.286*size;
    ring(.446*size,.161*size,color,x,y,z);
    cyl(.31*size,.142,light,x,y,z).rotation.x=Math.PI/2;
    tube([[x-.411*size,y-.186*size,z],[x-.226*size,y-.691*size,z],[x,.347,z],[x+.226*size,y-.691*size,z],[x+.411*size,y-.186*size,z]],.128*size,color);
  }
}

function growingRack(b){
  const {box,cyl,sphere,trim,white,steel,blue,light,leaf,lime}=b;
  for(const x of [-2.181,1.387])for(const z of [-.764,.745]){
    box(.115,2.716,.112,steel,x,1.358,z);
  }
  // Feed and return standpipes, three grow trays and their light bars.
  for(const z of [-.49,.469])cyl(.088,2.384,blue,1.791,1.192,z);
  box(.75,.612,1.458,trim,1.848,.306,0);
  box(.632,.429,.056,blue,1.847,.302,.741);
  for(let row=0;row<3;row++){
    const y=.129+.849*row;
    box(3.634,.158,1.414,white,-.393,y,0);
    box(3.376,.04,1.173,trim,-.393,y+.086,0);
    for(const z of [-.49,.469])cyl(.062,.439,blue,1.591,y,z).rotation.z=Math.PI/2;
    box(3.647,.103,1.489,steel,-.393,y+.8,0);
    box(3.418,.061,.177,light,-.393,y+.724,.567);
    for(let i=0;i<5;i++){
      const x=-1.719+.663*i;
      const z=(i+row)%2?.216:-.086;
      cyl(.201,.137,white,x,y+.149,z);
      for(const s of [-1,1]){
        const side=sphere(.164,leaf,x+s*.128,y+.344,z);
        side.scale.set(.625,1.452,.872);
        side.rotation.z=-s*.793;
      }
      sphere(.143,lime,x,y+.415,z-.069).scale.set(.884,1.643,.957);
    }
  }
}
