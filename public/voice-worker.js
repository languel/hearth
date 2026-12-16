// Keep model compilation and phonemization outside the UI and audio threads.
let model
async function load(){
 if(!await navigator.gpu?.requestAdapter())throw Error('WebGPU unavailable')
 const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js')
 return KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
   device:'webgpu',dtype:'fp32',
   progress_callback:e=>{
     if(e.status==='progress'&&e.file?.endsWith('.onnx'))postMessage({progress:Math.floor(e.progress)})
   }
 })
}
onmessage=async({data:{text,voice}})=>{
 try{
   model??=load()
   const tts=await model
   postMessage({progress:100})
   // Limit input length so a long sentence is not silently truncated.
   const chunks=text.match(/.{1,210}(?:\s+|$)|.{1,210}/gu)||[]
   const parts=[]
   for(const chunk of chunks){
     const result=await tts.generate(chunk,{voice,speed:.94})
     parts.push(result.audio)
   }
   const samples=new Float32Array(parts.reduce((n,p)=>n+p.length,0))
   let offset=0
   for(const p of parts){samples.set(p,offset);offset+=p.length}
   postMessage({samples},[samples.buffer])
 }catch(e){postMessage({error:e.message})}
}
