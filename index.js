import {makeChat, mentionText} from './chat.js'
import {Client,GatewayIntentBits as I,PermissionFlagsBits as P,ChannelType,Events,MessageFlags} from 'discord.js'
import {existsSync} from 'node:fs'
import {commands,guide,notes} from './commands.js'
import {play,tick,room,check,Rule} from './game.js'
import {storage,safeReaders,chunks} from './state.js'
if(existsSync('.env'))process.loadEnvFile('.env')
const DISCORD_TOKEN = (process.env.DISCORD_TOKEN?.trim() || process.env.BOT_TOKEN?.trim() || '').replace(/^Bot\s+/i, '')
let GUILD_ID = process.env.GUILD_ID?.trim() || process.env.DISCORD_GUILD_ID?.trim() || ''
let data, commit
if (!DISCORD_TOKEN) {
 console.error('[setup] Missing DISCORD_TOKEN. Save it in WispByte > Configuration > Environment > /.env and restart. Never put it in GitHub.')
 process.exit(1)
}
if (GUILD_ID && !/^\d{17,20}$/.test(GUILD_ID)) {
 console.error('[setup] GUILD_ID must be the numeric Discord server ID. Right-click the server icon and copy Server ID.')
 process.exit(1)
}
console.log('[startup] Connecting to Discord...')
const client=new Client({
 intents:[I.Guilds,I.GuildMembers,I.GuildMessages,I.GuildVoiceStates],
 allowedMentions:{parse:[],repliedUser:false}
})
let guild,available=false
const warn=(e)=>console.error('Discord operation failed',e.code||e.name)
const privateCommands=new Set(['guide','setup','suspect','mission','missions','sabotage','nominate','alliance','bank','loan','repay','vote'])
function channel(r){return guild.channels.cache.get(r.channel)}
function safe(r){
 const c=channel(r)
 if(c?.type!==ChannelType.GuildText||!c.permissionsFor(guild.members.me)?.has([P.ViewChannel,P.SendMessages]))return false
 if(!r.privateRoom)return true
 const role=guild.roles.cache.get(r.role)
 return !!role&&role.id!==guild.id&&!c.permissionsFor(guild.roles.everyone).has(P.ViewChannel)&&safeReaders(role,guild.members.cache.map(m=>({bot:m.user.bot,visible:c.permissionsFor(m).has(P.ViewChannel),member:m.roles.cache.has(r.role)})))
}
function eligible(r,id){
 const m=guild.members.cache.get(id)
 return m&&!m.user.bot&&channel(r)?.permissionsFor(m)?.has(P.ViewChannel)&&(!r.privateRoom||m.roles.cache.has(r.role))
}
function cosmetic(id){
 const role=guild.roles.cache.get(id)
 return role&&role.editable&&!role.managed&&role.permissions.bitfield===0n&&!guild.channels.cache.some(c=>c.permissionOverwrites?.cache.has(id))
}
function configure(i,a){
 check(i.user.id===guild.ownerId,'Only the Discord server owner can run setup.')
 const key=a.room,priv=key==='council',other=data[priv?'public':'council']
 check(i.channel.type===ChannelType.GuildText&&i.channelId!==other?.channel,'Use two different server text channels.')
 const r=structuredClone(data[key]||room(priv))
 check(!r.channel||r.channel===i.channelId,'Already configured in a different channel. No data moved.')
 if(priv)check(a.councilrole&&a.councilrole!==guild.id,'Supply the private access role.')
 else check(!a.councilrole&&!a.crown,'Use councilrole and crown only in the Council.')
 check(!r.role||r.role===a.councilrole,'Cannot change the access role of an existing Council.')
 r.channel=i.channelId;r.role=a.councilrole
 check(safe(r),'Check bot View and Send permissions. In Council deny @everyone View Channel and give every human reader, including owner and admins, the Council role.')
 const used=[r.role,other?.role,other?.npc,other?.crown].filter(Boolean)
 for(const k of ['npc','crown']){
 const id=a[k]||r[k];if(!id)continue
 check(!used.includes(id)&&cosmetic(id)&&(r[k]===id||!guild.roles.cache.get(id).members.size),'Use a distinct empty role below the bot, with zero permissions and no channel overrides.')
 check(!r[k]||r[k]===id,'A cosmetic role is already configured.')
 used.push(id);r[k]=id
 }
 commit(key,r)
 return '✅ '+key+' ready. Everyone uses /join here, then the server owner runs /launch. '+(priv?'Cosmetic roles are visible across the server. Leave them unset for privacy.':'')
}
async function send(r,text){
 for(const content of chunks(text)){
 if(!safe(r))break
 await channel(r).send({content,flags:MessageFlags.SuppressEmbeds}).catch(warn)
 }
}
async function notify(r){
 for(const [id,p] of Object.entries(r.players)){
 if(!p.active||!safe(r)||!eligible(r,id))continue
 await guild.members.cache.get(id).send('BusterSquad Bot • '+r.date+'\n'+play(r,id,'mission')).catch(()=>{})
 }
}
async function roles(r){
 for(const [key,target] of [['crown',r.king],['npc',r.results.NPC]]){
 const id=r[key];if(!id||!cosmetic(id))continue
 const wanted=safe(r)&&r.players[target]?.active&&eligible(r,target)?target:null
 for(const m of guild.roles.cache.get(id).members.values())if(m.id!==wanted&&cosmetic(id))await m.roles.remove(id).catch(warn)
 if(wanted&&cosmetic(id)&&!guild.members.cache.get(wanted)?.roles.cache.has(id))await guild.members.cache.get(wanted)?.roles.add(id).catch(warn)
 }
}
function advance(key,minute=false){
 const old=data[key];if(!old?.started||!safe(old))return
 const r=structuredClone(old),out=tick(r)
 for(const [id,p] of Object.entries(r.players)){
 if(!p.active)continue
 if(!eligible(r,id)){out.push(play(r,id,'leave'));continue}
 if(minute&&r.date===old.date){
 const vs=guild.voiceStates.cache.get(id)
 if(vs?.channel&&vs.channel.permissionsFor(guild.members.me)?.has(P.ViewChannel)){
 p.stats.voice++;if(vs.selfDeaf)p.stats.deaf++
 }
 }
 }
 if(minute||out.length||JSON.stringify(old)!==JSON.stringify(r))commit(key,r)
 if(out.length)void send(r,out.join('\n')).catch(warn)
 if(r.privateRoom&&old.date!==r.date)void notify(r).catch(warn)
}
let busy=false
async function maintain(){
 if(busy||!available)return
 busy=true
 try{for(const key of Object.keys(data)){advance(key,true);await roles(data[key])}}
 finally{busy=false}
}
client.once(Events.ClientReady,async()=>{
 let stage = 'Discord server selection'
 try{
 console.log('[startup] Discord connected. Installed server count:', client.guilds.cache.size)
 if (!GUILD_ID) {
  if (client.guilds.cache.size !== 1) {
   console.error('[setup] Invite this bot to your server and set GUILD_ID in WispByte. Cannot automatically select a single server.')
   process.exit(1)
  }
  const only = client.guilds.cache.first()
  const app = await client.application.fetch()
  if (!only.ownerId || only.ownerId !== app.owner?.id) {
   console.error('[setup] Set GUILD_ID explicitly. Auto-selection requires the same owner for the Discord server and bot.')
   process.exit(1)
  }
  GUILD_ID = only.id
  console.log('[startup] Using the sole server owned by the bot creator.')
 }
 guild=await client.guilds.fetch(GUILD_ID)
 stage = 'loading game data (check DATA_DIR and the saved JSON)'
 ;({data,commit}=storage(process.env.DATA_DIR||'./data',GUILD_ID))
 stage = 'loading members (check Server Members Intent)'
 await guild.members.fetch()
 stage = 'registering slash commands (check applications.commands scope)'
 await guild.commands.set([...commands,{name:'Submit squad quote',type:3}])
 available=true
 console.log('BusterSquad Bot ready • '+commands.length+' slash commands')
 await maintain()
 setInterval(()=>maintain().catch(warn),60000)
 }catch(e){
  console.error('[startup] Failed at',stage)
  warn(e)
  if ([10004,50001,50013].includes(e.code)) console.error('[setup] Check GUILD_ID and bot installation in that server. Use the server ID, not a channel or application ID.')
  process.exit(1)
 }
})
function handbook(topic='Start'){
 return {
  content:guide(topic),
  components:[{type:1,components:[{
   type:3,custom_id:'bs-guide',placeholder:'Browse BusterSquad commands',
   options:Object.keys(notes).map(label=>({label,value:label,default:label===topic}))
  }]}]
 }
}
const rates=new Map()
client.on(Events.InteractionCreate,async i=>{
 if(i.isStringSelectMenu()&&i.customId==='bs-guide'){await i.update(handbook(i.values[0])).catch(warn);return}
 if(!i.isChatInputCommand()&&!i.isMessageContextMenuCommand())return
 const context=i.isMessageContextMenuCommand(),cmd=context?'quote':i.commandName
 try{
 await i.deferReply({flags:MessageFlags.Ephemeral})
 check(available&&i.guildId===GUILD_ID,'Server is starting or unavailable.')
 if(cmd==='guide'){await i.editReply(handbook(i.options.getString('topic')||'Start'));return}
 const a=context?{player:i.targetMessage.author.id,words:i.targetMessage.content?.slice(0,180)}:Object.fromEntries(i.options.data.map(o=>[o.name,o.value]))
 if(context)check(a.words&&i.targetMessage.channelId===i.channelId,'Select a text message from this room.')
 if(cmd==='setup'){await i.editReply(configure(i,a));return}
 const key=Object.keys(data).find(k=>data[k].channel===i.channelId)
 check(key,'Use a configured game room. The server owner runs /setup first.')
 check(safe(data[key])&&eligible(data[key],i.user.id),'Access paused. Check channel permissions and Council membership.')
 check(Date.now()-(rates.get(i.user.id)||0)>1200,'Wait a second before another command.')
 rates.set(i.user.id,Date.now())
 advance(key)
 const r=structuredClone(data[key])
 const result=play(r,i.user.id,cmd,a,i.user.id===guild.ownerId)
 commit(key,r)
 if(privateCommands.has(cmd))await i.editReply(result)
 else{
 await i.editReply('✅ /'+cmd+' • posted in this room.')
 await send(r,'**'+i.user.username+'**  /'+cmd+'\n'+result)
 }
 if(cmd==='launch'&&r.privateRoom)void notify(r).catch(warn)
 if(cmd==='alliance'&&eligible(r,a.player))void guild.members.cache.get(a.player).send('BusterSquad • '+i.user.username+(r.alliances[a.player]===i.user.id?' confirmed your alliance.':' proposes an alliance. Use /alliance with them in Council to accept.')).catch(()=>{})
 if(['launch','coup','assassinate','reset-powers','leave','remove'].includes(cmd))void roles(r).catch(warn)
 }catch(e){
 if(!(e instanceof Rule))warn(e)
 if(i.deferred||i.replied)await i.editReply(e instanceof Rule?e.message:'Could not finish. Check /status and the bot console.').catch(warn)
 }
})
const answerMention = makeChat()
client.on(Events.MessageCreate, async m => {
 if (!available || m.author.bot || m.guildId !== GUILD_ID || m.webhookId) return
 const roomHere = () => Object.values(data).find(x => x.channel === m.channelId)
 const r = roomHere(), uid = m.author.id, player = r?.players[uid]
 if (r?.started && player?.active && eligible(r,uid)) {
  player.stats.messages++
  if ((new Date().getUTCHours()+1)%24 < 5) player.stats.late++
 }
 try {
  const text = mentionText(m,client.user.id)
  if (text === null || m.channel.type !== ChannelType.GuildText) return
  function canReply() {
   const room = roomHere()
   return m.channel.permissionsFor(guild.members.me)?.has([P.ViewChannel,P.SendMessages]) &&
    (!room || (safe(room) && eligible(room,uid)))
  }
  if (!canReply()) return
  const content = await answerMention({
   text, uid, channelId:m.channelId, room:r,
   typing:()=>m.channel.sendTyping().catch(()=>{})
  })
  if (!content || !canReply()) return
  const payload = {content, allowedMentions:{parse:[],repliedUser:false}, flags:MessageFlags.SuppressEmbeds}
  if (m.channel.permissionsFor(guild.members.me).has(P.ReadMessageHistory))
   await m.reply({...payload,failIfNotExists:false})
  else await m.channel.send(payload)
 } catch (err) { warn(err) }
})
client.on(Events.VoiceStateUpdate,(before,after)=>{
 if(!available||after.guild.id!==GUILD_ID||!after.channelId||before.channelId)return
 const r=data.council
 if(r?.king===after.id&&eligible(r,after.id)&&safe(r)&&Date.now()-(r.entrance||0)>300000){
 r.entrance=Date.now();void send(r,'👑 All rise! The ruler of '+r.title+' joined voice.').catch(warn)
 }
})
client.on(Events.Error,warn)
client.login(DISCORD_TOKEN).catch(e=>{
 warn(e)
 if (e.code==='TokenInvalid'||e.status===401) console.error('[setup] Discord rejected DISCORD_TOKEN. Use the bot token from Developer Portal > Bot.')
 else if (/disallowed intents/i.test(e.message||'')) console.error('[setup] Enable Server Members Intent in Discord Developer Portal > Bot.')
 else console.error('[startup] Discord login failed. Check the hosting network and gateway settings.')
 process.exit(1)
})

