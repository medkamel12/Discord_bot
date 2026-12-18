import test from 'node:test'
import assert from 'node:assert/strict'
import {room,play,tick,Rule} from '../game.js'
import {storage,safeReaders,chunks} from '../state.js'
import {commands,notes,guide} from '../commands.js'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const now=Date.parse('2026-12-19T22:55Z')
const ids=['1','2','3','4','5']
function game(priv=true){
 const r=room(priv)
 const run=(u,c,a={})=>play(r,u,c,a,u==='1',now)
 for(const id of ids)run(id,'join')
 run('1','launch')
 return {r,run}
}
test('Discord schema, required arguments and handbook size',()=>{
 assert.ok(commands.length<=100)
 for(const c of commands){
 assert.match(c.name,/^[a-z-]{1,32}$/)
 assert.ok(c.description.length<=100)
 let optional=false
 for(const o of c.options){if(!o.required)optional=true;else assert.ok(!optional)}
 }
 for(const k in notes)assert.ok(guide(k).length<1950)
 assert.ok(chunks('a'.repeat(5800)).every(x=>x.length<=1900))
})
test('private reader gate and public command boundaries',()=>{
 assert.equal(safeReaders('role',[{visible:true,member:false}]),false)
 assert.ok(safeReaders('role',[{visible:true,member:true},{visible:false}]))
 const {run}=game(false)
 for(const cmd of ['mission','assassinate','tax','event','remove','reset-powers'])assert.throws(()=>run('2',cmd),Rule)
})
test('game saves survive restarts and rooms are isolated',()=>{
 const dir=mkdtempSync(join(tmpdir(),'bs-test-'))
 try{
 const s=storage(dir,'123')
 s.commit('council',game().r);s.commit('public',game(false).r)
 const {data}=storage(dir,'123')
 assert.deepEqual(data,s.data);assert.equal(data.public.traitor,undefined)
 }finally{rmSync(dir,{recursive:true})}
})
test('daily limit, bank and repayment',()=>{
 const {run,r}=game()
 run('2','work');assert.throws(()=>run('2','work'),Rule)
 run('2','loan',{amount:400});run('2','bank',{action:'deposit',amount:1400})
 tick(r,now+172800001);assert.equal(r.players[2].debt,0)
})
test('election needs majority and excludes deposed king',()=>{
 const {run,r}=game(),old=r.king
 const others=ids.filter(x=>x!==old)
 for(const x of others.slice(0,2))run(x,'coup')
 assert.equal(r.king,old);run(others[2],'coup');assert.notEqual(r.king,old)
 tick(r,now+300000);assert.notEqual(r.king,old)
})
test('Tunis Sunday midnight rewards traitor once, awards and clears votes',()=>{
 const {r,run}=game(),spy=r.traitor
 run(spy,'sabotage');run('2','nominate',{award:'NPC',player:'4'})
 tick(r,now+299999);assert.equal(r.history.length,0)
 tick(r,now+300000);tick(r,now+300001)
 assert.equal(r.history.length,1);assert.equal(r.players[spy].cash,1500);assert.equal(r.results.NPC,'4')
})
test('duels require matching results and pay pool only once',()=>{
 const {r,run}=game(false)
 run('1','duel',{player:'2',amount:200});run('2','accept',{id:1})
 for(const x of ['3','4'])run(x,'bet',{id:1,player:x==='3'?'1':'2',amount:50})
 run('1','winner',{id:1,player:'1'});run('2','winner',{id:1,player:'2'})
 assert.equal(r.players[1].cash,800)
 run('2','winner',{id:1,player:'1'});assert.equal(r.players[1].cash,1200);assert.equal(r.players[3].cash,1050)
 assert.throws(()=>run('2','winner',{id:1,player:'1'}),Rule)
})
test('expired escrow refunds all stakes',()=>{
 const {r,run}=game()
 run('1','duel',{player:'2',amount:200});run('2','accept',{id:1})
 run('3','bet',{id:1,player:'2',amount:100});run('4','bounty',{player:'5',amount:40,reason:'win'})
 tick(r,now+86400001)
 for(const x of ids)assert.equal(r.players[x].cash,1000)
})
test('quotes need author consent and can be removed',()=>{
 const {r,run}=game()
 run('1','quote',{player:'5',words:'bro'})
 for(const x of ['1','2','3'])run(x,'vote',{id:1,choice:'yes'})
 assert.equal(r.quotes.length,0)
 run('5','vote',{id:1,choice:'yes'});assert.equal(r.quotes.length,1)
 run('5','forget',{id:1});assert.equal(r.quotes.length,0)
})
test('only judge sentences after jury votes',()=>{
 const {r,run}=game()
 run('1','sue',{player:'2',reason:'left ranked'})
 const j=r.polls[1].judge
 for(const x of ids.filter(x=>!['1','2',j].includes(x)))run(x,'vote',{id:1,choice:'yes'})
 assert.throws(()=>run('1','sentence',{id:1,sentence:'jail'}),Rule)
 run(j,'sentence',{id:1,sentence:'jail'});assert.throws(()=>run('2','work'),Rule)
 run('2','buy',{item:'pardon'});run('2','work')
})
test('tournament finishes in four rounds with five players',()=>{
 const {r,run}=game()
 run('2','tournament')
 for(let i=0;i<4;i++){
 const {id,by,to}=r.polls[r.bracket.id]
 for(const x of [by,to])run(x,'winner',{id,player:by})
 }
 assert.ok(!r.bracket)
})
test('mission confirmation and unique daily assignments',()=>{
 const {run,r}=game()
 assert.equal(new Set(ids.map(x=>r.players[x].daily.task)).size,5)
 run('1','claim')
 for(const x of ['2','3','4'])run(x,'vote',{id:1,choice:'yes'})
 assert.equal(r.players[1].cash,1150)
})
