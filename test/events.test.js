import {test} from 'node:test'
import assert from 'node:assert/strict'
import {play,room,tick,Rule} from '../game.js'
import {events} from '../commands.js'
const t=Date.parse('2026-12-18T10:00Z')
function setup(){
 const r=room(true)
 for(const id of ['1','2','3','4','5'])play(r,id,'join',{},false,t)
 play(r,'1','launch',{},true,t)
 return r
}
for(const kind of events)test('event and expiry • '+kind,()=>{
 const r=setup()
 play(r,'1','event',{kind},true,t)
 assert.equal(r.event,kind)
 tick(r,t+3600001);assert.equal(r.event,null)
})
test('late restart does not roll missed economic events',()=>{
 const r=setup()
 tick(r,Date.parse('2026-12-19T22:59Z'))
 assert.equal(r.eventAt,null)
})
test('ruler has exactly three punishment tokens',()=>{
 const r=setup(),target=Object.keys(r.players).find(id=>id!==r.king)
 const act=()=>play(r,r.king,'punish',{player:target,sentence:'fine'},false,t)
 act();act();act();assert.throws(act,Rule)
 assert.equal(r.players[target].cash,700)
})
test('a departed player cannot reset daily limits by rejoining',()=>{
 const r=setup()
 play(r,'3','leave',{},false,t)
 assert.throws(()=>play(r,'3','join',{},false,t),Rule)
})
test('secret votes and private rooms stay distinct',()=>{
 const a=setup(),b=setup()
 play(a,'2','suspect',{player:'3'},false,t)
 assert.equal(b.players['2'].suspect,undefined)
 assert.doesNotMatch(play(a,'2','status',{},false,t),/traitor|suspect/)
})
test('year rollover publishes only retained quotes and annual podium',()=>{
 const r=setup()
 for(const words of ['kept','forgotten']){
 play(r,'1','quote',{player:'2',words},false,t)
 for(const id of ['1','2','3'])play(r,id,'vote',{id:r.seq,choice:'yes'},false,t)
 }
 play(r,'2','forget',{id:2},false,t)
 r.annual={'2':4}
 const text=tick(r,Date.parse('2027-01-01T00:00Z')).join(' ')
 assert.match(text,/Annual awards/);assert.match(text,/Quote of the month/);assert.match(text,/kept/);assert.doesNotMatch(text,/forgotten/)
})
