import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mentionText,makeChat} from '../chat.js'

test('only real direct mentions, including nickname syntax',()=>{
 const m={author:{bot:false},mentions:{users:new Set(['42'])},content:'hey <@!42> yo'}
 assert.equal(mentionText(m,'42'),'hey   yo')
 assert.equal(mentionText({...m,content:'<@42>'},'42'),'')
 for(const extra of [{content:'hey'},{content:'<@&42>'},{webhookId:'1'},{author:{bot:true}},{mentions:{users:new Set()}}])
  assert.equal(mentionText({...m,...extra},'42'),null)
})
const msg=(text,uid='1',channelId='10')=>({uid,channelId,text})
test('local chat, game facts and cooldown need no API',async()=>{
 let t=0
 const ask=makeChat({},()=>assert.fail(),()=>t+=3100)
 assert.match(await ask(msg('pick A or B')), /[AB]$/)
 assert.match(await ask(msg('how do I rob?')),/\/rob/)
 assert.match(await ask({...msg('who is king?'),room:{king:'55',privateRoom:true}}),/<@55>/)
 assert.doesNotMatch(await ask(msg('who is king?')),/55/)
 assert.match(await ask(msg('random question')), /built-in/)
 const limited=makeChat({})
 await limited(msg('hey'))
 assert.equal(await limited(msg('hey')),null)
})
function mock(){
 let t=0
 const calls=[]
 const ask=makeChat({AI_CHANNEL_IDS:'10,20',OPENAI_API_KEY:'fake'},async(url,opts)=>{
  calls.push(JSON.parse(opts.body))
  return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'ok'}]}]})}
 },()=>t+=3100)
 return {calls,ask,advance:()=>t+=601000}
}
test('no game data, IDs, private rooms or unlisted messages sent to provider',async()=>{
 const {calls,ask}=mock()
 await ask(msg('hi'))
 await ask(msg('secret chat','1','30'))
 await ask(msg('password=private'))
 assert.equal(calls.length,0)
 await ask({...msg('tell me about <@12345>'),room:{traitor:'never-share'}})
 assert.equal(calls[0].store,false)
 assert.doesNotMatch(JSON.stringify(calls),/never-share|12345|secret chat|password=/)
})
test('memory is per user and channel, limited to two turns, expiring and erasable',async()=>{
 const {calls,ask,advance}=mock()
 for(const text of ['first','second','third','fourth'])assert.equal(await ask(msg(text)),'ok')
 assert.equal(calls[3].input.length,5)
 await ask(msg('different user','2'))
 await ask(msg('different channel','1','20'))
 await ask(msg('forget'))
 await ask(msg('fresh'))
 advance()
 await ask(msg('expired'))
 for(const req of calls.slice(4))assert.equal(req.input.length,1)
})
test('provider failure keeps built-in chat working and respects call cap',async()=>{
 let n=0,t=0
 const ask=makeChat({OPENAI_API_KEY:'fake',AI_CHANNEL_IDS:'10',AI_HOURLY_LIMIT:'1'},async()=>{n++;return {ok:false,status:429}},()=>t+=3100)
 assert.match(await ask(msg('a question')), /unavailable/)
 assert.match(await ask(msg('another question')), /limit/)
 assert.match(await ask(msg('roll 1')), /Pick a number/)
 assert.equal(n,1)
})
