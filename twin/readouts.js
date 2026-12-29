import {Vector3, Object3D, MathUtils} from '../vendor/three.module.min.js';

// All values here illustrate a cycle. No network or plant connection is used.
// Each tag consists of a name, an object (or local XYZ) and a sample function.
export function instrumentation(station, id, arm, plc, kit) {
  const {thermalCycle,shiftSample,batteryCycle,waterCycle}=kit;
  const sensors = {
    'plc-ai': [
      ['GRIPPER',arm?.wrist,(_,state)=>state[0]],
      ['PART SENSOR',arm?.part,(_,state)=>state[1]],
      ['PLC',plc,(_,state)=>state[2]]
    ],
    'local-llm': [
      ['LABVIEW',[-.84,2.2,-.46],t=>'Zone '+shiftSample(t).zone],
      ['ROUTE',[.14,1.37,-.46],t=>shiftSample(t).task],
      ['LOCAL LLM',[1.1,2.5,-.46],t=>t%6<3?'Query':'Checked']
    ],
    g90: [
      ['ROBOT L',[-1.59,1.72,-.15],'Ready'],
      ['LAMP',[0,1.67,.58],'Lit'],
      ['ROBOT R',[1.46,1.6,-.18],'Ready']
    ],
    vision: [
      ['ALIGN',[0,2.74,-.15],t=>{
        const {phase,capture,step}=station.userData.alignment(t);
        return capture>.04?'Shot '+step+'/4':phase;
      }],
      ['X OFFSET',[0,1.24,.3],t=>station.userData.alignment(t).dx.toFixed(2)+' µm'],
      ['FOCUS',[1.65,1.46,0],t=>Math.round(station.userData.alignment(t).score*100)+'%']
    ],
    process: [
      ['NOZZLE',station.getObjectByName('dispensing-stream'),t=>kit.dispenseCycle(t).flow?'Active':'Return'],
      ['FEEDBACK',[.18,.86,.72],'On'],
      ['FLOW',[1.53,1.46,.23],t=>kit.dispenseCycle(t).flow.toFixed(1)]
    ],
    water: [
      ['INLET',[-1.931,2.05,-.36],t=>Math.round(waterCycle(t).levels[0]*100)+'%'],
      ['PUMP',[.57,1.91,1.23],t=>waterCycle(t).pump],
      ['REMOTE',[2.316,1.865,.789],t=>waterCycle(t).command]
    ],
    embedded: [
      ['BOARD',[-1.37,1.05,.29],'Custom'],
      ['FIRMWARE',[-.44,.95,.38],t=>['Heat','Hold','Cool','Edit'][kit.dyeStep(t).stage]],
      ['DYE BATH',[1,2.1,.26],t=>thermalCycle(t).pv.toFixed(1)+' °C']
    ],
    viewer: [
      ['LS PLC',[-1.3,1.7,.3],t=>thermalCycle(t).phase],
      ['TEMPERATURE',[.31,1.9,-.04],t=>thermalCycle(t).pv.toFixed(1)+' °C'],
      ['SETPOINT',[1.5,2.2,-.04],t=>thermalCycle(t).sv+' °C']
    ],
    battery: [
      ['BMS',[1.05,1.02,.41],t=>Math.round(batteryCycle(t).soc*100)+'%'],
      ['FAN PWM',[-1.44,.89,.95],t=>batteryCycle(t).pwm+'%'],
      ['REMOTE',[1.12,2.42,-.77],t=>batteryCycle(t).charging?'Charge':'Discharge']
    ],
    journey: [
      ['DISCOVER',[-1.418,1.83,-.081],'Festivals'],
      ['COMMUNITY',[.206,.929,.925],'Local tips'],
      ['TRAVEL GROUP',[.432,2.036,-.369],t=>(2+Math.floor(t/3)%3)+' / 4']
    ],
    smartfarm: [
      ['GROWER',[-1.25,1,.48],'Crops'],
      ['MARKET',[0,1,.52],t=>['Listed','Ordered','Packing'][Math.floor(t/3)%3]],
      ['BUYER',[1.03,2.2,-.52],'Produce']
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
