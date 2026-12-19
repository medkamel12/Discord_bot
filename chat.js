import { catalog } from './commands.js'

const pick = items => items[Math.floor(Math.random() * items.length)]
const tips = 'Try “roast me”, “pick Valorant or League”, “roll 20”, “challenge”, “who is king?” or “how do I rob?”. Use /guide for the full menu.'
const choose = ['One more game. What could possibly go wrong?', 'Absolutely.', 'Ask again after touching grass.', 'Hard no.', 'The Council approves.']
const roasts = [
  'Your aim has a better chance of hitting next week’s deadline.',
  'You call it a flank. Your team calls it a missing person report.',
  'Your loading screen has more assists than you.',
  'You’re the reason the tutorial has checkpoints.',
  'Your strongest ability is convincing four friends to queue again.'
]
const challenges = ['Win a round with the cheapest weapon.', 'Commentate the next round like a football final.', 'Let the last-place player pick your next character.', 'Get a teammate to laugh without saying a word.']

export function mentionText(message, botId) {
  if (!botId || message.author.bot || message.webhookId || message.system ||
      !message.mentions?.users?.has(botId)) return null
  const pattern = new RegExp('<@!?' + botId + '>', 'g')
  if (!pattern.test(message.content)) return null
  return message.content.replace(pattern, ' ').trim()
}

function local(text, room, uid) {
  const q = text.toLowerCase().replace(/[?!.,]+$/u, '').trim()
  if (!q || /^(hey|hi|yo+|hello|sup|salam|salem|aslema|3aslema|عسلامة|سلام)( bro| bot)?$/u.test(q))
    return pick(['Yo 👋 Who’s throwing tonight?', '3aslema ya squad 👑 Chnoua el programme?', 'I’m here. Who needs a challenge?'])
  if (/^(help|guide|commands|what can you do)$/.test(q)) return tips
  if (/^(how are you|how are u|how you doing|ça va|cv|chnahwelek)$/.test(q)) return 'Labes 😎 Still recovering from watching this squad play ranked. You?'
  if (/^(thanks|thank you|ty|merci|3aychek)$/.test(q)) return 'Anytime, boss 👑'
  if (/^roast (me|us|the squad)$/.test(q)) return pick(roasts)
  if (/^(give me a |give us a )?(dare|challenge)$/.test(q)) return pick(challenges)
  if (/^(flip( a)? coin|coinflip|heads or tails)$/.test(q)) return pick(['Heads 🪙','Tails 🪙'])
  const roll = q.match(/^roll(?: (?:d)?(\d+))?$/)
  if (roll) {
    const max = Number(roll[1] || 6)
    return max >= 2 && max <= 10000 ? '🎲 ' + (1 + Math.floor(Math.random()*max)) : 'Pick a number from 2 to 10,000.'
  }
  if (/^(choose|pick) /.test(q)) {
    const items = text.replace(/^\S+\s+/, '').split(/\s+or\s+|[,|]/i).map(x=>x.trim()).filter(Boolean)
    return items.length > 1 ? 'My pick 🎯 ' + pick(items).slice(0,100) : 'Give me two or more choices, like “pick A or B”.'
  }
  if (/^(magic 8 ball|8ball)\b/.test(q)) return pick(choose)
  if (/^(who('?s| is) (the )?(king|president|ruler|owner)|king)$/.test(q))
    return !room?.privateRoom ? 'Ask in the Council channel 👑' : room.king ? '👑 <@'+room.king+'> holds the crown.' : 'The throne is vacant.'
  if (/^(who('?s| is) (the )?(traitor|spy)|my mission|what('?s| is) my mission)$/.test(q))
    return 'My lips are sealed 🤐 Use /mission in Council for your private briefing.'
  if (/^(my balance|balance|how (rich am i|much (money|dd) do i have))$/.test(q)) {
    const p = room?.players[uid]
    return p?.active ? 'Wallet • '+p.cash+' DD. Bank • '+p.bank+' DD.' : 'Use /join in a configured game room first.'
  }
  const name = q.match(/^(?:how (?:do (?:i|we)|to) (?:use )?|help |explain )?\/?([a-z-]+)$/)?.[1]
  if (name && Object.hasOwn(catalog,name)) {
    const c = catalog[name]
    return '**/'+name+' '+c.args.join(' ')+'** — '+c.description+'\nMore in /guide → '+c.section+'.'
  }
  return null
}

export function makeChat(env = process.env, request = fetch, clock = Date.now) {
  const channels = new Set((env.AI_CHANNEL_IDS || '').split(',').map(s=>s.trim()).filter(Boolean))
  const key = env.OPENAI_API_KEY?.trim()
  const history = new Map(), last = new Map(), pending = new Set()
  let hour = -1, calls = 0
  const limit = Math.max(0, Math.min(500, Number(env.AI_HOURLY_LIMIT ?? 30) || 0))

  return async function answer({text, uid, channelId, room, typing}) {
    const now = clock(), id = channelId + ':' + uid
    for (const [k,v] of history) if (v.until <= now) history.delete(k)
    for (const [k,v] of last) if (now-v >= 3000) last.delete(k)
    if (/^forget( me)?[.!]?$/i.test(text)) {
      history.delete(id)
      pending.delete(id)
      return 'Cleared your short-term chat memory in this channel.'
    }
    if (last.has(uid) || pending.has(id)) return null
    last.set(uid,now)
    if (text.length > 1200) return 'Keep it under 1,200 characters so I can follow.'
    if (/sk-[\w-]{15,}|[\w-]{22,}\.[\w-]{5,}\.[\w-]{20,}|(?:password|token|api[_ ]?key)\s*[:=]/i.test(text))
      return 'That looks like a secret. Delete the message and rotate any exposed credentials.'
    const basic = local(text,room,uid)
    if (basic) return basic
    if (!key || !channels.has(channelId)) return 'I’m in built-in chat mode here. '+tips
    if (hour !== Math.floor(now/3600000)) { hour = Math.floor(now/3600000); calls = 0 }
    if (calls >= limit || pending.size >= 3) return 'AI chat is at its limit right now. '+tips
    calls++
    pending.add(id)
    const session = history.get(id) || {turns:[]}
    session.until = now + 600000
    history.set(id,session)
    clearTimeout(session.timer)
    session.timer = setTimeout(() => {
      if (history.get(id) === session) history.delete(id)
    }, 600000)
    session.timer.unref()
    const prompt = text.replace(/<[@#][!&]?\d+>/g,'[mention]').replace(/https?:\/\/\S+/gi,'[link]')
    const input = [...session.turns, {role:'user',content:prompt}]
    try {
      typing?.()
      const res = await request('https://api.openai.com/v1/responses',{
        method:'POST', signal:AbortSignal.timeout(18000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({
          model:env.OPENAI_MODEL || 'gpt-5.4-mini',store:false,max_output_tokens:400,
          instructions:'You are BusterSquad Bot, a witty gaming friend on Discord. Respond directly in the language and script of the question, including Tunisian Derja or Arabizi. Keep it short, friendly and playful. Never claim to see other messages, know private game data, run commands or change Discord. Refer game questions to /guide. Do not ask for secrets or tag people.',
          input
        })
      })
      if (!res.ok) throw new Error(String(res.status))
      const json = await res.json()
      const output = json.output?.flatMap(o=>o.content || []).filter(c=>c.type==='output_text').map(c=>c.text).join('\n').trim()
      if (history.get(id)!==session) return null
      if (!output) throw new Error('empty')
      const reply = output.slice(0,1800)
      session.turns = [...input,{role:'assistant',content:reply}].slice(-4)
      return reply
    } catch (err) {
      console.warn('Chat request failed', /^\d{3}$/.test(err.message)?err.message:'timeout or unavailable')
      return history.get(id)===session ? 'AI chat is unavailable for now. '+tips : null
    } finally {
      if (history.get(id)===session) pending.delete(id)
    }
  }
}
