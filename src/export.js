import { Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { dimensions, sceneAt } from './story.js';
import { soundtrack } from './audio.js';
export async function capabilities(){return {mp4:await canEncodeVideo('avc',{width:720,height:1280,bitrate:4e6}),aac:await canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:128000}),webm:await canEncodeVideo('vp9',{width:720,height:1280,bitrate:4e6}),opus:await canEncodeAudio('opus',{numberOfChannels:2,sampleRate:48000,bitrate:128000})};}
export async function exportVideo(renderer,project,{quality=720,format='mp4',onProgress=()=>{},signal}={}){
 const size=dimensions(project.ratio,quality);const codec=format==='mp4'?'avc':'vp9';const acodec=format==='mp4'?'aac':'opus';const bitrate=quality===1080?7e6:4e6;
 if(!await canEncodeVideo(codec,{...size,bitrate}))throw new Error(`${format.toUpperCase()} encoding is not supported at this size. Try 720p or another format in Chrome or Edge.`);
 const withAudio=project.music!=='none';if(withAudio&&!await canEncodeAudio(acodec,{numberOfChannels:2,sampleRate:48000,bitrate:128000}))throw new Error('This browser cannot encode the selected soundtrack. Try WebM, or choose “No soundtrack” in Look & sound.');
 const original={w:renderer.canvas.width,h:renderer.canvas.height};const output=new Output({format:format==='mp4'?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target:new BufferTarget()});let started=false;
 try{
  renderer.resize(size.width,size.height);const video=new CanvasSource(renderer.canvas,{codec,bitrate,hardwareAcceleration:'no-preference'});output.addVideoTrack(video,{frameRate:24});let audio;if(withAudio){audio=new AudioBufferSource({codec:acodec,bitrate:128000});output.addAudioTrack(audio);}
  await output.start();started=true;if(audio){await audio.add(soundtrack(project));audio.close();}
  const frames=project.duration*24;for(let i=0;i<frames;i++){if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');const time=i/24;const shot=sceneAt(project,time);await renderer.prepareMedia(shot.index,shot.local,signal);renderer.draw(project,time);await video.add(time,1/24);if(i%4===0){onProgress((i+1)/frames*.96,`Rendering frame ${i+1} of ${frames}`);await new Promise(r=>setTimeout(r,0));}}
  video.close();onProgress(.98,'Finishing your video…');await output.finalize();onProgress(1,'Your video is ready');return {blob:new Blob([output.target.buffer],{type:format==='mp4'?'video/mp4':'video/webm'}),extension:format,width:size.width,height:size.height};
 }catch(e){if(started)await output.cancel().catch(()=>{});throw e;}finally{renderer.resize(original.w,original.h);renderer.draw(project,0);}
}
