import {S,EV,M,PH} from './ids.js'

// Each entry is both the caption and the name of a single dry take.
export const lines={
  'manager-till':"There you are. The till's yours.",
  'manager-scanner':'I saved you the good scanner.',
  'manager-crumbs':'Deputy Crumbs again. Give him a snack.',
  'manager-leak':'Soda leak. Red valve under the fountain.',
  'manager-counted':"Till's counted. Thanks for staying late.",
  'manager-coffee':"That's your shift. Coffee's on me."
}

// N.open also fires for each new shopper. Only a change of shift phase
// means clock-in. Restoring a ledger establishes a new starting point.
export class Manager {
  reset(s){
    const {v}=s
    this.epoch=s.epoch
    this.day=v[S.DAY]
    this.phase=v[S.PHASE]
    this.incident=v[S.INCIDENT]
    this.seen=0
    this.next=0
  }
  update(s,now){
    const {v}=s,phase=v[S.PHASE],ev=v[S.INCIDENT]
    if(this.epoch!==s.epoch||this.day!==v[S.DAY])return this.reset(s)
    const opened=this.phase===PH.closed&&phase===PH.open
    const paid=this.phase!==PH.report&&phase===PH.report&&(v[S.SERVED]>0||v[S.STOCKED]>0)
    const trouble=ev!==this.incident&&phase===PH.open&&(ev===EV.animal||ev===EV.leak)&&!(this.seen&(1<<ev))
    this.phase=phase
    this.incident=ev
    if(v[S.QUIET]||v[S.PAUSE]||v[S.MODE]===M.training)return
    const odd=this.day%2
    if(paid)return odd?'manager-counted':'manager-coffee'
    if(now<this.next||!trouble&&!opened)return
    this.next=now+8
    if(trouble){
      this.seen|=1<<ev
      return ev===EV.animal?'manager-crumbs':'manager-leak'
    }
    if(v[S.MODE]!==M.stock)return odd?'manager-till':'manager-scanner'
  }
}
