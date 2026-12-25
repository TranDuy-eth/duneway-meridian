// Procedural Web Audio desert wind, sail flutter, surge shimmer & chimes.
export function createDesertAudio() {
  return initAudio();
}
export function updateDesertAudio(audio, speed, inVehicle, muted, inTailwind = false) {
  return modulateAudio(audio, speed, inVehicle, muted, inTailwind);
}
export function playDiscoveryChime(audio, isMajor) {
  return triggerChime(audio, isMajor);
}

function initAudio(){
  const ctx=typeof AudioContext!=='undefined'?new AudioContext():null;
  if(!ctx)return{ctx:null,ready:false};
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=buf.getChannelData(0);
  let last=0;for(let i=0;i<d.length;i++){last=(last+.03*(Math.random()*2-1))/1.03;d[i]=last*2.8;}
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=340;filter.Q.value=.85;
  const gain=ctx.createGain();gain.gain.value=0;
  src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();
  const lfo=ctx.createOscillator();lfo.frequency.value=3.2;
  const lfoGain=ctx.createGain();lfoGain.gain.value=0;
  lfo.connect(lfoGain);lfoGain.connect(filter.frequency);lfo.start();
  const surgeOsc=ctx.createOscillator();surgeOsc.type='sine';surgeOsc.frequency.value=587.33;
  const surgeGain=ctx.createGain();surgeGain.gain.value=0;
  surgeOsc.connect(surgeGain);surgeGain.connect(ctx.destination);surgeOsc.start();
  return{ctx,filter,gain,lfo,lfoGain,surgeOsc,surgeGain,ready:true};
}

function modulateAudio(a,speed,inV,muted,inTw){
  if(!a||!a.ready||!a.ctx||a.ctx.state==='suspended')return;
  const now=a.ctx.currentTime,s=Math.abs(speed||0);
  a.gain.gain.setTargetAtTime(muted?0:Math.min(.28,.04+(s/45)*(inV?.18:.08)+(inTw?.05:0)),now,.15);
  a.filter.frequency.setTargetAtTime(260+s*(inV?18:8)+(inTw?240:0),now,.15);
  if(a.lfoGain){a.lfoGain.gain.setTargetAtTime(muted||!inV?0:Math.min(85,s*1.9+(inTw?28:0)),now,.2);a.lfo.frequency.setTargetAtTime(2.6+s*.12,now,.2);}
  if(a.surgeGain){a.surgeGain.gain.setTargetAtTime(muted||!inV||!inTw?0:Math.min(.028,.012+s*.00035),now,.25);a.surgeOsc.frequency.setTargetAtTime(523.25+s*2.4,now,.2);}
}

function triggerChime(a,major){
  if(!a||!a.ready||a.ctx.state!=='running')return;
  const notes=major?[293.66,369.99,440,587.33,739.99]:[392,493.88,587.33],now=a.ctx.currentTime;
  notes.forEach((f,i)=>{
    const o=a.ctx.createOscillator(),g=a.ctx.createGain();
    o.type=major?'triangle':'sine';o.frequency.setValueAtTime(f,now+i*.09);
    g.gain.setValueAtTime(.001,now+i*.09);g.gain.exponentialRampToValueAtTime(major?.14:.09,now+i*.09+.04);
    g.gain.exponentialRampToValueAtTime(.001,now+i*.09+(major?1.8:.95));
    o.connect(g);g.connect(a.ctx.destination);o.start(now+i*.09);o.stop(now+i*.09+2);
  });
}
