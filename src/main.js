import {capture} from './recording.js';
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AudioEngine} from './audio.js';
import {defaults,files,layout,resetKeys,clamp,display} from './model.js';
import './style.css';
const h=React.createElement, asset=name=>`${import.meta.env.BASE_URL}assets/${name}`, clone=()=>structuredClone(defaults);
const names={bass:'Bass level',cutoff:'Bass cutoff',lead:'Lead level',release:'Lead release',detune:'Detune',pulse:'Pulse width',texture:'Texture',reverb:'Reverb',depth:'Depth',drive:'Drive',swing:'Swing',delay:'Delay',feedback:'Feedback',distortion:'Distortion',filter:'Master filter'};
const waveNames=['sine','triangle','sawtooth','square'];
function Dial({name,value,onChange,large=false,x,y}){
 const drag=useRef(null);const [focus,setFocus]=useState(false);
 const move=e=>{if(!drag.current)return;const d=drag.current;onChange(clamp(Math.round(d.value+(d.y-e.clientY+e.clientX-d.x)/d.scale*.5)));};
 const down=e=>{e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,value,scale:e.currentTarget.getBoundingClientRect().width/(large?240:144)};};
 const finish=()=>drag.current=null;
 const key=e=>{let v;if(['ArrowUp','ArrowRight'].includes(e.key))v=value+2;else if(['ArrowDown','ArrowLeft'].includes(e.key))v=value-2;else if(e.key==='Home')v=0;else if(e.key==='End')v=100;else return;e.preventDefault();onChange(clamp(v));};
 return h('div',{className:large?'synth-dial':'dial-unit',style:large?{left:x-120,top:y-120}:undefined},h('div',{role:'slider',tabIndex:0,'aria-label':names[name],'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':value,'aria-valuetext':display(name,value),className:'dial-hit',onPointerDown:down,onPointerMove:move,onPointerUp:finish,onPointerCancel:finish,onLostPointerCapture:finish,onKeyDown:key,onFocus:()=>setFocus(true),onBlur:()=>setFocus(false),title:`${names[name]}: ${display(name,value)} · Drag or arrow keys`},h('svg',{viewBox:'0 0 240 240','aria-hidden':true},!large&&h('circle',{cx:120,cy:120,r:118,fill:'var(--knob)'}),!large&&h('circle',{cx:120,cy:120,r:8,fill:'var(--needle)'}),h('g',{transform:`rotate(${-135+value*2.7} 120 120)`},h('rect',{x:116,y:15,width:8,height:40,rx:4,fill:large?'white':'var(--needle)'})))),large?h('span',{className:`dial-tooltip ${focus?'visible':''}`},display(name,value)):h('div',{className:'dial-caption'},h('b',null,display(name,value)),h('span',null,names[name])));
}
function App(){
 const [state,setState]=useState(clone),[active,setActive]=useState('13'),[playing,setPlaying]=useState(false),[busy,setBusy]=useState(false),[step,setStep]=useState(-1),viewport=useRef(null),[message,setMessage]=useState(''),[presetOpen,setPresetOpen]=useState(false),[presetName,setPresetName]=useState(''),[presets,setPresets]=useState(()=>{try{return JSON.parse(localStorage.getItem('your-files-v2')||'[]')}catch{return[]}});
 const engine=useRef(null),stateRef=useRef(state),playingRef=useRef(false),busyRef=useRef(false);
 useEffect(()=>{stateRef.current=state;engine.current?.apply(state);},[state]);
 useEffect(()=>{
   const container=viewport.current;
   const observer=new ResizeObserver(([entry])=>{
     container.style.setProperty('--stage-scale',entry.contentRect.width/1440);
   });
   observer.observe(container);
   return ()=>observer.disconnect();
 },[]);
 useEffect(()=>{try{localStorage.setItem('your-files-v2',JSON.stringify(presets));}catch{}},[presets]);
 useEffect(()=>{if(!message)return;let t=setTimeout(()=>setMessage(''),5000);return()=>clearTimeout(t);},[message]);
 const change=(key,value)=>setState(s=>({...s,[key]:value}));const array=(key,i,value)=>setState(s=>({...s,[key]:s[key].map((x,j)=>i===j?value:x)}));
 const recorder=useRef(null),lastUrl=useRef(null);
 const [recording,setRecording]=useState(false),[seconds,setSeconds]=useState(0),[take,setTake]=useState(null);
 const [error,setError]=useState('');
 const stopRecording=async()=>{
   if(!recorder.current)return;
   const session=recorder.current;
   recorder.current=null;
   setRecording(false);
   busyRef.current=true;setBusy(true);
   try{
     const blob=await session.stop();
     if(!blob)return;
     const url=URL.createObjectURL(blob);
     if(lastUrl.current)URL.revokeObjectURL(lastUrl.current);
     lastUrl.current=url;
     const file={url,name:session.name};
     setTake(file);
     const link=document.createElement('a');
     link.href=url;link.download=file.name;
     document.body.append(link);link.click();link.remove();
   }finally{busyRef.current=false;setBusy(false);}
 };
 useEffect(()=>{
   if(!recording)return;
   const timer=setInterval(()=>setSeconds(Math.floor(recorder.current?.elapsed()||0)),250);
   const warn=e=>{e.preventDefault();e.returnValue='';};
   window.addEventListener('beforeunload',warn);
   return ()=>{clearInterval(timer);window.removeEventListener('beforeunload',warn);};
 },[recording]);
 const time=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
 const record=async e=>{
   e.preventDefault();
   if(busyRef.current)return;
   if(recorder.current){close();await stopRecording();return;}
   busyRef.current=true;setBusy(true);setError('');
   try{
     const audio=engine.current??=new AudioEngine(setStep);
     await audio.prepare();
     const session=await capture(audio.limiter,()=>{
       recorder.current=null;setRecording(false);setError('Recording interrupted. Please try again.');setPresetOpen(true);
     });
     const name=presetName.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\.wav$/i,'');
     session.name=(name||'Your Files '+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-'))+'.wav';
     recorder.current=session;
     if(!playingRef.current){
       await audio.start(stateRef.current);
       playingRef.current=true;setPlaying(true);
     }
     setSeconds(0);setRecording(true);close();
   }catch(err){
     recorder.current?.stop();recorder.current=null;
     setError('Could not start recording. Try a recent version of Safari or Chrome.');
     console.error(err);
   }finally{busyRef.current=false;setBusy(false);}
 };
 const toggle=async()=>{if(busyRef.current)return;if(playingRef.current){engine.current?.stop();if(recorder.current)await stopRecording();playingRef.current=false;setPlaying(false);return;}busyRef.current=true;setBusy(true);try{if(!engine.current)engine.current=new AudioEngine(setStep);await engine.current.start(stateRef.current);engine.current.apply(stateRef.current);playingRef.current=true;setPlaying(true);}catch(e){engine.current?.stop();setMessage('Audio could not start: '+e.message);console.error(e);}finally{busyRef.current=false;setBusy(false);}};
 const toggleRef=useRef(toggle);toggleRef.current=toggle;useEffect(()=>{const key=e=>{if(e.code==='Space'&&!['INPUT','BUTTON','TEXTAREA'].includes(e.target.tagName)&&e.target.getAttribute('role')!=='slider'&&!document.querySelector('.modal')){e.preventDefault();toggleRef.current();}};addEventListener('keydown',key);return()=>{removeEventListener('keydown',key);engine.current?.stop();};},[]);
 const all=layout(active);
 if(active==="22")all[1].top=660;
 const index=all.findIndex(f=>f.id===active),f=all[index],panelTop=f.top+80,panelHeight=index===5?540:all[index+1].top-panelTop;
 const knob=(k,extra={})=>h(Dial,{key:k,name:k,value:state[k],onChange:v=>change(k,v),...extra});
 const reset=()=>setState(s=>({...s,...Object.fromEntries(resetKeys[active].map(k=>[k,structuredClone(defaults[k])]))}));
 const resetButton=h('button',{className:'file-reset',onClick:reset},
   h('img',{src:asset(f.dark?'reset-light.svg':'reset-dark.svg'),alt:''}),'Reset file');
 const dial=(name,x,y)=>h('div',{key:name,className:'control',style:{left:x-120,top:y-120}},
   knob(name,{large:true,x:120,y:120}),h('output',null,display(name,state[name])),h('span',null,names[name]));
 const oscillator=(title,i)=>h('section',{className:'oscillator',key:title,'aria-label':title},
   h('h2',null,title),h('div',{className:'tiles'},waveNames.map((wave,j)=>h('button',{
     key:wave,'aria-pressed':state.waves[i]===wave,onClick:()=>array('waves',i,wave)
   },['Sine','Triangle','Saw','Square'][j]))));
 const mixChannel=(name,i)=>h('section',{key:name,className:'channel'},
   h('div',{className:'rail',style:{'--level':state.mix[i]+'%'}},
     h('input',{type:'range',min:0,max:100,value:state.mix[i],'aria-label':name+' channel level',
       'aria-valuetext':state.mix[i]+'%',onChange:e=>array('mix',i,+e.target.value)}),
     h('output',null,state.mix[i]+'%')),
   h('button',{'aria-label':'Mute '+name,'aria-pressed':state.mute[i],title:(state.mute[i]?'Unmute ':'Mute ')+name,
     onClick:()=>array('mute',i,!state.mute[i])},name));
 const toggleStep=(r,i)=>setState(s=>({...s,pattern:s.pattern.map((row,j)=>j===r?row.map((v,k)=>k===i?!v:v):row)}));
 let content;
 if(active==='13')content=h('div',{className:'synth-panel'},h('img',{src:asset('synth-panel.svg'),alt:'',className:'synth-art'}),knob('bass',{large:true,x:324.976,y:214.625}),knob('lead',{large:true,x:718.762,y:215.625}),knob('release',{large:true,x:1111.76,y:214.625}),h('button',{className:`voice-switch ${state.mute[0]?'off':''}`,style:{left:132.714,top:22.938},'aria-label':'Mute bass','aria-pressed':state.mute[0],onClick:()=>array('mute',0,!state.mute[0]),title:'Bass on / off'}),h('button',{className:`voice-switch ${state.mute[1]?'off':''}`,style:{left:1245.71,top:22.938},'aria-label':'Mute lead','aria-pressed':state.mute[1],onClick:()=>array('mute',1,!state.mute[1]),title:'Lead on / off'}),h('button',{className:'synth-reset',onClick:reset,title:'Reset file 13','aria-label':'Reset Music Synths'}));
 else if(active==='02')content=h(React.Fragment,null,resetButton,
   oscillator('Bass Oscillator',0),oscillator('Lead Oscillator',1),dial('cutoff',1172,319));
 else if(active==='15')content=h(React.Fragment,null,resetButton,
   h('div',{className:'mixer'},['Bass','Lead','Drums','Ambient'].map(mixChannel)));
 else if(active==='26')content=h('div',{className:'beat-grid'},
   ...Array.from({length:198},(_,k)=>{
     const col=k%22,row=Math.floor(k/22),i=col-3,r=row-2;
     if((row===0||row===6)&&(i===0||i===15))return h('span',{key:k},h('img',{src:asset('pin.svg'),alt:''}));
     if(row===1&&i>=0&&i<16)return h('span',{key:k,className:step===i?'current':''},String(i+1).padStart(2,'0'));
     if(r>=0&&r<3){
       const name=['Kick','Clap','Hat'][r];
       if(col===1)return h('span',{key:k,className:'beat-name'},name);
       if(i>=0&&i<16)return h('button',{key:k,'aria-label':name+' step '+(i+1),'aria-pressed':state.pattern[r][i],onClick:()=>toggleStep(r,i)});
     }
     return h('span',{key:k,'aria-hidden':true});
   }));
 else if(active==='51')content=h(React.Fragment,null,resetButton,
   ['texture','reverb','depth'].map((name,i)=>dial(name,327+i*393,286)));
 else content=h(React.Fragment,null,resetButton,
   ['delay','feedback','distortion','filter'].map((name,i)=>dial(name,210+i*340,288)));
 const options=active==='02'?['detune','pulse']:active==='26'?['drive','swing']:[];
 const extra=options.length?h('section',{className:'extra-controls'},h('h3',null,f.name),
   ...options.map(k=>h('label',{key:k},names[k]+' · '+display(k,state[k]),
     h('input',{type:'range',min:0,max:100,value:state[k],'aria-label':names[k],onChange:e=>change(k,+e.target.value)}))),
   h('button',{onClick:reset},'Reset file')):null;
 const dialog=useRef(null);
 useEffect(()=>{
   if(!presetOpen)return;
   const el=dialog.current;
   el.showModal();
   return ()=>el.close();
 },[presetOpen]);
 const close=()=>setPresetOpen(false);
 const save=e=>{
   e.preventDefault();
   const snapshot=structuredClone(state);
   setPresets(list=>[...list,{name:presetName.trim()||`File ${list.length+1}`,state:snapshot}]);
   setPresetName('');
 };
 const popup=presetOpen&&h('dialog',{
   ref:dialog,className:'modal','aria-labelledby':'saved-title',
   onCancel:close,onClick:e=>{if(e.target===e.currentTarget)close();}
 },
   h('button',{className:'close-files','aria-label':'Close',onClick:close}),
   h('section',{className:'saved-folder'},
     h('h2',{id:'saved-title'},'Saved files'),
     h('div',{className:'saved-body'},
       h('form',{onSubmit:record},
         h('label',{className:'tempo'},'Tempo',h('output',null,state.bpm+' BPM'),
           h('input',{type:'range','aria-label':'Tempo','aria-valuetext':state.bpm+' BPM',min:85,max:155,
             value:state.bpm,style:{'--progress':(state.bpm-85)/70},onChange:e=>change('bpm',+e.target.value)})),
         h('label',{className:'file-label'},recording?'Recording · '+time:'Record your live set · WAV',
           h('input',{disabled:recording,value:presetName,placeholder:'Name your file',maxLength:40,onChange:e=>setPresetName(e.target.value)})),
         h('button',{className:'save-file',disabled:busy,type:'submit'},busy?'Please wait…':recording?'Stop & Save WAV':'Start recording')),
       error&&h('p',{role:'alert'},error),
       take&&h('a',{className:'last-take',href:take.url,download:take.name},'Download again · '+take.name),
       h('details',{className:'presets'},h('summary',null,'Sound presets ('+presets.length+')'),
       h('button',{className:'save-preset',onClick:save,disabled:recording},'Save settings in browser'),
       presets.length>0&&h('div',{className:'saved-list','aria-live':'polite'},
         presets.map((p,i)=>h('div',{className:'preset',key:i},
           h('span',null,p.name),
           h('button',{onClick:()=>{setState(structuredClone(p.state));close();}},'Load'),
           h('button',{onClick:()=>setPresets(s=>s.filter((_,j)=>j!==i)),'aria-label':'Delete '+p.name},'×')))),
       ),extra)));
 return h('div',{className:'viewport',ref:viewport,style:{width:'100%',aspectRatio:'1440 / 1100',overflow:'hidden'}},h('main',{className:'stage',style:{transform:'scale(var(--stage-scale, 1))'}},...all.flatMap((file,i)=>[h('div',{key:`strip-${file.id}`,className:'strip',style:{top:file.top+80,background:file.color,zIndex:i*3}}),h('button',{key:`tab-${file.id}`,className:'folder',style:{left:file.x,top:file.top,zIndex:i*3+1},onClick:()=>setActive(file.id),'aria-label':`${file.id} ${file.name}`,'aria-pressed':active===file.id},h('img',{src:asset(`folder-${file.id}.svg`),alt:''}))]),h('section',{className:`panel exact file-${active} ${f.dark?'dark':''}`,style:{top:panelTop,height:active==="26"?605:active==="02"?550:panelHeight,zIndex:index*3+2,'--paper':f.color},'aria-label':f.name},content),h('footer',{className:active==='13'?'footer':'footer shift'},h('img',{className:'footer-art',src:asset('footer.svg?v=2'),alt:'YOUR Files — Student Kurdysh Darina'}),active!=='13'&&h('img',{className:'footer-art credit',src:asset('footer.svg?v=2'),alt:''}),h('button',{className:'plus',title:'Settings and saved files',onClick:()=>setPresetOpen(true),'aria-label':'Settings and saved files'}),h('button',{className:'play',onClick:toggle,disabled:busy,'aria-label':playing?'Stop':'Play'},h('svg',{viewBox:'0 0 72 72'},playing?h('rect',{x:16,y:16,width:40,height:40,fill:'white'}):h('path',{d:'M24 7 59 36 24 65Z',fill:'white'}))),h('div',{className:'message',role:'status'},busy?'Loading audio…':message)),popup),recording&&!presetOpen&&h('button',{className:'rec-stop',onClick:stopRecording},time+' · Stop & Save WAV'));
}
createRoot(document.getElementById('root')).render(h(App));

