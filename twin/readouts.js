import {Vector3, Object3D, MathUtils} from '../vendor/three.module.min.js';

// All values here illustrate a cycle. No network or plant connection is used.
// Each tag consists of a name, an object (or local XYZ) and a sample function.
export function instrumentation(station, id, arm, plc) {
  const sensors = {
    'plc-ai': [
      ['GRIPPER',arm?.wrist,(_,state)=>state[0]],
      ['PART SENSOR',arm?.part,(_,state)=>state[1]],
      ['PLC',plc,(_,state)=>state[2]]
    ],
    'local-llm': [
      ['LOCAL LLM',[-1,2,-.46], t=>t%6<3?'Parsing':'Ready'],
      ['TOOL CALL',[.08,1,-.46], t=>t%6<3?'Pending':'Checked'],
      ['LABVIEW',[1.34,2,-.46], t=>t%6<3?'Idle':'Reading']
    ],
    g90: [
      ['ROBOT L',[-1.59,1.72,-.15],'Ready'],
      ['LAMP',[0,1.67,.58],'Lit'],
      ['ROBOT R',[1.46,1.6,-.18],'Ready']
    ],
    vision: [
      ['VISION',[0,2.74,-.15],t=>t%6<3?'Scan':'Align'],
      ['FIXTURE',[0,1.24,.3],'Loaded'],
      ['PICK UNIT',[1.65,1.46,0],'Ready']
    ],
    process: [
      ['NOZZLE',[-.27,1.12,.2],'Active'],
      ['FEEDBACK',[.18,.86,.72],'On'],
      ['FLOW',[1.53,1.46,.23],t=>(48+Math.sin(t*.5)*3).toFixed(1)]
    ],
    water: [
      ['RAW WATER',[-1.931,2.05,-.36],t=>Math.round(56+6*Math.sin(t*.25))+'%'],
      ['TREATMENT',[.998,1.845,1.169],t=>Math.round(73+6*Math.sin(t*.25+.8))+'%'],
      ['REMOTE',[2.316,1.865,.789],'Online']
    ],
    embedded: [
      ['CONTROL',[-.7,1.61,.15],'C++'],
      ['I/O',[-.65,.95,.15],'Active'],
      ['HMI',[1,1.47,.43],'Qt / QML']
    ],
    viewer: [
      ['SOURCE',[-.95,1.61,.08],'PLC'],
      ['SAMPLES',[.29,1.91,-.04],t=>String(Math.floor(t*2))],
      ['VIEW',[1.39,2.13,-.05],'Online']
    ],
    battery: [
      ['PACK',[-1.04,1.25,.67],t=>Math.round(62+6*(1-Math.cos(t*Math.PI/8)))+'%'],
      ['CURRENT',[1.05,.86,.12],t=>t%16<8?'+2.4 A':'−2.4 A'],
      ['TEMP',[1.12,2.42,-.77],t=>(28+Math.sin(t*.3)*.8).toFixed(1)+' °C']
    ],
    journey: [
      ['DISCOVER',[-1,1.53,.04],'Travel'],
      ['CHAT',[.22,.74,.69],'Online'],
      ['WORKSPACE',[1,2,-.24],'Shared']
    ],
    smartfarm: [
      ['PRODUCE',[-1.25,1,.48],'Listed'],
      ['MARKET',[0,1,.52],'Online'],
      ['PLATFORM',[1.03,2.2,-.52],'PHP']
    ]
  };
  return sensors[id].map(([label,anchor,sample])=>{
    if(Array.isArray(anchor)){
      const node=new Object3D();
      node.position.set(...anchor);
      station.add(node);
      anchor=node;
    }
    return {label,anchor,sample};
  });
}

export function createReadouts() {
  const root=document.querySelector('#signals'), svg=root.querySelector('svg');
  const create=tag=>svg.appendChild(document.createElementNS(svg.namespaceURI,tag));
  const point=new Vector3();
  const card=document.querySelector('#station-card');
  const tags=Array.from({length:3},()=>{
    const node=document.createElement('div');
    const name=document.createElement('span'), value=document.createElement('b');
    node.className='readout';
    node.append(name,value);
    root.append(node);
    return {node,name,value,line:create('path'),pin:create('circle')};
  });
  // Use actual projected world positions, even as the perspective or IK pose changes.
  // Place the two left labels in separate lanes so the grip can travel freely.
  return function render(camera,signals,time,state,opacity){
    if(!signals||opacity<.02){root.hidden=true;return;}
    root.hidden=false;
    root.style.opacity=opacity;
    const w=innerWidth, h=innerHeight, short=h<501, compact=w<=650&&!short;
    const margin=compact?12:w*.032;
    for(const [i,{label,anchor,sample}] of signals.entries()){
      const {node,name,value}=tags[i];
      if(name.textContent!==label){
        name.textContent=label;
        node.classList.toggle('run',label==='PLC');
      }
      const val=typeof sample==='function'?sample(time,state):sample;
      if(value.textContent!==val)value.textContent=val;
      anchor.getWorldPosition(point).project(camera);
      const tag=tags[i];
      tag.x=(point.x+1)*w*.5;
      tag.y=(1-point.y)*h*.5;
    }
    const caption=card.getBoundingClientRect();
    const stacked=caption.width>w*.7;
    const minY=compact?(h<=660?110:150):short?62:Math.max(108,h*.12);
    const bottom=Math.max(minY+tags[0].node.offsetHeight*2+8,stacked?caption.top-10:h*.81);
    let previousY=0;
    for(const [i,{node,pin,line,x,y}] of tags.entries()){
      const width=node.offsetWidth, height=node.offsetHeight;
      const right=i===2;
      const dx=compact?30:Math.min(w*.11,175);
      const floor=stacked?margin:caption.right+8;
      const left=MathUtils.clamp(right?x+dx:x-width-dx,floor,w-margin-width);
      const targetTop=y-height*.55-h*(right?.13:i===0?.112:.042);
      const lo=i===1?previousY+8:minY;
      const reserved=i===0?tags[1].node.offsetHeight+8:0;
      const top=MathUtils.clamp(targetTop,lo,Math.max(lo,bottom-height-reserved));
      previousY=top+height;
      node.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
      const sx=MathUtils.clamp(x,left,left+width);
      const sy=sx===left+width||sx===left?top+height*.58:top+height;
      const knee=sx+(x-sx)*.45;
      line.setAttribute('d','M'+sx+' '+sy+' H'+knee+' L'+x+' '+y);
      pin.setAttribute('cx',x);
      pin.setAttribute('cy',y);
      pin.setAttribute('r',compact||short?3.2:5);
    }
  };
}
