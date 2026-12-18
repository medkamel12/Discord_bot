import {catalog,shop,awards,events,guide} from './commands.js'
export class Rule extends Error {}
export function check(ok,msg='That move is unavailable. Check /guide or /polls.'){if(!ok)throw new Rule(msg)}
const pick=a=>a[Math.floor(Math.random()*a.length)]
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const hour=3600000,day=24*hour
export const date=t=>new Date(t+hour).toISOString().slice(0,10)
const week=t=>Math.floor((t+hour-3*day)/(7*day))
const tag=id=>id?'<@'+id+'>':'vacant'
const roster=r=>Object.keys(r.players).filter(id=>r.players[id].active)
const tasks=['Get someone to say bro three times','Get a compliment','Start a debate about the best boss fight','Get a teammate to send 🐀','Convince someone to try a new game','Use agriculture naturally','Get someone to join voice without asking directly','Make a friend laugh with a bad pun','Get a friend to recommend a song','Convince the squad to change maps','Get someone to say skill issue','Get a friend to tell a childhood gaming story']
const dares=['Win with a random loadout','Play a round without sprinting','Win a 1v1','Commentate a round like a football match','Play support for a friend','Win without buying upgrades','Use your least played character','Get a clutch','Survive a round without taking damage','Play a game picked by the loser','Make a teammate laugh','Win two games in a row']
const stats=()=>({messages:0,voice:0,deaf:0,late:0,rage:0})
const fresh=()=>({active:true,cash:1000,bank:0,debt:0,xp:0,wins:0,abuse:0,betrayals:0,crowns:0,record:[],badges:{},daily:{},stats:stats(),card:shuffle(dares).slice(0,9),marks:[]})
export function room(privateRoom=false){return {privateRoom,players:{},polls:{},seq:0,votes:{},quotes:[],history:[],audit:[],laws:[],alliances:{},coups:[],excluded:[],pot:0,treasury:0,results:{},boss:500,hits:{},title:'The Council'}}
function log(r,s){r.audit=[s,...r.audit].slice(0,30)}
function add(r,type,by,to,text,t,extra={}){
 check(Object.values(r.polls).filter(z=>z.by===by&&!z.tourney).length<8||extra.tourney,'Too many open items.');const id=++r.seq
 r.polls[id]={id,type,by,to,text,expires:t+day,votes:{},...extra}
 return '#'+id+' • '+type+' • '+tag(by)+(to?' → '+tag(to):'')+' • '+text
}
function close(r,q,refund=true){
 if(refund){
 if(q.type==='bounty')r.players[q.by].cash+=q.amount
 if(q.accepted)for(const id of [q.by,q.to])r.players[id].cash+=q.amount
 for(const [id,b] of Object.entries(q.bets||{}))r.players[id].cash+=b.amount
 }
 delete r.polls[q.id]
}
function draw(r){
 const tickets=roster(r).filter(id=>r.players[id].daily.ticket)
 if(!tickets.length)return 'No tickets sold.'
 const id=pick(tickets),pot=r.pot;r.players[id].cash+=pot;r.pot=0
 for(const p of Object.values(r.players))delete p.daily.ticket
 return '🎟️ '+tag(id)+' won '+pot+' DD.'
}
function crown(r,id){
 r.king=id;r.vice=null;r.coups=[]
 if(id)r.players[id].crowns++
 return '👑 '+tag(id)+' holds the crown.'
}
function elect(r){
 const ids=roster(r).filter(x=>!r.excluded.includes(x))
 r.excluded=[]
 return crown(r,pick(ids)||null)
}
function resolveAwards(r){
 const ids=roster(r),out={}
 for(const a of awards){
 const counts={}
 for(const [v,id] of Object.entries(r.votes[a]||{}))if(ids.includes(v)&&ids.includes(id))counts[id]=(counts[id]||0)+(a==='NPC'&&r.players[v].vote?2:1)
 const max=Math.max(...Object.values(counts))
 if(max>0)out[a]=pick(ids.filter(id=>counts[id]===max))
 }
 for(const [name,key] of Object.entries({'Touch Grass':'voice','Yapper':'messages','Sleeping Beauty':'deaf','CEO of Unemployment':'late','Rage King':'rage','Missing Person':'messages'})){
 const scores=ids.map(id=>r.players[id].stats[key])
 if(Math.max(...scores)>0)out[name]=pick(ids.filter(id=>r.players[id].stats[key]===(name==='Missing Person'?Math.min:Math.max)(...scores)))
 }
 for(const [a,id] of Object.entries(out)){const b=r.players[id].badges;b[a]=(b[a]||0)+1}
 for(const id of ids)delete r.players[id].vote; r.results=out;r.votes={}
 for(const id of Object.values(out)){r.annual??={};r.annual[id]=(r.annual[id]||0)+1}
 return Object.entries(out).map(([a,id])=>a+' • '+tag(id)).join('\n')||'No awards yet.'
}
function event(r,kind,t){
 const ids=shuffle(roster(r)),ps=ids.map(id=>r.players[id]).sort((a,b)=>b.cash-a.cash)
 check(ids.length>=2,'Need two players.')
 let msg=''
 r.event=kind;r.until=t+hour
 switch(kind){
 case 'Crisis':for(const p of ps)p.cash-=Math.floor(p.cash/7);msg='Wallets lost one seventh.';break
 case 'Revolution':r.coups=[];msg='Fresh coup vote open. Use /coup.';break
 case 'Blackout':msg='Government powers disabled for one hour.';break
 case 'Purge':msg='Robbery cooldown reduced to five minutes.';break
 case 'Civil War':r.teams=[ids.filter((_,i)=>i%2),ids.filter((_,i)=>!(i%2))];r.scores=[0,0];msg=r.teams.map(a=>a.map(tag).join(' ')).join(' vs ')+'. Most boss damage in an hour wins 100 DD each.';break
 case 'Golden Hour':msg='Double work and boss rewards.';break
 case 'Lottery':r.pot+=150;msg=draw(r);break
 case 'Audit':{let n=Math.min(ps[0].cash,100);ps[0].cash-=n;r.treasury+=n;msg='Largest wallet paid '+n+' DD.';break}
 case 'Identity Crisis':ids.forEach((id,i)=>{r.players[id].alias='Agent '+(i+1);r.players[id].aliasUntil=t+hour});msg='Temporary code names assigned.';break
 case 'Martial Law':if(r.king)r.players[r.king].daily.tokens=-3;msg='Extra ruler tokens.';break
 case 'Prison Break':for(const p of ps)p.jail=0;msg='Everyone released.';break
 case 'Robin Hood':{const n=Math.min(150,ps[0].cash);ps[0].cash-=n;ps.at(-1).cash+=n;msg=n+' DD redistributed.'}
 }
 return '⚡ **'+kind+'** • '+msg
}
function mission(r,id){
 const p=r.players[id]
 return '🤫 #'+p.daily.task+' • '+tasks[p.daily.task-1]+' • '+(p.daily.done?'Closed':'Use /claim when finished')+(r.traitor===id?'\nYou are the traitor. Change the group’s gaming plans this week, then /sabotage.':'\nYou are loyal this week.')
}
function assign(r,t){
 const ids=roster(r),pool=shuffle(tasks.map((_,i)=>i+1))
 r.date=date(t);r.laws=[];r.title='The Council';r.boss=500;r.hits={};r.eventAt=Date.parse(r.date+'T17:00:00+01:00')+Math.floor(Math.random()*5*hour)
 if(r.eventAt<t)r.eventAt=null
 for(const id of ids)r.players[id].daily={task:pool.pop()||1}
}
function weekly(r,t){
 r.week=week(t)
 for(const p of Object.values(r.players)){p.stats=stats();p.marks=[];p.card=shuffle(dares).slice(0,9);delete p.suspect;delete p.attempt;delete p.sabotage}
 if(r.privateRoom){r.traitor=pick(roster(r))||null;return elect(r)}
 return 'New weekly awards round open.'
}
export function tick(r,t=Date.now()){
 const out=[]
 if(!r.started)return out
 for(const p of Object.values(r.players)){
 if(p.debt&&t>=p.due){for(const k of ['cash','bank']){let n=Math.min(p[k],p.debt);p[k]-=n;p.debt-=n}}
 if(p.aliasUntil<=t)delete p.alias
 }
 for(const q of Object.values(r.polls))if(t>=q.expires){
 if(q.tourney){delete r.bracket;out.push('Bracket expired. Start another with /tournament.')}
 close(r,q)
 }
 if(r.event&&t>=r.until){
 if(r.event==='Civil War'&&r.scores[0]!==r.scores[1]){
 const ids=r.teams[Number(r.scores[1]>r.scores[0])]
 for(const id of ids)r.players[id].cash+=100
 out.push('Civil War winners • '+ids.map(tag).join(' '))
 }
 r.event=null
 }
 if(date(t)!==r.date){
 out.push(draw(r))
 if(r.date.slice(0,7)!==date(t).slice(0,7)){
 const best=(r.monthly||[]).filter(x=>r.quotes.includes(x.line)).sort((a,b)=>b.yes-a.yes)[0]
 if(best)out.push('🎙️ Quote of the month • '+best.line)
 r.monthly=[]
 }
 if(r.date.slice(0,4)!==date(t).slice(0,4)){
 const podium=Object.entries(r.annual||{}).sort((a,b)=>b[1]-a[1]).slice(0,3)
 if(podium.length)out.push('🏆 Annual awards • '+podium.map(([id,count])=>tag(id)+' ×'+count).join(' · '))
 r.annual={}
 }
 if(r.privateRoom)out.push('🕵️ Daily reveal\n'+roster(r).map(id=>tag(id)+' • '+tasks[r.players[id].daily.task-1]).join('\n'))
 for(const q of Object.values(r.polls))if(['mission','law'].includes(q.type))close(r,q)
 if(week(t)!==r.week){
 let paper='📰 **BusterSquad Times • '+date(t)+'**\n'+resolveAwards(r)
 if(r.privateRoom&&r.traitor){
 const ids=roster(r),caught=ids.filter(x=>r.players[x].suspect===r.traitor).length>ids.length/2
 const p=r.players[r.traitor],win=!caught&&p.sabotage
 if(win)p.cash+=500
 paper+='\nTraitor • '+tag(r.traitor)+(win?' escaped with 500 DD':caught?' was caught':' failed the objective')+'\nOutgoing ruler • '+tag(r.king)+'\n'+r.audit.slice(0,3).join('\n')
 }
 paper+='\n'+weekly(r,t);r.history=[paper,...r.history].slice(0,52);out.push(paper)
 }
 assign(r,t)
 const quote=pick(r.quotes);if(quote)out.push('💬 Quote of the day • '+quote)
 }
 if(r.eventAt&&t>=r.eventAt&&!r.event&&roster(r).length>=2){r.eventAt=null;if(!r.ran||r.ran!==r.date){r.ran=r.date;out.push(event(r,pick(events.filter(e=>r.privateRoom||!['Martial Law','Revolution'].includes(e))),t))}}
 return out
}
function penalty(r,id,s,words,t){
 const p=r.players[id]
 if(s==='jail')p.jail=t+300000
 if(s==='silence')p.silence=t+hour
 if(s==='fine'){let n=Math.min(100,p.cash);p.cash-=n;r.treasury+=n}
 if(['alias','challenge'].includes(s))check(words,'Supply words for this sentence.')
 if(s==='alias'){p.alias=words.slice(0,32);p.aliasUntil=t+day}
 return tag(id)+' • '+s+' '+(words||'')
}
function release(p){p.jail=p.silence=0;delete p.alias}
function nextMatch(r,t){
 const b=r.bracket
 if(b.queue.length<=1){b.queue.push(...b.winners);b.winners=[]}
 if(b.queue.length===1){const id=b.queue[0];delete r.bracket;r.players[id].cash+=300;return '🏆 '+tag(id)+' wins 300 DD!'}
 const text=add(r,'match',b.queue.shift(),b.queue.shift(),'Tournament • report with /winner',t,{accepted:true,tourney:true,bets:{},reports:{},amount:0})
 b.id=r.seq;return text
}
export function play(r,u,cmd,a={},owner=false,t=Date.now()){
 const ids=roster(r),p=r.players[u],v=a.player,b=r.players[v],n=a.amount,q=r.polls[a.id],d=p?.daily
 const privateOnly=['Council','Secrets'].includes(catalog[cmd].section)
 check(!privateOnly||r.privateRoom,'Council room only.')
 if(catalog[cmd].section==='Owner')check(owner,'Server owner only.')
 if(cmd==='guide')return guide(a.topic)
 if(cmd==='join'){
 check(!p?.active,'Already joined.')
 check(ids.length<(r.privateRoom?5:10),'Room full.')
 check(!r.players[u]?.left||r.players[u].left!==date(t),'Rejoin tomorrow.');r.players[u]??=fresh();r.players[u].active=true
 if(r.players[u].left&&r.players[u].left!==date(t))r.players[u].daily={};r.players[u].daily.task??=pick(tasks.map((_,i)=>i+1))
 return tag(u)+' joined the squad.'
 }
 if(cmd==='status')return '**'+r.title+'** • '+(r.started?'Live • Sunday 00:00 Tunis reset':'Waiting for /launch')+'\n'+ids.map(tag).join(' ')+'\n'+(r.privateRoom?'👑 '+tag(r.king)+' • Vice '+tag(r.vice)+' • Treasury '+r.treasury+' DD\n':'')+(r.event||'No event')+'\n'+r.laws.join('\n')
 if(v)check(b?.active,'That player must /join this room.')
 if(cmd==='launch'){check(ids.length>=3&&!r.started,'Need three players and an unstarted room.');r.started=true;assign(r,t);return weekly(r,t)}
 if(cmd==='remove'||cmd==='leave'){
 const x=cmd==='remove'?v:u;check(r.players[x]?.active)
 r.players[x].active=false;r.players[x].left=date(t)
 for(const z of Object.values(r.polls))if([z.by,z.to,z.judge].includes(x)||z.tourney)close(r,z)
 delete r.bracket;r.coups=r.coups.filter(id=>id!==x)
 if(r.king===x)crown(r,pick(roster(r).filter(y=>!r.excluded.includes(y)))||null)
 if(r.vice===x)r.vice=null
 if(r.traitor===x)r.traitor=null
 return tag(x)+' retired. Any active bracket was cancelled.'
 }
 check(r.started,'Waiting for the server owner to /launch.')
 if(cmd==='reset-powers'){for(const z of Object.values(r.players))release(z);r.event=null;r.laws=[];r.title='The Council';return crown(r,null)+' Powers resume next election.'}
 if(cmd==='event'){check(r.privateRoom||!['Revolution','Martial Law'].includes(a.kind),'Council only.');check(!r.event,'An event is already running.');return event(r,a.kind,t)}
 check(p?.active,'Use /join first.')
 const target=v||u,who=b||p
 if(cmd==='profile')return '**'+(who.alias||'Squad member')+'** '+tag(target)+' • '+(who.color||'⚪')+'\nLevel '+(1+Math.floor(who.xp/100))+' • '+who.xp+' XP • '+who.cash+' DD • Bank '+who.bank+' • Debt '+who.debt+'\nWins '+who.wins+' • Crowns '+who.crowns+' • Betrayals '+who.betrayals+' • Convictions '+who.record.length+'\n'+Object.entries(who.badges).map(([k,x])=>k+' ×'+x).join(' · ')+'\n'+['shield','jail','silence'].filter(k=>who[k]>t).map(k=>k+' until <t:'+Math.floor(who[k]/1000)+':R>').join(' ')
 if(cmd==='history')return r.history.slice((a.number||1)-1,(a.number||1)).join('\n')||'No issue for that week yet.'
 if(cmd==='mission')return mission(r,u)
 if(cmd==='polls')return Object.values(r.polls).map(z=>'#'+z.id+' '+z.type+' '+tag(z.by)+' '+tag(z.to)+' '+z.text+(z.judge?' Judge '+tag(z.judge):'')+(z.guilty?' • guilty':'')).join('\n')||'Nothing open.'
 check(!(p.jail>t)||cmd==='buy'&&a.item==='pardon','In game jail until <t:'+Math.floor(p.jail/1000)+':R>.')
 const other=()=>check(v&&v!==u,'Choose another player.')
 const spend=(x,player=p)=>{check(Number.isSafeInteger(x)&&x>=0&&player.cash>=x,'Insufficient wallet balance.');player.cash-=x}
 const once=k=>{check(!d[k],'Already used today.');d[k]=true}
 const earn=x=>{p.xp+=10;p.cash+=x;return '+'+x+' DD • '+p.cash+' DD total.'}
 const mult=r.event==='Golden Hour'?2:1
 const protect=()=>{other();check(!(b.shield>t),'That player is protected.')}
 const ruler=()=>check(u===r.king&&r.event!=='Blackout','Active ruler only.')
 const power=()=>{p.abuse++;log(r,tag(u)+' used /'+cmd+(v?' on '+tag(v):''))}
 switch(cmd){
 case 'work':once('work');return earn(mult*(100+Math.floor(Math.random()*101)))
 case 'bank':if(a.action==='deposit'){spend(n);p.bank+=n}else{check(p.bank>=n);p.bank-=n;p.cash+=n}return 'Savings • '+p.bank+' DD'
 case 'pay':other();spend(n);b.cash+=n;return tag(v)+' received '+n+' DD.'
 case 'loan':check(!p.debt&&n<=500);p.debt=n;p.due=t+2*day;p.cash+=n;return 'Loan due <t:'+Math.floor(p.due/1000)+':R>.'
 case 'repay':check(p.debt);spend(p.debt);p.debt=0;return 'Debt cleared.'
 case 'bankrupt':check(p.debt&&!p.cash&&!p.bank&&t>=p.due);p.debt=0;return 'Bankruptcy granted.'
 case 'rob':protect();check(p.cash>=50&&b.cash>0&&(!p.rob||t-p.rob>=(r.event==='Purge'?300000:hour)),'Need 50 DD, a funded target and a ready cooldown.');p.rob=t;if(Math.random()<.5){spend(50);return 'Caught! −50 DD.'} {let x=Math.min(100,b.cash);b.cash-=x;return earn(x)}
 case 'casino':check(n<=200);spend(n);if(Math.random()<.5){p.cash+=2*n;return 'Won '+n+' DD.'}return 'Lost '+n+' DD.'
 case 'richlist':return ids.map(id=>[id,r.players[id]]).map(([id,z])=>[id,z.cash+z.bank-z.debt]).sort((a,b)=>b[1]-a[1]).map(([id,x])=>tag(id)+' • '+x+' DD').join('\n')
 case 'lottery':once('ticket');spend(25);r.pot+=25;return 'Pot • '+r.pot+' DD'
 case 'shop':return Object.entries(shop).map(([k,x],i)=>k+' • '+x+' DD • '+['1h protection','clear game penalties','24h game nickname','profile flair','random DD','extra award ballot weight (NPC)','extra coup support'][i]).join('\n')
 case 'buy':{
 const k=a.item;check(k!=='revolution'||r.privateRoom)
 if(k==='alias'){protect();check(a.words);penalty(r,v,k,a.words,t)}
 if(k==='color'){check(a.words);p.color=a.words.slice(0,20)}
 spend(shop[k])
 if(k==='box')return earn(pick([0,10,50,100,200,300]))
 if(k==='shield')p.shield=t+hour
 if(k==='pardon')release(p)
 if(k==='vote'||k==='revolution')p[k]=true
 return 'Purchased '+k+'.'
 }
 case 'bounty':other();spend(n);return add(r,'bounty',u,v,n+' DD • '+a.reason,t,{amount:n})
 case 'finish':check(q?.type==='bounty'&&q.by===u);r.players[q.to].cash+=q.amount;close(r,q,false);return 'Bounty paid.'
 case 'rule':return 'Ruler '+tag(r.king)+' • '+(u===r.king?3-(d.tokens||0):u===r.vice?1-(d.tokens||0):0)+' tokens left.\n'+guide('Council')
 case 'vice':ruler();other();r.vice=v;power();return 'Deputy • '+tag(v)
 case 'punish':protect();check(r.event!=='Blackout'&&(d.tokens||0)<(u===r.king?3:u===r.vice?1:0));d.tokens=(d.tokens||0)+1;power();return penalty(r,v,a.sentence,a.words,t)
 case 'pardon':ruler();release(b);power();return 'Pardoned '+tag(v)
 case 'tax':ruler();check(a.rate<=10);once('tax');for(const id of ids){const z=r.players[id],x=Math.floor(z.cash*a.rate/100);z.cash-=x;r.treasury+=x}power();return 'Treasury • '+r.treasury+' DD'
 case 'rename':ruler();once('rename');power();return r.title=a.words.slice(0,60)
 case 'law':ruler();once('law');power();r.laws.push(a.words);return '📜 '+a.words
 case 'propose-law':return add(r,'law',u,null,a.words,t)
 case 'corruption':return ids.map(id=>tag(id)+' • '+r.players[id].abuse).join('\n')+'\n'+r.audit.slice(0,10).join('\n')
 case 'coup':check(r.king&&u!==r.king&&!r.coups.includes(u)&&!(p.silence>t));r.coups.push(u)
 if(r.coups.length+Number(r.coups.some(id=>r.players[id].revolution))>ids.length/2&&r.coups.length>=Math.min(2,ids.length-1)){for(const id of r.coups)delete r.players[id].revolution;r.excluded.push(r.king);return crown(r,pick(ids.filter(id=>!r.excluded.includes(id)))||null)}
 return r.coups.length+' supporters. Need '+(Math.floor(ids.length/2)+1)+'.'
 case 'assassinate':check(r.king&&u!==r.king&&!p.attempt&&!r.excluded.includes(u));p.attempt=true;if(Math.random()<.15)return crown(r,u);return penalty(r,u,'jail','Failed attempt',t)
 case 'alliance':other();r.alliances[u]=v;return r.alliances[v]===u?'Alliance formed.':'Request recorded. Ask your friend to reciprocate.'
 case 'betray':other();check(r.alliances[u]===v&&r.alliances[v]===u);once('betray');delete r.alliances[u];delete r.alliances[v];p.betrayals++;return earn(75)
 case 'missions':return tasks.map((x,i)=>(i+1)+' • '+x).join('\n')
 case 'claim':check(!d.done);d.done=true;return add(r,'mission',u,null,tasks[d.task-1],t)
 case 'expose':other();check(!b.daily.done&&a.number<=tasks.length);once('guess');if(b.daily.task!==a.number)return 'Wrong guess.';b.daily.done=true;return 'Exposed! '+earn(150)
 case 'suspect':other();check(!(p.silence>t));p.suspect=v;return 'Secret vote saved.'
 case 'sabotage':check(r.traitor===u);p.sabotage=true;return 'Objective recorded.'
 case 'nominate':other();check(!(p.silence>t));(r.votes[a.award]??={})[u]=v;return 'Ballot saved.'
 case 'awards':return 'Messages • Yapper & Missing Person. Late messages (00–05) • CEO. Voice & deaf minutes • Touch Grass & Sleeping Beauty. Confirmed quits • Rage King. Other awards use /nominate.\n'+Object.entries(r.results).map(([k,x])=>k+' • '+tag(x)).join('\n')
 case 'quote':return add(r,'quote',u,v,a.words,t)
 case 'remember':return r.quotes.filter(x=>!v||x.split(' ')[1]===tag(v)).slice(-8).join('\n')||'No approved quotes.'
 case 'forget':{const i=r.quotes.findIndex(x=>x.startsWith('#'+a.id+' ')&&(owner||x.startsWith('#'+a.id+' '+tag(u))));check(i>=0);r.monthly=(r.monthly||[]).filter(x=>x.line!==r.quotes[i]);r.quotes.splice(i,1);return 'Quote removed.'}
 case 'sue':{other();const judge=pick(ids.filter(id=>id!==u&&id!==v));check(judge&&ids.length>=4,'Need 4 players for a jury.');return add(r,'case',u,v,a.reason,t,{judge})+' • Judge '+tag(judge)}
 case 'evidence':check(q?.type==='case');return 'Evidence #'+q.id+' • '+tag(u)+' • '+a.words
 case 'bribe':check(q?.type==='case'&&q.to===u&&!q.bribed&&!q.guilty);spend(n);q.bribed=true;if(Math.random()<.5)return penalty(r,u,'jail','Caught bribing');r.players[q.judge].cash+=n;return 'Judge received '+n+' DD. Jury remains independent.'
 case 'sentence':check(q?.guilty&&q.judge===u);{const result=penalty(r,q.to,a.sentence,a.words,t);r.players[q.to].record.unshift(q.text+' • '+a.sentence);close(r,q);return result}
 case 'criminal-record':return who.record.slice(0,8).join('\n')||'Clean record.'
 case 'vote':{
 check(q&&!q.guilty&&['case','mission','quote','law','ragequit','challenge'].includes(q.type)&&!(p.silence>t))
 const jury=ids.filter(id=>q.type==='case'?![q.judge,q.by,q.to].includes(id):q.type==='mission'?id!==q.by:true)
 check(jury.includes(u),'You are not eligible for this vote.')
 q.votes[u]=a.choice
 const yes=jury.filter(id=>q.votes[id]==='yes').length,no=jury.filter(id=>q.votes[id]==='no').length
 if(no>=jury.length/2||(q.type==='quote'&&q.votes[q.to]==='no')){close(r,q);return 'Rejected #'+q.id}
 if(yes<=jury.length/2||(q.type==='quote'&&!q.votes[q.to]))return 'Vote saved for #'+q.id
 if(q.type==='case'){q.guilty=true;return 'Guilty! '+tag(q.judge)+' use /sentence.'}
 if(q.type==='mission')r.players[q.by].cash+=150
 if(q.type==='quote'){r.quotes.push('#'+q.id+' '+tag(q.to)+' • '+q.text);r.quotes=r.quotes.slice(-200);(r.monthly??=[]).push({line:r.quotes.at(-1),yes})}
 if(q.type==='law')r.laws.push(q.text)
 if(q.type==='ragequit')r.players[q.to].stats.rage++
 if(q.type==='challenge'){check(q.accepted,'Awaiting /accept.');if(!r.players[q.to].daily.challenge){r.players[q.to].cash+=50;r.players[q.to].daily.challenge=true}}
 close(r,q);return 'Approved #'+q.id+' • '+q.type
 }
 case 'ragequit':other();return add(r,cmd,u,v,'Ragequit?',t)
 case 'challenge':case 'duel':other();return add(r,cmd,u,v,(a.words||pick(dares))+(n?' • '+n+' DD':''),t,{amount:n||0,bets:{},reports:{}})
 case 'accept':check(q?.to===u&&!q.accepted&&['duel','challenge'].includes(q.type));spend(q.amount);spend(q.amount,r.players[q.by]);q.accepted=true;return 'Accepted #'+q.id+(q.type==='challenge'?' • /vote when done':' • both use /winner')
 case 'bet':check(q?.accepted&&q.type!=='challenge'&&[q.by,q.to].includes(v)&&![q.by,q.to].includes(u)&&!q.bets[u]&&!Object.keys(q.reports).length);spend(n);q.bets[u]={player:v,amount:n};return 'Bet locked.'
 case 'winner':{
 check(q?.accepted&&q.type!=='challenge'&&[q.by,q.to].includes(u)&&[q.by,q.to].includes(v))
 q.reports[u]=v;if(q.reports[q.by]!==q.reports[q.to])return 'Waiting for matching reports.'
 b.cash+=q.amount*2;b.wins++;b.xp+=50
 const bets=Object.entries(q.bets),right=bets.filter(([,x])=>x.player===v)
 const sum=list=>list.reduce((s,[,x])=>s+x.amount,0)
 for(const [id,x] of right.length?right:bets)r.players[id].cash+=right.length?Math.floor(sum(bets)*x.amount/sum(right)):x.amount
 close(r,q,false);return 'Winner • '+tag(v)+(q.tourney?'\n'+(r.bracket.winners.push(v),nextMatch(r,t)):'')
 }
 case 'tournament':check(!r.bracket&&ids.length>=2&&r.tourneyDay!==r.date,'One tournament per day.');r.tourneyDay=r.date;r.bracket={queue:shuffle(ids),winners:[]};return nextMatch(r,t)
 case 'bracket':check(r.bracket);return 'Match #'+r.bracket.id+' • /polls\nWaiting '+r.bracket.queue.map(tag).join(' ')+'\nQualified '+r.bracket.winners.map(tag).join(' ')
 case 'random':if(a.game==='teams'){const list=shuffle(ids);return list.splice(0,Math.ceil(ids.length/2)).map(tag).join(' ')+' vs '+list.map(tag).join(' ')}
 return pick(a.game==='dare'?dares:a.game==='weapon'?['Sheriff','Ghost','Spectre','Vandal','Phantom','Marshal','Classic']:['Akali','Sylas','Jhin','Kai’Sa','Lux','Garen','Ahri','Jax','Zed','Yasuo'])
 case 'boss':{
 check(r.boss>0&&(!p.hit||t-p.hit>=600000),'Boss defeated or ten-minute cooldown active.')
 p.hit=t;const damage=Math.min(r.boss,25+Math.floor(Math.random()*51));r.boss-=damage;r.hits[u]=true
 if(r.event==='Civil War')r.teams.forEach((team,i)=>{if(team.includes(u))r.scores[i]+=damage})
 if(!r.boss)for(const id of Object.keys(r.hits))r.players[id].cash+=150*mult
 return damage+' damage • '+r.boss+' HP left'+(!r.boss?' • all attackers paid!':'')
 }
 case 'bingo':return p.card.map((x,i)=>(p.marks.includes(i+1)?'✅ ':'')+(i+1)+' • '+x).join('\n')
 case 'mark':check(a.number<=9&&!p.marks.includes(a.number));p.marks.push(a.number);return p.marks.length===9?'Full card! '+earn(300):'Marked.'
 default:throw new Rule('See /guide.')
 }
}




