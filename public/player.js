let duo,loading
async function ensemble(ctx){
 const code=await (await fetch("duo.js")).text()
 if(ctx.audioWorklet){
   loading??=(async()=>{
     const url=URL.createObjectURL(new Blob([code,`
       registerProcessor('hearth-duo',class extends AudioWorkletProcessor{
         constructor(){super();this.duo=new Folk.Duo(sampleRate);this.port.onmessage=e=>this.duo.cue(e.data)}
         process(_,outputs){this.duo.render(...outputs[0]);return true}
       })`],{type:'text/javascript'}))
     try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
   })()
   await loading
   const node=new AudioWorkletNode(ctx,'hearth-duo',{numberOfInputs:0,outputChannelCount:[2]})
   node.cue=data=>node.port.postMessage(data)
   return node
 }
 // Local previews without AudioWorklet use the same DSP on the main thread.
 const model=new Folk.Duo(ctx.sampleRate)
 const node=ctx.createScriptProcessor(2048,0,2)
 node.onaudioprocess=({outputBuffer:b})=>model.render(b.getChannelData(0),b.getChannelData(1))
 node.cue=data=>model.cue(data)
 return node
}
const $=id=>document.getElementById(id)
const canvas=$('sky'),g=canvas.getContext('2d')
function landscape(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 canvas.width=w*2;canvas.height=h*2;g.scale(2,2)
 let seed=15
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 let gradient=g.createLinearGradient(0,0,0,h)
 ;['#19243f','#524664','#cc7965','#ffc486'].forEach((c,i)=>gradient.addColorStop(i/3,c))
 g.fillStyle=gradient;g.fillRect(0,0,w,h)
 g.fillStyle='#ffe1ac'
 for(let i=0;i<160;i++)g.fillRect(rand()*w,rand()*h*.66,rand()*2,1.4)
 g.shadowColor='#ffbb71';g.shadowBlur=35;g.beginPath();g.arc(.82*w,h*.39,Math.min(42,w*.095),0,7);g.fill();g.shadowBlur=0
 for(let j=0;j<4;j++){
 g.fillStyle=['#795267','#493f58','#302f45','#1b202d'][j]
 for(let x=0;x<w;x++){
 let y=h*(.67+.091*j+.062*Math.sin(9*x/w+j*2)+.031*Math.cos(x/36+j)+.009*Math.sin(x/8))+rand()*2
 g.fillRect(x,y,1.2,h)
 if(j>1&&rand()<.22){
 let s=(.2+rand())*(j===3?60:22)*(1.2-.8*Math.sin(x/w*Math.PI))
 for(let k=0;k<5;k++){let a=y-s+k*s*.15,b=s*(.075+k*.019)
 g.beginPath();g.moveTo(x,a);g.lineTo(x-b,a+s*.46);g.lineTo(x+b,a+s*.46);g.fill()}
 }
 }}
}
onresize=landscape;landscape()

let ctx,events,pos=0,active,timer,book
function storyId(){return library.findIndex(s=>s.text===book)}
function voiceInfo(){
 const mode=$('voice').value
 const entry=library[storyId()]
 $('play').textContent=mode==='off'?'▶ Play music':'▶︎ Tell the story'
 $('voiceHelp').textContent=mode==='off'?'Instrumental score with timed reading.':
 mode==='auto'&&entry?'Kokoro · '+(storyId()?'Michael':'Emma')+' · Ready to listen':
 mode==='auto'||mode==='device'?'Device speech may process text online.':
 'Live Kokoro · First download about 330 MB. Use Wi-Fi. Falls back to device speech if needed.'
}
function choose(i){
 $('story').value=library[i].text
 $('names').value=library[i].motifs
 build()
}
$('lion').onclick=()=>choose(0)
$('sea').onclick=()=>choose(1)
$('voice').onchange=()=>{halt();voiceInfo();$('status').textContent=''}

function drumLabel(e){
 return $('drums').checked&&e.strokes.length?' · '+e.strokes.map(s=>s[0]).join(' '):''
}
$('drums').onchange=()=>{
 active?.node?.cue({percussion:$('drums').checked})
 events.forEach((e,i)=>$('score').children[i].querySelector('em').textContent=label(e))
 highlight()
}
function label(e){return e.phase+' · '+e.duration.toFixed(1)+'s'+drumLabel(e)}
function highlight(){
 const e=events[pos]
 $('phase').textContent=e.phase+' · '+(pos+1)+' / '+events.length
 $('passage').textContent=e.text
 $('meta').textContent=e.theme+'  ·  '+e.bpm+' BPM  ·  '+(e.notes.length?'Gadulka':'Gaida drone')+drumLabel(e)
 for(const list of [$('arc'),$('score')]){
   list.querySelector('.active')?.classList.remove('active')
   list.children[pos].classList.add('active')
 }
}
function build(){
 if(!$('story').value.trim())return $('status').textContent='Add some text first.'
 halt()
 book=$('story').value
 events=compose(book,$('form').value,$('names').value)
 $('name').textContent=library[storyId()]?.title||'Your story'
 ;['lion','sea'].forEach((id,i)=>$(id).setAttribute('aria-pressed',i===storyId()))
 voiceInfo()
 $('description').textContent=$('form').value==='dialogue'?'The fiddle answers between sentences and leads each change of scene.':'More room for the voice. The fiddle enters at questions and scene changes.'
 $('total').textContent=events.length+' cues · ~'+Math.round(events.reduce((n,e)=>n+e.duration,0))+' sec'
 $('arc').replaceChildren();$('score').replaceChildren()
 events.forEach((e,i)=>{
   const bar=document.createElement('i'),btn=document.createElement('button')
   bar.style.height=(e.notes.length?35+e.mood*12:12)+'px'
   bar.style.flexGrow=e.duration
   if(!e.notes.length)bar.className=btn.className='read'
   $('arc').append(bar)
   const points=e.notes.map(([p,t])=>[4+t/e.duration*80,38-(p-67)*2])
   btn.innerHTML='<small>'+(i+1)+'</small><span><em></em><span></span></span><svg viewBox="0 0 86 44" aria-hidden="true"><polyline stroke="#ecb686" fill="none" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+points.map(([x,y])=>'<circle fill="#ffc28f" r="3" cx="'+x+'" cy="'+y+'"/>').join('')+'</svg>'
   btn.querySelector('em').textContent=label(e)
   btn.querySelector('span span').textContent=e.notes.length?e.theme:e.text
   btn.onclick=()=>{halt();pos=i;highlight();start(true)}
   $('score').append(btn)
 })
 pos=0;highlight();$('editor').open=false;$('status').textContent=''
}
function halt(){
 clearTimeout(timer)
 const old=active;active=null
 old?.abort.abort()
 if(pending)releaseVoice()
 if(old?.source){old.source.onended=null;old.source.stop()}
 if(old?.speech){old.speech.onend=old.speech.onerror=null;window.speechSynthesis.cancel()}
 $('status').textContent=''
 if(old?.node){
   old.gain.gain.setTargetAtTime(0,ctx.currentTime,.03)
   setTimeout(()=>{old.node.disconnect();old.gain.disconnect()},180)
 }
 voiceInfo()
}
async function start(single=false){
 const session=active={abort:new AbortController(),story:storyId(),mode:$('voice').value};$('play').textContent='■ Stop'
 try{
   ctx??=new AudioContext()
   await ctx.resume()
   const node=await ensemble(ctx)
   if(active!==session){node.disconnect();return}
   session.node=node;session.gain=ctx.createGain()
   node.cue({percussion:$('drums').checked})
   node.connect(session.gain).connect(ctx.destination)
   function next(){
     if(active!==session)return
     highlight()
     const e=events[pos],reading=!e.notes.length
     node.cue(reading?{under:true,breath:e.breath}:e)
     let done=false
     function advance(){
       if(done||active!==session)return
       done=true;clearTimeout(timer)
       if(single||pos===events.length-1){halt();if(!single){pos=0;highlight()}return}
       pos++;next()
     }
     if(session.mode!=='off'){
       const upcoming=single?reading&&e:events.slice(pos).find(x=>!x.notes.length)
       prepare(session,upcoming)
       if(reading){narrate(session,e,advance);return}
     }
     timer=setTimeout(advance,e.duration*1000)
   }
   next()
 }catch(error){if(active===session){halt();$('status').textContent=error.message}}
}
$('play').onclick=()=>active?halt():start()
$('restart').onclick=()=>{halt();pos=0;highlight()}
$('edit').onclick=()=>{$('editor').open=true;$('story').focus()}
$('compose').onclick=build
$('restore').onclick=()=>choose(0)
$('form').onchange=build
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify($('drums').checked?events:events.map(e=>({...e,strokes:[]})),null,2)],{type:'application/json'}))
 a.download='hearth-score.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
build()
