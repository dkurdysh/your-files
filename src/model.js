export const files = [
 {id:'22',name:'Sound Effects',x:120,y:80,color:'#010101',dark:true},
 {id:'26',name:'Rhythm Machine',x:571,y:107,color:'#f5be6c'},
 {id:'15',name:'Master Mix',x:980,y:160,color:'#c5c5c5'},
 {id:'51',name:'Ambient Layers',x:290,y:180,color:'#a4b0ac'},
 {id:'02',name:'Music Wave',x:760,y:240,color:'#010101',dark:true},
 {id:'13',name:'Music Synths',x:30,y:260,color:'#fdfdfd'}
];
export const defaults = {bass:72,cutoff:37,lead:53,release:36,detune:15,pulse:50,texture:40,reverb:38,depth:30,mix:[80,76,80,40],mute:[false,false,false,false],drive:12,swing:6,delay:18,feedback:30,distortion:5,filter:92,waves:['sawtooth','triangle'],bpm:124,pattern:[Array.from({length:16},(_,i)=>i%4===0),Array.from({length:16},(_,i)=>i%8===4),Array.from({length:16},(_,i)=>i%4===2||i===15)]};
export const resetKeys = {'13':['bass','lead','release'],'02':['waves','detune','pulse','cutoff'],'51':['texture','reverb','depth'],'15':['mix','mute'],'26':['pattern','drive','swing'],'22':['delay','feedback','distortion','filter']};
export const clamp=(n,a=0,b=100)=>Math.min(b,Math.max(a,n));
export function layout(active){ const index=files.findIndex(f=>f.id===active);if(index<0)throw Error('Unknown file');return files.map((f,i)=>({...f,top:index===5?f.y:i<=index?f.y-10:f.y+520})); }
export const roots=[29,37,32,39],chords=[[53,56,60,67],[49,53,56,65],[48,51,56,63],[51,55,58,65]],bassPattern=[0,null,0,0,null,12,null,0,0,null,0,7,null,0,12,null],leadSeq=[[null,65,null,null,68,null,72,null,null,70,null,68,null,null,63,null],[null,65,null,null,68,null,73,null,null,72,null,68,null,null,65,null],[null,63,null,null,68,null,72,null,null,75,null,72,null,null,68,null],[null,67,null,null,70,null,75,null,null,72,null,70,null,null,63,null]];
export const hz=m=>440*2**((m-69)/12);
export function eventsAt(n){const step=n%16,bar=Math.floor(n/16)%4;return {step,bar,bass:bassPattern[step]===null?null:roots[bar]+bassPattern[step],lead:leadSeq[bar][step],pad:step===0?chords[bar]:null};}
export function display(k,v){if(k==='cutoff')return Math.round(100*65**(v/100))+' Hz';if(k==='filter')return Math.round(160*125**(v/100))+' Hz';if(k==='release')return (0.05+v*.009).toFixed(2)+' s';if(k==='detune')return Math.round(v*.6)+' ct';return v+'%';}
