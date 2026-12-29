import moduleUrl from './capture.js?url&no-inline';

function wav(parts, bytes, sampleRate) {
  if (!bytes) throw Error('Empty recording');
  const header = new DataView(new ArrayBuffer(44));
  const tag = (i, s) => [...s].forEach((ch,j)=>header.setUint8(i+j,ch.charCodeAt(0)));
  const u32 = (i,n) => header.setUint32(i,n,true);
  const u16 = (i,n) => header.setUint16(i,n,true);
  tag(0,'RIFF'); u32(4,bytes+36); tag(8,'WAVEfmt ');
  u32(16,16); u16(20,1); u16(22,2);
  u32(24,sampleRate); u32(28,sampleRate*4); u16(32,4); u16(34,16);
  tag(36,'data'); u32(40,bytes);
  return new Blob([header,...parts],{type:'audio/wav'});
}

const installed = new WeakSet();
export async function capture(source, onFailure) {
  const context = source.context;
  if (!installed.has(context)) {
    await context.rawContext.audioWorklet.addModule(moduleUrl);
    installed.add(context);
  }
  const node = context.createAudioWorkletNode('your-files-stereo',{
    channelCount:2, channelCountMode:'explicit', outputChannelCount:[2]
  });
  const parts=[];
  let bytes=0, finish, timeout;
  function dispose() {
    clearTimeout(timeout);
    node.port.close();
    source.disconnect(node);
    node.disconnect();
  }
  function fail() {
    dispose();
    onFailure();
    finish?.(null);
  }
  node.onprocessorerror=fail;
  node.port.onmessage=({data})=>{
    if(data===null){
      dispose();
      try { finish(wav(parts,bytes,context.sampleRate)); }
      catch { onFailure(); finish(null); }
    } else {
      bytes+=data.byteLength;
      parts.push(new Blob([data]));
    }
  };
  source.connect(node);
  node.connect(context.rawContext.destination);
  return {
    stop:()=>new Promise(resolve=>{
      finish=resolve;
      timeout=setTimeout(fail,5000);
      node.port.postMessage('stop');
    }),
    elapsed:()=>bytes/(context.sampleRate*4)
  };
}
