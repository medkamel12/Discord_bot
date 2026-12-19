# BusterSquad Bot handbook

Choose slash options in Discord. A question mark means optional.

## Start

Use /join separately in each room. Sunday 00:00 Tunis time starts a new week. Daily tasks reset at midnight. Balances, debts and records persist. Use /guide again with a topic. No real moderation powers.

**/guide topic?** — Browse the complete BusterSquad handbook privately

**/setup room councilrole? crown? npc?** — Server owner • bind this text channel to a game, optionally attach cosmetic roles

**/join** — Opt in here • start with 1,000 fictional DD

**/leave** — Stop playing here • keeps your balance and history

**/status** — See players, active events, ruler, laws and round dates

**/profile player?** — Level, balance, rank, trophies, stats and active punishments

**/history number?** — Read a newspaper • 1 is the newest, up to 52 weeks

## Money

Wallet only for spending. 50% robbery odds, hourly cooldown. Debt comes out of wallet then bank. Bounties expire after 24h and refund automatically. No real money, trades for cash or cash prizes.

**/work** — Collect daily earnings

**/bank action amount** — Move DD between your wallet and protected savings

**/pay player amount** — Send wallet DD to another player

**/loan amount** — Borrow up to 500 DD • automatic collection after 48 hours

**/repay** — Repay the outstanding loan from your wallet

**/bankrupt** — Clear overdue debt and reset to zero if broke

**/rob player** — Attempt to steal up to 100 DD • risk a 50 DD fine

**/casino amount** — Flip a coin for up to 200 DD • fictional currency only

**/richlist** — Rank players by net wealth

**/shop** — See prices and effects

**/buy item player? words?** — Buy an item • alias needs player and words, color needs words

**/lottery** — Buy a daily 25 DD ticket

**/bounty player amount reason** — Fund a challenge for a player • sponsor awards it via /finish

**/finish id** — Pay out your bounty after verifying the challenge

## Council

Private room only. Ruler has 3 tokens/day, deputy has 1. Coup requires over half the roster in support. A revolution ticket adds one vote with at least two supporters. Overthrown rulers skip the next election. Assassination once/week, 15% success. Names and punishments apply inside the game. Laws last until midnight.

**/rule** — View your presidential powers and today's tokens

**/vice player** — Appoint a deputy with limited sentencing powers

**/punish player sentence words?** — Spend a power token • alias and challenge require words

**/pardon player** — Ruler • clear a player's game sentence

**/tax rate** — Collect 1–10% of wallets once a day for the treasury

**/rename words** — Rename the Council in bot announcements for a day

**/coup** — Start or support a majority overthrow

**/assassinate** — Risk jail for a chance to seize the crown

**/corruption** — Inspect cumulative power use and recent government actions

**/law words** — Ruler • issue today's law, enforced by players

**/propose-law words** — Put a law to a majority vote

**/alliance player** — Secretly request an alliance • repeat in reverse to accept

**/betray player** — Break a mutual alliance for a small bonus

## Court

Use /polls to find IDs. Ballots last 24h. Jury excludes judge and parties. Majority of eligible players decides. Jail blocks play for 5 minutes, silence blocks voting for an hour, fine costs up to 100 DD, aliases last 24h. Challenges are voluntary.

**/sue player reason** — Open a case with a random judge and a jury

**/evidence id words** — Submit testimony or a screenshot link in this room

**/bribe id amount** — Attempt to influence the judge with DD • discovery risks jail

**/sentence id sentence words?** — Judge • choose a game penalty after a guilty verdict

**/criminal-record player?** — Review convictions and sentences

**/vote id choice** — Vote on cases, laws, quotes, claims and challenges

**/polls** — Show open ballots, cases and challenges with IDs

## Secrets

Council only. Check DMs or /mission. Claim reveals the task for a peer vote. Correct exposure earns 150 DD. Tasks are revealed at midnight. Traitor needs sabotage and must avoid a strict majority to win 500 DD.

**/mission** — Privately retrieve your daily task and today's secret status

**/claim** — Request peer confirmation of a completed daily mission

**/expose player number** — Guess another member's mission number once daily

**/missions** — See numbered missions for /expose

**/suspect player** — Cast or replace a secret weekly traitor ballot

**/sabotage** — Record one completed weekly sabotage objective on the honor system

## Awards

Votes are anonymous to players. A tie is drawn randomly. Quote needs author approval and majority. Only submit material from this room with permission. Voice stats count time in voice channels visible to the bot. Each month highlights an approved quote. January brings the annual trophy leaderboard.

**/nominate award player** — Cast or replace your private weekly vote for an award

**/awards** — Last week's winners and automatic award criteria

**/quote player words** — Submit a quote for majority approval with author consent

**/remember player?** — Read recently approved quotes

**/forget id** — Author or server owner • remove a saved quote

## Games

Duel and match reports require both players. Unresolved matches refund after 24h. Bets close at first report. Full card pays 300 DD. Boss pays 150 per attacker. First approved daily challenge pays 50 DD. Tournament matches start automatically, report via /winner.

**/challenge player words?** — Issue a random or custom challenge

**/duel player amount words?** — Offer a wagered 1v1 • both stakes collected on acceptance

**/accept id** — Accept a duel or challenge

**/winner id player** — Report a winner • both competitors must agree

**/bet id player amount** — Back a competitor before the first result • pool split among correct bets

**/random game** — Roll a champion, weapon, dare or shuffled teams

**/ragequit player** — Ask the group to confirm a ragequit

**/boss** — Attack the daily squad boss once every ten minutes

**/bingo** — See your weekly gaming card

**/mark number** — Mark a completed bingo task on the honor system

**/tournament** — Start a knockout bracket for all active players

**/bracket** — View the current tournament

## Owner

Real Discord server owner only. Set up public first, then private with councilrole. Once 3+ join each, /launch there. Use /reset-powers for emergencies. Game jail never blocks Discord access.

**/launch** — Server owner • start a room's weekly cycle with at least three players

**/event kind** — Server owner • trigger an event for testing or a party

**/reset-powers** — Server owner • release everyone, end events and clear temporary government powers

**/remove player** — Server owner • retire an inactive player

## Mention chat



Select the real bot from Discord's @ menu anywhere in a normal server text channel. No /join or /setup is needed for chat. Leave Message Content Intent off. Ensure the bot can view the channel, send messages and read message history for threaded replies. DMs, threads, bots, ordinary conversation and untagged replies are ignored.

Try @BusterSquad bot followed by one of these messages.

- hey / 3aslema / عسلامة
- roast me / challenge / pick Valorant or League / roll 20 / flip a coin
- help / how do I rob / who is king? / my balance
- forget (clears your temporary conversation in this channel)

Game answers are read-only and use this room only. Replies are visible in the channel. Use slash commands to play and /mission for private tasks.

