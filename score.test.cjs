const {test}=require('node:test')
const assert=require('node:assert/strict')
const {compose}=require('./public/compose')
const text='A lion slept. A mouse ran! Who saw the lion?\n\nThe mouse came home.'
test('text, scenes and opening return',()=>{
 const a=compose(text,'dialogue','lion,mouse')
 assert.deepEqual(a.map(x=>x.phase),['Overture','Reading','Answer','Reading','Answer','Reading','Answer','Bridge','Reading','Coda'])
 assert.equal(a[7].theme,'mouse')
 assert.equal(a.at(-1).theme,'lion')
 assert.equal(a[6].notes.at(-1)[0],74)
 assert.deepEqual(a,compose(text,'dialogue','lion,mouse'))
})
test('sparser form retains reading and questions',()=>{
 const a=compose(text,'spare')
 assert.equal(a.filter(e=>e.phase==='Reading').length,4)
 assert.equal(a.filter(e=>e.phase==='Answer').length,1)
 assert.deepEqual(compose('  '),[])
})
test('renderable pitch, order, dynamics and duration',()=>{
 for(const cue of compose(text)){
   let last=0
   for(const [pitch,start,length,v] of cue.notes){
     assert(pitch>=57&&pitch<=84&&length>0&&v>0&&v<128)
     assert(start>=last&&start+length<=cue.duration)
     last=start+length
   }
 }
})

test('each library reading has a bundled narration clip',()=>{
 const fs=require('node:fs')
 const library=JSON.parse(fs.readFileSync('public/stories.js','utf8').split('const library=')[1])
 for(const [id,story] of library.entries()){
   const score=compose(story.text,'dialogue',story.motifs)
   for(const e of score.filter(e=>e.phase==='Reading')){
     assert(fs.statSync('public/audio/'+id+'-'+e.i+'.mp3').size>1024)
   }
 }
})
test('percussion leaves narration and questions open and follows the bridge',()=>{
 const cues=compose('The storm! Who came?\n\nA storm!')
 for(const e of cues){
   if(e.phase==='Reading'||e.text.includes('?'))assert.deepEqual(e.strokes,[])
   assert(e.strokes.length<=2)
   for(const [,t] of e.strokes)assert(t>=0&&t<e.duration)
 }
 const bridge=cues.find(e=>e.phase==='Bridge')
 assert.deepEqual(bridge.strokes.map(s=>s[0]),['doum','tek'])
 assert(bridge.breath[1][1]>bridge.breath[0][1])
})
test('rendered drum is audible, bounded, and independently mutable',()=>{
 const fs=require('node:fs')
 const {Duo}=Function(fs.readFileSync('public/duo.js','utf8')+';return Folk')()
 const cue=compose(text)[0]
 function render(percussion,strokes){
   const model=new Duo(48000)
   model.cue({percussion})
   model.cue({...cue,strokes})
   const l=new Float32Array(24000)
   model.render(l,l.slice())
   return l
 }
 const muted=render(false,cue.strokes)
 assert.deepEqual(muted,render(true,[]))
 const mix=render(true,cue.strokes)
 assert(mix.every(x=>Math.abs(x)<1))
 assert(mix.some((x,i)=>Math.abs(x-muted[i])>.01))
})
