import {BowedCore} from './core/bowed.ts'
import {GaidaDroneCore} from './core/gaida-drone.ts'

import {TarabukaCore,TARABUKA_STROKES} from './core/tarabuka.ts'
import {CC_DYNAMICS} from './core/instrument.ts'

export class Duo {
  drum: TarabukaCore
  drumGain=0
  drumTarget=.36
  drone: GaidaDroneCore
  fiddle: BowedCore
  frame=0
  level=0
  target=.16
  melody=1
  busyUntil=0
  wanted=1
  left=new Float32Array(128)
  right=new Float32Array(128)
  constructor(readonly rate:number){
    this.drum=new TarabukaCore({sampleRate:rate})
    this.drone=new GaidaDroneCore({sampleRate:rate})
    this.fiddle=new BowedCore({sampleRate:rate,instrument:'gadulka'})
    this.drone.schedule({type:'noteOn',midi:43,velocity:66})
  }
  mood=0
  gesture={lift:0,tilt:0,brow:0}
  expression(){
    const {tilt,brow}=this.gesture
    this.fiddle.setParams({bowPressure:.32+.045*this.mood+.065*brow,bowPosition:.11-.02*this.mood,vibrato:9+4*this.mood+12*tilt})
  }
  cue({notes,mood=0,under,gesture,strokes=[],breath=[],percussion}){
    if(percussion!==undefined){
      this.drumTarget=percussion ? .36 : 0
      return
    }
    if(gesture){
      this.gesture=gesture
      this.expression()
      return
    }
    this.target=under ? .045 : .12
    this.wanted=under ? 0 : 1
    for(const [time,value] of breath){
      this.drone.schedule({type:'control',cc:CC_DYNAMICS,value},this.frame+time*this.rate)
    }
    for(const [stroke,time,velocity] of strokes){
      const midi=TARABUKA_STROKES.find(s=>s.id===stroke)?.key
      if(midi!==undefined)this.drum.schedule({type:'noteOn',midi,velocity},this.frame+time*this.rate)
    }
    if(!notes)return
    if(this.melody<.1||this.frame<this.busyUntil)this.fiddle=new BowedCore({sampleRate:this.rate,instrument:"gadulka"})
    this.mood=mood
    this.expression()
    for(const [midi,start,length,velocity] of notes){
      const at=this.frame+start*this.rate
      this.busyUntil=at+length*this.rate
      this.fiddle.schedule({type:'noteOn',midi,velocity},at)
      this.fiddle.schedule({type:'noteOff',midi},at+length*this.rate)
    }
  }
  render(l:Float32Array,r:Float32Array){
    if(l.length!==this.left.length){
      this.left=new Float32Array(l.length)
      this.right=new Float32Array(l.length)
    }
    this.drone.process(this.left,this.right,l.length)
    this.fiddle.process(l,r,l.length)
    for(let i=0;i<l.length;i++){
      this.level+=(this.target*(1+.65*this.gesture.lift)-this.level)/(this.rate*.14)
      this.melody+=(this.wanted-this.melody)/(this.rate*.045)
      l[i]=this.melody*.78*l[i]+this.level*this.left[i]
      r[i]=this.melody*.78*r[i]+this.level*this.right[i]
    }
    this.drum.process(this.left,this.right,l.length)
    for(let i=0;i<l.length;i++){
      this.drumGain+=(this.drumTarget-this.drumGain)/(this.rate*.012)
      l[i]+=this.left[i]*this.drumGain
      r[i]+=this.right[i]*this.drumGain
    }
    this.frame+=l.length
  }
}
