/* Dźwięki syntezowane w WebAudio (żadnych nagrań) i wzory wibracji */
"use strict";
const TONES={beep:"Krótki sygnał",bell:"Dzwonek",tada:"Wesołe trzy nuty",pop:"Pyknięcie",uwu:"uWu"};
const VIBS={short:["Krótka",[90]],double:["Podwójna",[80,70,80]],long:["Długa",[380]],heart:["Bicie serca",[60,90,170]]};
function synth(ctx,out,name,t){
  const note=(f,s,d,g,type="sine")=>{const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(.0001,t+s);a.gain.exponentialRampToValueAtTime(g,t+s+.008);a.gain.exponentialRampToValueAtTime(.0001,t+s+d);o.connect(a).connect(out);o.start(t+s);o.stop(t+s+d+.02);return o};
  if(name==="bell"){[[1,.42],[2.76,.2],[5.4,.1]].forEach(([m,g],i)=>note(880*m,0,1-.25*i,g));return 1}
  if(name==="tada"){[523.25,659.25,1046.5].forEach((f,i)=>note(f,i*.11,i===2?.4:.16,.42,"triangle"));return .65}
  if(name==="pop"){const o=note(900,0,.12,.8);o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(1100,t+.07);return .15}
  if(name==="uwu"){
    /* synteza formantowa: „głośnia” (piła) -> 3 formanty samogłoski „u”; w środku „w” = niższe formanty i ściszenie */
    const D=.74,src=ctx.createOscillator(),vib=ctx.createOscillator(),vg=ctx.createGain(),env=ctx.createGain(),mix=ctx.createGain(),tilt=ctx.createBiquadFilter();
    src.type="sawtooth";const f=src.frequency;f.setValueAtTime(390,t);f.linearRampToValueAtTime(470,t+.16);f.linearRampToValueAtTime(400,t+.27);f.linearRampToValueAtTime(610,t+.44);f.linearRampToValueAtTime(500,t+D);
    vib.frequency.value=6.5;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+.38);vg.gain.linearRampToValueAtTime(14,t+.5);vib.connect(vg).connect(f);
    tilt.type="lowpass";tilt.frequency.value=2600;tilt.Q.value=.4;src.connect(tilt);
    [[470,330,6,1],[980,680,9,.55],[2900,2500,11,.12]].forEach(([u,w,q,g])=>{const b=ctx.createBiquadFilter(),a=ctx.createGain();b.type="bandpass";b.Q.value=q;a.gain.value=g;const F=b.frequency;
      F.setValueAtTime(u,t);F.setValueAtTime(u,t+.17);F.linearRampToValueAtTime(w,t+.25);F.linearRampToValueAtTime(w,t+.29);F.linearRampToValueAtTime(u*1.06,t+.4);tilt.connect(b).connect(a).connect(mix)});
    const n=ctx.createBufferSource(),nb=ctx.createBuffer(1,ctx.sampleRate*D|0,ctx.sampleRate),nd=nb.getChannelData(0),nf=ctx.createBiquadFilter(),ng=ctx.createGain();for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;n.buffer=nb;nf.type="bandpass";nf.frequency.value=1100;nf.Q.value=2;ng.gain.value=.035;n.connect(nf).connect(ng).connect(mix);
    const g=env.gain;g.setValueAtTime(.0001,t);g.linearRampToValueAtTime(.8,t+.045);g.setValueAtTime(.8,t+.17);g.linearRampToValueAtTime(.24,t+.26);g.linearRampToValueAtTime(.24,t+.285);g.linearRampToValueAtTime(1,t+.38);g.setValueAtTime(1,t+.52);g.linearRampToValueAtTime(.0001,t+D);
    mix.connect(env).connect(out);src.start(t);vib.start(t);n.start(t);src.stop(t+D+.02);vib.stop(t+D+.02);return D+.05}
  note(1320,0,.17,.55,"triangle");return .2;
}
let AC=null;
function audio(){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;if(!AC)AC=new C();if(AC.state==="suspended")AC.resume();return AC}
let idleT=0;
function playTone(name,vol){try{const c=audio();if(!c)return;const g=c.createGain();g.gain.value=(vol/100)**1.5*.9;g.connect(c.destination);const d=synth(c,g,name,c.currentTime+.02);clearTimeout(idleT);idleT=setTimeout(()=>{g.disconnect();if(AC&&AC.state==="running")AC.suspend()},d*1000+1500)}catch(e){}}
function buzz(p){try{return navigator.vibrate?navigator.vibrate(VIBS[p][1]):false}catch(e){return false}}
