# BusterSquad Bot

A single-server Discord party bot for ten friends and a private five-person Council. Node.js 24 recommended. The entry file is **index.js**. Use **/guide** anywhere in your server for a private dropdown handbook. See [COMMANDS.md](COMMANDS.md) for all commands.

## 1. Put the code on your Desktop and GitHub

If you are in the original workspace, double-click Copy-to-Desktop.cmd. It copies the source to Desktop\discordbot without copying real credentials, game saves or installed packages. It refuses to overwrite an existing folder. You can also copy the folder manually. Skip this if already on your Desktop.

Create a **new empty private repository** named discordbot at [GitHub](https://github.com/new). Leave the automatic README and license unchecked. Open the project folder, click the Explorer address bar, type powershell and press Enter. Replace YOUR_USERNAME below.

```powershell
git init -b main
git add .
git status --short
git commit -m "Add BusterSquad Bot"
git remote add origin https://github.com/YOUR_USERNAME/discordbot.git
git push -u origin main
```

Before committing, verify the list excludes .env, data/ and node_modules/. The blank .env.example is safe. Never share or commit the bot token. If it leaks, reset it immediately and replace the hosting variable.

## 2. Create the Discord app

1. Go to [Discord Developer Portal](https://discord.com/developers/applications). Create a **new** application named **BusterSquad Bot**. Set its bot username to the same name if available. This app replaces its own guild command list on startup, so use a dedicated application.
2. Open Bot. Enable **Server Members Intent** and save. Leave Message Content and Presence off. Generate or reset the token and put it directly into your host's secret settings. The application ID and public key are different from the token.
3. Under Installation enable Guild Install. Choose Discord Provided Link and the Guild Install scopes `bot` and `applications.commands`. Grant View Channels, Send Messages and Read Message History. Add Manage Roles **only** for the optional cosmetic roles. Do not grant Administrator, Manage Channels, Ban, Kick or Manage Messages.
4. Open the install link, choose Add to Server and select your server. In Discord settings → Advanced, enable Developer Mode. Right-click your server icon → Copy Server ID. Use those digits as GUILD_ID.
5. Members need Use Application Commands in game channels. The bot needs View Channel and Send Messages there. Hidden voice channels do not count toward voice stats if the bot cannot see them.

## 3. Deploy on WispByte

1. Create a Node.js bot server on [WispByte](https://wispbyte.com/). Choose Node **24** or Node **22.12 or newer**. Use one running instance only.
2. Connect your GitHub account and select the private repository and main branch in [GitHub Integration](https://wispbyte.com/kb/github-integration). Grant access only to this repository. Deploy the branch. If integration is unavailable, use Files to upload the code. Verify index.js, commands.js, state.js, game.js and package.json are together at server root.
3. Open [Startup](https://wispbyte.com/kb/startup-settings). Set the main JS file to `index.js`. If a command is needed, use `node index.js`. Install packages from package.json using the panel's dependency installer or `npm install` in a shell. If the image uses Additional Node.js Packages, enter `discord.js@^14.22.1` there instead. No database service, web port or keepalive is needed.
4. Add environment variables **DISCORD_TOKEN** (raw bot token without quotes or a Bot prefix) and **GUILD_ID** (your server ID). If your image has no custom variable editor, create a private .env directly on the host using .env.example as the format. Never upload that file to GitHub.
5. Start and look for **BusterSquad Bot ready** in Console. Run /guide. Panel labels depend on the selected image. Enable automatic deployments only after checking your save directory survives updates.

### Optional local run

Install Node 24, open PowerShell in the project and run the following. Skip Copy-Item if .env exists. Edit .env locally, save it and close the editor before startup.

```powershell
Copy-Item .env.example .env
notepad .env
npm.cmd install
npm.cmd test
npm.cmd start
```

Stop with Ctrl+C before starting the hosted copy. Local and hosted saves are separate unless you transfer the data folder while both bots are stopped.

## 4. Set up your two rooms

Create a public text channel like #bustersquad and use your existing private text room for the Council. Use standard text channels, not threads or forums.

1. Make a regular **Council** access role for your five friends including yourself. In the private channel deny View Channel to @everyone. Allow View Channel and Send Messages for Council and the bot separately. Remove access for other roles and individuals. **Every human who can read that room, including the server owner and any administrators, must hold Council.** Discord admins can bypass channel restrictions. The bot pauses Council posts if the reader check fails. Other bots with access can still see posts, so review their access too.
2. Optional — create a permissionless gold **Weekly Owner** role and a permissionless **NPC of the Week** role. Start with empty roles, no channel overrides, below the bot's highest role. These must be dedicated roles. The bot removes them from anyone except the current winner. Manage Roles is powerful, so place the bot below all staff and sensitive roles. Role names and holders can be visible server-wide. For private elections omit the crown.
3. As the actual Discord server owner, run `/setup room:public` in #bustersquad. Optionally select the NPC role in the npc field.
4. In the private room run `/setup room:council councilrole:@Council` and optionally select Weekly Owner in crown. Do not reuse a public cosmetic role. Use Discord's role picker.
5. Have each person run **/join** in the rooms they play in. Check **/status**. Run **/launch** separately in both rooms with at least three players each. Prefer waiting for all five in Council. Court needs at least four. New arrivals after launch can use /mission. Seats are capped at 10 and 5, respectively.
6. Check the first ruler via /status and your task via /mission. DMs are best effort. Test a duel with /duel, /accept and matching /winner commands. Try /nominate and check /polls. Cosmetic roles can take about a minute to sync.

## Rules and limits

- All currency is fictional. No purchases, cash value, external prizes or cash betting. The two rooms have separate balances, profiles, votes, newspapers and quotes.
- The weekly ruler is a game role. Nicknames, colors and channel titles are in-game labels. Jail, silence, court sentences and laws do not change Discord access. There is no real ban, kick, timeout, channel rename or permission grant. /reset-powers clears penalties and suspends the throne until next Sunday.
- Sunday 00:00 Tunis time (UTC+1) closes the week. Daily rollover occurs at local midnight, usually within one minute. If offline, the bot processes a single catch-up round on return. A daily event is scheduled between 17:00 and 22:00. Skipped days are not simulated.
- Missions, sabotage, bingo, gaming results and voluntary sentences use player reports or votes. There is no game API or voice recording. Automatic awards use counts in each bound text channel and minutes in visible server voice channels. Voice totals can overlap across rooms. Late messages count between midnight and 05:00. Ruler entrances are text announcements with a five-minute cooldown.
- Use Apps → Submit squad quote on a text message in the same channel, or /quote. A majority and the author's yes vote are required. /forget removes a saved quote from future recall. It does not delete existing Discord posts. Never submit private-room material in public. Use /evidence with a link or post an attachment directly in the same channel.
- Secret commands use private responses. Votes and missions are stored in plaintext for game logic. They are visible to whoever controls the host or backups. Keep backups private. /leave retires a player while retaining records. Rejoining is possible the next day. If the traitor leaves, the next one is assigned on Sunday.

## Maintenance and recovery

Game state lives in **data/GUILD_ID.json** by default. Use DATA_DIR to point to a writable persistent directory if provided. The bot saves to a temporary file then renames it after successful commands. Message and voice stats can lag up to a minute. Stop the server and download the save before redeploying, reinstalling, changing hosts or restoring snapshots. Confirm persistence on your own plan. GitHub does not back up this file. Restore with the bot stopped, then restart and check /status. To start fresh archive the old save outside the active directory.

| Problem | Check |
| --- | --- |
| Missing discord.js | Install dependencies at the same level as package.json and restart. |
| Disallowed intents or 4014 | Enable Server Members Intent in Bot settings. |
| Invalid token | Reset the bot token, update DISCORD_TOKEN and restart. |
| Missing access or no slash commands | Check GUILD_ID, server installation, scope, channel permissions and console. Reopen Discord. |
| Council paused | Verify @everyone is denied View Channel, the bot has direct access and all human readers including admins have Council. |
| No crown or NPC role | Check Manage Roles, role hierarchy, zero permissions and no overrides. NPC requires nominations and Sunday rollover. |
| No mission DM | Use /mission in Council. Make sure you joined there. |
| Empty history after update | Stop immediately, check DATA_DIR and restore your backup. |
| Bot offline | Check the hosting dashboard, plan limits, runtime and console. Schedules need a running process. |

## Mention chat

Select the real bot from Discord's @ menu anywhere in a normal server text channel. No /join or /setup is needed for chat. Leave Message Content Intent off. Ensure the bot can view the channel, send messages and read message history for threaded replies. DMs, threads, bots, ordinary conversation and untagged replies are ignored.

Try @BusterSquad bot followed by one of these messages.

- hey / 3aslema / عسلامة
- roast me / challenge / pick Valorant or League / roll 20 / flip a coin
- help / how do I rob / who is king? / my balance
- forget (clears your temporary conversation in this channel)

Game answers are read-only and use this room only. Replies are visible in the channel. Use slash commands to play and /mission for private tasks.

### Optional open-ended conversation

Built-in replies work immediately. For free-form questions add OPENAI_API_KEY and AI_CHANNEL_IDS in WispByte → Configuration → Environment. Use a separate OpenAI API key from https://platform.openai.com/api-keys with API billing enabled. Keep DISCORD_TOKEN and GUILD_ID unchanged. Set AI_CHANNEL_IDS to a comma-separated list of Discord text channel IDs, e.g. the ID of #meow-bot. Save and restart. Never commit credentials. No new packages are needed.

Only enable AI in channels whose members know about it. In listed channels the bot sends unmatched directed questions and the same person's last two AI exchanges from that channel to OpenAI with store disabled. Keep the private Council off the list for local replies only. No ordinary chat, attachments, profiles, game state or channel history are supplied. AI replies can be wrong. Memory expires after ten minutes or on restart. Use @BusterSquad bot forget to clear it early. This does not delete Discord messages or provider logs.

AI_HOURLY_LIMIT defaults to 30 calls per UTC hour per running instance and resets on restart. This is not a billing cap. Three requests can be in flight. Mentions have a three-second cooldown. Override OPENAI_MODEL to use a compatible Responses API model. Clear AI_CHANNEL_IDS and restart to disable external chat.
