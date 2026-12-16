const stop=new Set('the and but one was were who his her him she they their them into you may day did had has have with for from then that this there out when what how could would should shall will came said went all are not its our your now down over upon very just some about through only more than again until where'.split(' '))
const words=s=>s.toLowerCase().match(/[a-z]{3,}/g)||[]
function split(s){
 return s.trim().split(/\n\s*\n/).flatMap((p,i)=>Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(p.trim()),({segment},j)=>({text:segment.trim(),scene:i>0&&!j}))).filter(x=>x.text)
}
function score(lines){
 const freq=new Map(),bank=new Map()
 for(const l of lines)for(const w of new Set(words(l.text)))if(!stop.has(w))freq.set(w,(freq.get(w)||0)+1)
 let last
 return lines.map(l=>{
 if(l.cue){for(const m of l.cue.cast)bank.set(m.name,m);return last=l.cue}
 const urgent=/!|\b(roar|cry|fear|fire|danger|ran|fought|storm|caught|net|death|dark|war)\b/i.test(l.text)
 const soft=/\b(softly|whispered|sleep|asleep|quiet|peace|free|home|still)\b/i.test(l.text)
 const cast=[]
 for(const name of new Set(words(l.text))){
 if(!(freq.get(name)>1||bank.has(name)||new RegExp('\\b'+name[0].toUpperCase()+name.slice(1)+'\\b').test(l.text.replace(/^[^a-z]*[a-z]+/i,''))&&!stop.has(name)))continue
 if(!bank.has(name)){
 const n=bank.size
 bank.set(name,{name,steps:[0,1+n%4, [2,0,4,1,3][n%5]],oct:n%2})
 }
 cast.push(bank.get(name))
 if(cast.length===2)break
 }
 const mood=urgent?1:soft?-1:/\?/.test(l.text)?1:0
 return last={cast,theme:cast[0]||last?.theme||{name:'Prelude',steps:[0,2,1],oct:0},bpm:mood===1?94:mood===-1?60:72,mood}
 })
}
function reply(phase,c,s){
 const end=phase==='Coda',answer=phase==='Answer'
 const m=c.theme,scale=[0,3,5,7,10,12,15],base=67
 const pitch=k=>base+scale[m.steps[k]+2*m.oct]
 const pace=72/c.bpm
 const weight=65+10*c.mood
 const rise=answer&&s.includes('?')
 const notes=[]
 let t=.24
 function bow(note,seconds,v){
   notes.push([note,t,seconds*pace,v])
   t+=seconds*pace+.024
 }
 bow(pitch(0),.52,weight)
 if(answer)bow(pitch(1)+2,.105,weight-14)
 bow(pitch(1),.35,weight+8)
 bow(pitch(2),.72+Math.min(.48,s.length/180),weight)
 if(end||answer)bow(rise?74:67,end?1.6:.88,weight-10)
 return {notes,mood:c.mood,duration:t+.32}
}

function compose(text,form='dialogue',names=''){
 const lines=split(text)
 if(!lines.length)return []
 const themes=score(lines)
 const custom=names.toLowerCase().split(',').map(n=>n.trim()).filter(Boolean).map((name,i)=>({name,steps:[0,1+i%4,[2,0,4,1,3][i%5]],oct:i%2}))
 let focus
 const result=[]
 function add(phase,i,variation=0){
   const c=themes[i],s=lines[i].text
   const phrase=reply(phase,c,s)
   if(phase==='Bridge'||variation%2===1){
     // Echo the identifying opening interval, then extend the third note.
     const third=phrase.notes[phase==='Answer'?3:2]
     third[2]*=1.25
     for(const note of phrase.notes.slice(phrase.notes.indexOf(third)+1))note[1]+=.25*third[2]/1.25
     phrase.duration+=third[2]/5
   }
   result.push({phase,i,text:s,theme:c.theme.name,bpm:c.bpm,variation,...phrase})
 }
 const counts=new Map()
 for(const [i,l] of lines.entries()){
   focus=custom.find(m=>l.text.toLowerCase().includes(m.name))||focus
   if(focus)themes[i].theme=focus
 }
 add('Overture',0)
 lines.forEach((line,i)=>{
   const c=themes[i],theme=c.theme.name
   if(line.scene)add('Bridge',i)
   result.push({phase:'Reading',i,text:line.text,theme,bpm:c.bpm,mood:c.mood,notes:[],duration:Math.max(2,line.text.split(/\s+/).length*.39)})
   if(i===lines.length-1)return
   if(form==='dialogue'&&(/[!?]/.test(line.text)||!lines[i+1].scene)||form==='spare'&&line.text.includes('?')){
     const v=counts.get(theme)||0
     add('Answer',i,v);counts.set(theme,v+1)
   }
 })
 add('Coda',0)
 let bridges=0
 for(const e of result){
   const {phase,notes,mood,duration}=e
   // Strike in the space before the bow, or echo its second note.
   const strokes=e.strokes=[]
   e.breath=phase==='Reading'?[[0,-9+3*mood]]:
     [[0,-3],[duration*.23,6+5*mood],[duration*.73,phase==='Coda'?-14:-5]]
   if(phase==='Overture'||phase==='Coda'){
     strokes.push(['doum',.09,phase==='Coda'?48:61])
   }else if(phase==='Bridge'){
     bridges++
     if(mood<0&&bridges%2===0)continue
     strokes.push(['doum',.085,56+9*mood])
     if(mood>0||bridges%3===0)strokes.push(['tek',notes[1][1]+.12,39])
   }else if(phase==='Answer'&&mood>0&&!e.text.includes('?')){
     strokes.push(['ka',notes[2][1]+.1,43])
   }
 }
 return result
}
if(typeof module!=='undefined')module.exports={compose}
