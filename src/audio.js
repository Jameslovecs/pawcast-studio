// Original procedural music. No recordings, licensed tracks, or external requests.
export function soundtrack(project){
 const rate=48000;const buffer=new AudioBuffer({numberOfChannels:2,length:rate*project.duration,sampleRate:rate});const l=buffer.getChannelData(0),r=buffer.getChannelData(1);if(project.music==='none')return buffer;
 function note(start,hz,duration,amp,pan=0){const first=Math.floor(start*rate),len=Math.min(Math.floor(duration*rate),l.length-first);for(let j=0;j<len;j++){const t=j/rate;const env=Math.min(t/.008,1)*Math.exp(-t*5/duration);const wave=(Math.sin(2*Math.PI*hz*t)+.24*Math.sin(2*Math.PI*hz*2*t)+.07*Math.sin(2*Math.PI*hz*3*t))*amp*env;l[first+j]+=wave*(1-pan*.4);r[first+j]+=wave*(1+pan*.4);}}
 const playful=project.music==='mischief',step=playful?.25:.4;const notes=playful?[72,76,79,83,79,76,74,71]:[60,64,67,71,67,64,62,67];const midi=n=>440*2**((n-69)/12);
 for(let i=0;i*step<project.duration;i++){note(i*step,midi(notes[i%notes.length]),.62,playful?.068:.078,Math.sin(i)*.5);if(i%4===0)note(i*step,midi(notes[Math.floor(i/8)%4]-24),1.1,.095,-.2);}
 for(let shot=0;shot<4;shot++)note(shot*project.duration/4+.06,midi(shot===2?86:79),.2,.045,.1);
 for(let i=0;i<l.length;i++){const fade=Math.min(1,i/rate/.2,(l.length-i)/rate/.5);l[i]=Math.tanh(l[i])*fade;r[i]=Math.tanh(r[i])*fade;}return buffer;
}
export class AudioPreview{
 stop(){if(this.source){try{this.source.stop()}catch{}this.source=null;}}
 async play(project,offset){this.stop();if(project.music==='none')return;if(!this.ctx)this.ctx=new AudioContext();await this.ctx.resume();const source=this.ctx.createBufferSource();source.buffer=soundtrack(project);const gain=this.ctx.createGain();gain.gain.value=.7;source.connect(gain).connect(this.ctx.destination);source.start(0,Math.max(0,Math.min(offset,project.duration-.01)));this.source=source;}
}
