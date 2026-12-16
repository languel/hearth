// Prepare at most one reading ahead. Playback always follows the actual voice duration.
let worker,pending
function releaseVoice(){
 pending?.(null)
 worker?.terminate();worker=null
}
function synthesize(session,text){
 return new Promise(resolve=>{
   if(!worker)worker=new Worker('voice-worker.js',{type:'module'})
   const deadline=setTimeout(()=>finish(null),150000)
   function finish(buffer){
     clearTimeout(deadline);pending=null
     if(!buffer){worker.terminate();worker=null;session.failed=true}
     resolve(buffer)
   }
   pending=finish
   worker.onerror=()=>finish(null)
   worker.onmessage=({data})=>{
     if(data.error)return finish(null)
     if(data.progress!==undefined){
       $('status').textContent=data.progress<100?'Loading Kokoro · '+data.progress+'%':'Preparing voice on this device…'
       return
     }
     const audio=ctx.createBuffer(1,data.samples.length,24000)
     audio.copyToChannel(data.samples,0)
     $('status').textContent='Kokoro · WebGPU'
     finish(audio)
   }
   worker.postMessage({voice:session.mode,text})
 })
}
function prepare(session,e){
 if(session.failed){session.audio=null;return}
 if(!e||session.next===e)return
 session.next=e
 if(session.mode==='auto'&&session.story>=0){
   session.audio=fetch('audio/'+session.story+'-'+e.i+'.mp3',{signal:session.abort.signal})
     .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
     .then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null)
 }else if(['bf_emma','am_michael'].includes(session.mode)){
   $('status').textContent='Starting Kokoro · checking WebGPU…'
   session.audio=synthesize(session,e.text).catch(()=>{session.failed=true;return null})
 }else session.audio=null
}
async function narrate(session,e,advance){
 const audio=await session.audio
 if(active!==session)return
 if(audio){
   const source=session.source=ctx.createBufferSource()
   source.buffer=audio
   source.connect(ctx.destination)
   source.onended=()=>{session.source=null;advance()}
   source.start()
   return
 }
 if(session.failed||session.audio)$('status').textContent='Kokoro unavailable. Using your device voice.'
 const timed=()=>{
   $('status').textContent='Voice unavailable. Continuing with timed reading.'
   clearTimeout(timer);timer=setTimeout(advance,e.duration*1000)
 }
 if(!window.speechSynthesis)return timed()
 const u=session.speech=new SpeechSynthesisUtterance(e.text)
 u.lang='en-US';u.rate=.93
 u.onend=advance
 u.onerror=()=>{if(active===session)timed()}
 timer=setTimeout(()=>{u.onend=u.onerror=null;window.speechSynthesis.cancel();advance()},e.duration*3000+4000)
 window.speechSynthesis.speak(u)
}
