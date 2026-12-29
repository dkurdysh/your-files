import * as Tone from 'tone';
import {eventsAt,hz} from './model.js';
const db=v=>v<=0?-90:20*Math.log10(v/100);
const ramp=(signal,value)=>signal.rampTo(value,.05);
export class AudioEngine {
 constructor(onStep){this.onStep=onStep;this.ready=false;this.running=false;this.sequenceId=null;this.n=0;}
 async prepare(){await Tone.start();if(!this.ready)await this.init();}
 async start(s){await this.prepare();this.apply(s);this.n=0;this.running=true;Tone.Transport.stop();Tone.Transport.position=0;this.sequenceId=Tone.Transport.scheduleRepeat(t=>this.tick(t),'16n');this.gate.gain.rampTo(.75,.025);Tone.Transport.start('+0.05');}
 async init(){
  this.gate=new Tone.Gain(0);this.limiter=new Tone.Limiter(-2);this.scope=new Tone.Waveform(512);this.gate.chain(this.limiter,Tone.Destination);this.limiter.connect(this.scope);
  this.masterFilter=new Tone.Filter(16000,'lowpass');this.masterDist=new Tone.Distortion(.05);this.masterDelay=new Tone.FeedbackDelay('8n.',.2);this.masterDist.wet.value=.15;this.masterDelay.wet.value=.1;this.masterFilter.chain(this.masterDist,this.masterDelay,this.gate);
  this.channels=[-.18,.23,0,-.12].map(pan=>new Tone.Channel({volume:-10,pan}).connect(this.masterFilter));
  this.bass=new Tone.Synth({oscillator:{type:'sawtooth'},envelope:{attack:.008,decay:.12,sustain:.55,release:.075}});this.bassFilter=new Tone.Filter(500,'lowpass');this.bassDrive=new Tone.Distortion(.15);this.bassDrive.wet.value=.25;this.bassGain=new Tone.Gain(.55);this.bass.chain(this.bassFilter,this.bassDrive,this.bassGain,this.channels[0]);
  this.lead=new Tone.PolySynth(Tone.Synth,{oscillator:{type:'triangle'},envelope:{attack:.012,decay:.15,sustain:.35,release:.35}});this.leadFilter=new Tone.Filter(4900,'lowpass');this.leadDelay=new Tone.FeedbackDelay('8n.',.24);this.leadDelay.wet.value=.24;this.leadVerb=new Tone.Reverb({decay:1.8,wet:.16});this.leadGain=new Tone.Gain(.42);this.lead.chain(this.leadFilter,this.leadDelay,this.leadVerb,this.leadGain,this.channels[1]);
  this.pad=new Tone.PolySynth(Tone.Synth,{oscillator:{type:'triangle'},envelope:{attack:.3,decay:.3,sustain:.65,release:.7}});this.padFilter=new Tone.Filter(1200,'lowpass');this.padVerb=new Tone.Reverb({decay:3.8,wet:.38});this.padGain=new Tone.Gain(.24);this.pad.chain(this.padFilter,this.padVerb,this.padGain,this.channels[3]);
  this.drumDrive=new Tone.Distortion(.12);this.drumDrive.wet.value=.15;this.drumDrive.connect(this.channels[2]);this.kick=new Tone.MembraneSynth({pitchDecay:.045,octaves:5,oscillator:{type:'sine'},envelope:{attack:.002,decay:.23,sustain:0,release:.06}}).connect(this.drumDrive);this.kick.volume.value=-7;
  this.clap=new Tone.NoiseSynth({noise:{type:'white'},envelope:{attack:.002,decay:.13,sustain:0,release:.035}});this.clapFilter=new Tone.Filter(1700,'bandpass');this.clap.chain(this.clapFilter,this.drumDrive);this.clap.volume.value=-18;
  this.hat=new Tone.NoiseSynth({noise:{type:'white'},envelope:{attack:.001,decay:.05,sustain:0,release:.02}});this.hatFilter=new Tone.Filter(8000,'highpass');this.hat.chain(this.hatFilter,this.drumDrive);this.hat.volume.value=-23;
  await Promise.all([this.leadVerb.ready,this.padVerb.ready]);this.ready=true;
 }
 apply(s){this.state=s;if(!this.ready)return;Tone.Transport.bpm.value=s.bpm;Tone.Transport.swing=s.swing/100*.65;Tone.Transport.swingSubdivision='16n';ramp(this.bassFilter.frequency,100*65**(s.cutoff/100));ramp(this.bassGain.gain,s.bass/100*.65);ramp(this.leadGain.gain,s.lead/100*.52);this.lead.set({envelope:{release:.05+s.release*.009},detune:s.detune*.6});
  const wave=w=>w==='square'?{type:'pulse',width:Math.max(-.9,Math.min(.9,(s.pulse-50)/50))}:{type:w};
  const sig=JSON.stringify([s.waves,s.pulse]);if(sig!==this.waveSig){this.bass.set({oscillator:wave(s.waves[0])});this.lead.set({oscillator:wave(s.waves[1])});this.waveSig=sig;}
  ramp(this.padFilter.frequency,230*27**(s.texture/100));ramp(this.padVerb.wet,s.reverb/100*.85);ramp(this.padGain.gain,.08+s.depth/100*.32);this.channels.forEach((c,i)=>{c.mute=s.mute[i];ramp(c.volume,db(s.mix[i])-5);});ramp(this.masterFilter.frequency,160*125**(s.filter/100));ramp(this.masterDelay.wet,s.delay/100*.65);ramp(this.masterDelay.feedback,s.feedback/100*.72);this.masterDist.distortion=s.distortion/100;this.masterDist.wet.value=s.distortion/100*.8;this.drumDrive.distortion=s.drive/100;this.drumDrive.wet.value=s.drive/100*.8;
 }
 tick(t){if(!this.running)return;const s=this.state,e=eventsAt(this.n++%64),dt=60/s.bpm/4;if(e.bass!==null)this.bass.triggerAttackRelease(hz(e.bass),dt*.68,t,.76);if(e.lead!==null)this.lead.triggerAttackRelease(hz(e.lead),dt*(e.step===6?1.4:.75),t,.58);if(e.pad)this.pad.triggerAttackRelease(e.pad.map(hz),dt*14,t,.26);if(s.pattern[0][e.step])this.kick.triggerAttackRelease('C1','8n',t,.83);if(s.pattern[1][e.step])this.clap.triggerAttackRelease('16n',t,.65);if(s.pattern[2][e.step])this.hat.triggerAttackRelease('32n',t,.45);Tone.Draw.schedule(()=>{if(this.running)this.onStep(e.step)},t);}
 stop(){this.running=false;if(!this.ready)return;this.gate.gain.rampTo(0,.02);Tone.Transport.stop();if(this.sequenceId!==null){Tone.Transport.clear(this.sequenceId);this.sequenceId=null;}this.bass.triggerRelease();this.lead.releaseAll();this.pad.releaseAll();this.onStep(-1);}
 samples(){return this.ready?this.scope.getValue():null;}
}

