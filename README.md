# Rising Heroes

[Open Rising Heroes on GitHub Pages](https://hebot123.github.io/rising-heroes/)

## Exploring the Starlands

Each family has one hero and a separate wallet. My hero lets a child write a bio, choose a companion and display earned badges. Guild Masters sets the difficulty. Solo boss battles need 20 of 20 correct, or 11 of 12 for a single times table. The last boss unlocks after the other seven at the same difficulty. Bosses award stars, badges and gear only.

### School homework

In **Parents → Homework**, save one active list of up to 60 distinct words. Paste spelling words on separate lines or separate them with commas. Enter vocabulary as one pair per line, such as `habitat = the place where an animal lives`. Words without a definition still appear in both spelling activities. Editing preserves counts for unchanged entries. Saving a new list replaces the previous list and clears its practice counts. Word mastery is kept. An optional school test day shows a countdown in Word Quest.

Open **Word Quest** from Base Camp or either game room. Rune scramble uses letter tiles, Owl post practices recall, and Clue keeper uses the supplied meanings. The first round each day earns three stars and counts toward the daily puzzle activity and Guardian Grove card. Lists and practice counts stay within the family.

**Spelling Test** reads each spelling word aloud with the device’s English voice. When the spelling box is empty, it uses all vocabulary words. Tap Hear word, type an answer and check it. Use Hear again for a replay. The first attempt counts toward the test score. Parents can see the most recent completed test and missed words under Homework.

#### Word mastery

Each school word tracks spelling, and meaning when it has one. Only first tries in the Spelling Test and Clue keeper count, because the other games show the word.

- A word spelled correctly before the child has seen it in the app is **Mastered** right away. Practice games and **Check my words** then skip it.
- Otherwise the first correct try is **Learned**. **Practiced** is a correct check at least 3 days later, and **Mastered** is another at least 3 weeks after that. Practice or a miss on the same day means the check has to wait until tomorrow.
- Meanings are multiple choice. A correct first guess starts at Practiced and needs one later check.
- A miss never lowers a word, but the word is not ready again until it is spelled correctly. Leaving a round after a miss keeps the miss.
- Each newly mastered word earns 1 star, up to 5 a round, on top of the daily 3 stars.
- **Comeback words** offers up to five unfinished words from earlier lists. It is optional.
- **Guild Masters → report card** shows how many words are ready for the school test, each word’s status and words from earlier lists.
- Editing a list to drop a few words also removes them from the report card. Replacing most of the words counts as a new week and keeps their records.

Progress is saved in `words` on the family ledger. Run `npm run build:pages`, `node tests/school.mjs` and `node tests/words.mjs` to check the homework flow. Include `school.js`, `words.js` and `mastery.js` in sync deployments. The app hides word mastery until the service supports it.

### Base Camp

Tap the board for five daily adventures. Each one pays 5 Adventure Coins once per day in your family’s time zone. Three in one day unlock a bonus card. You can tap toys to play and drag furniture into place. Select an item from the basket if another toy covers it.

The nest starts empty. When you finish a challenge in Guardian Grove or Thinking Wilds, you have a one-in-three chance to find an egg. You’re guaranteed to find one by your third success. Three board adventures warm your egg, even across different days. Hatch it to meet a Cloud dragon, Winged fox, Fairy bunny or Forest dragon.

Pets grow from Egg to Hatchling to Kid to Adult. The first snack and the first completed game of hide-and-seek each earn one heart per day. Three hearts make a kid and six make an adult. Care is free and missed days never cost hearts. Keep an adult as long as you like, or confirm **Release to the wild** to start looking for another egg. **Pets I’ve met** remembers the last name and discovery region for each released species. New species hatch first and you won’t get the same species twice in a row.

Everyone starts with 15 Adventure Coins and three decorations. Finishing a quest pays 2 coins and a verified mission pays 5, in addition to any board reward. Coins buy decorations only. Your real dollar balance, taxes and bank deposits are separate. The room, coins, buddy and cards stay private to the family.

The album has 48 cards in three sets of 16. The daily card and board bonus draw from Base Camp. Finish a daily puzzle, game or expedition in Thinking Wilds to earn a Thinking Wilds card. Finish a daily puzzle or game, pass a trail stop or win a battle in Guardian Grove to earn a Guardian Grove card. Each region awards one card per family day. Open it on the results screen, the map or in the album. Unopened regional cards carry over.

Each draw has a 55% chance of Common, 30% Uncommon, 12% Rare and 3% Ultra Rare. Each card within a rarity in a set is equally likely. Duplicates give 5 coins. There are no paid draws or streak requirements. Existing cards retain their IDs, names and quantities in Base Camp.

### Guardian Grove · Grade 3

From Base Camp, choose Guardian Grove. Daily puzzle rotates through seven skills and awards two stars once per day. Game room offers seven solo games, each with three rounds and a first-win badge worth three stars. These rewards are separate from Thinking Wilds and do not affect the wallet.

Answer four of five correctly at each of four stops to reach a guardian. Each new stop earns a star. Seven guardian badges in one mode reveal the Shadow Dragon. Earlier solo wins count as cleared trails. Team battles are separate. Times tables through 12 are optional. No battle affects a wallet.

The trails practice selected U.S. Common Core skills. Passing scores are game rules. This map does not measure overall grade-level proficiency.

| Trail                          | Practice                                                        | Reference                                                                                                                   |
| ------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Wolfwood Trail                 | Rounding, sums and differences within 1,000, two-step stories   | [3.NBT](https://www.thecorestandards.org/Math/Content/3/NBT/) and 3.OA.8                                                    |
| Dragon Ridge and Crystal River | Multiplication and division within 100, missing factors         | [3.OA](https://www.thecorestandards.org/Math/Content/3/OA/)                                                                 |
| Stone Mountain                 | Equal parts, number lines, equivalent fractions and comparisons | [3.NF](https://www.thecorestandards.org/Math/Content/3/NF/)                                                                 |
| Whispering Woods               | Plurals, verbs, word parts and spelling                         | [L.3](https://www.thecorestandards.org/ELA-Literacy/L/3/)                                                                   |
| Ancient Library                | Details, sequence, vocabulary and main ideas                    | [RL.3](https://www.thecorestandards.org/ELA-Literacy/RL/3/) and [RI.3](https://www.thecorestandards.org/ELA-Literacy/RI/3/) |
| Golden Valley                  | Making change as enrichment, elapsed time, area and perimeter   | [3.MD](https://www.thecorestandards.org/Math/Content/3/MD/)                                                                 |

Guardian Grove mixes three core questions with two applied problems at each regular stop. Thinking Wilds adds a reasoning problem at levels 2, 4 and 5 of each path. Both adventures use original questions and visual clues from `learning.js`.

Include `grade3.js` and `learning.js` when deploying the sync service. The ledger saves checkpoints in `grove3` by mode and trail. Use independent progress and badge keys for future grade maps.

### Math mastery

The 16 stops on Wolfwood Trail, Dragon Ridge, Crystal River and Golden Valley track mastery. Spelling, reading and fraction stops do not yet, because they have too few questions.

- **Learned** is the first clear. **Practiced** is a passed check at least 3 days later for 2 stars. **Mastered** is another passed check at least 3 weeks after that for 3 stars. Checks need 4 of 5 on the first try. Replays before a check opens are practice only.
- **Prove it** masters an open or cleared stop in one round with 9 of 10 on the first try. It pays every star that stop has left. After two misses it opens again in a week.
- A mastered skill is never due again and pays no more stars. Replays show a personal best. Mastering a skill also lets the child choose one missing Guardian Grove card.
- A missed check keeps the current step and reopens the next day. Restarting after a miss uses up that check.
- **Comeback Trail** on the Adventure board suggests up to three skills that are ready for a check. It is optional.
- Stops cleared before this feature count as Learned and are ready for a check. The three modes share mastery except for Wolfwood stops 2 to 4, which use larger numbers in the higher modes.
- **Guild Masters → report card** shows each skill, how it was mastered, recent first-try scores and the next check date.

Progress is saved in `mastery` on the family ledger. Include `mastery.js` when deploying the sync service, and deploy the service before or with the website. The app hides these controls until the service supports them.

### Thinking Wilds

Open **Thinking Wilds** from Base Camp. The seven islands cover patterns, evaluating evidence, logic, planning, memory, programming and trade-offs. Each has five levels and a guardian badge. Seven badges open the Oracle’s Temple. Wilds progress is independent of the grade map.

- **Daily puzzle** awards two stars once per family date. **Game room** offers eight replayable three-round games. Game currency is pretend.
- Solo puzzles adjust the next difficulty after a first-try solve or multiple misses. Each completed puzzle saves progress. A reset clears the current selection. A restart replaces the active round after confirmation.
- **Weekly Challenge → Friends & teams** lets approved friends pick the same game. Each plays their part independently. All get the team reward once everyone finishes.
- **Guild Masters** shows family-only first-try counts and recent trends. The report includes Wilds games and puzzles. It does not measure grade-level proficiency.

Include `wild.js` and `puzzles.js` in the sync service deployment. Run `npm run build:pages` then `node tests/wild-browser.mjs` for browser coverage. Original visual problems use diagrams and multi-step reasoning inspired by [Think Academy’s Grade 3 overview](https://www.thethinkacademy.com/blog/think-academy-2026-spring-grade-3-math-course-introduction/).

### Weekly Challenge

Open **Weekly Challenge** from Base Camp on a synced device. The first parent to post sets the challenge for the entire circle. The prompt can be edited until a photo arrives. Each family may share one photo after a parent previews it, checks the approval box and confirms the parent password. Show only the creation. All signed-in families can see the numbered entries, including families outside the friend list.

Each family has one changeable vote for another family's entry. Photos and votes close at the end of Saturday in the founding family's time zone. Winners appear on Sunday in Base Camp and the gallery. Tied entries share the win. Results stay available during the next challenge. Removing a photo clears its votes during the challenge and preserves final scores after closing. The submitting parent, challenge host or founding parent can remove photos.

Deploy `weekly.js` and `sharp` with the sync service. The private gallery is separate from the family ledger and never included in backups. Only the current and preceding weeks are displayed. Older data is discarded on the next gallery write. Use `LOCAL_SYNC=1` and `REGISTRATION_ONLY=1` with `node --experimental-test-module-mocks tests/sync.mjs` for isolated browser coverage.

### Playing with friends on the synced website

1. In Guild Masters, create a single-use invitation and give it privately to another parent. It expires after 48 hours. This circle supports up to 16 families.
2. Both families create separate sync accounts first. The receiving parent enters the invitation under **Guild Masters → Family connections** and selects **Request friendship**.
3. Keep the family ID shown under Friends & teams for signing in on another device. Confirm the ID with the inviting parent, who approves the connection in Guild Masters.
4. Choose **Share these details with friends** to approve the nickname, avatar and bio. Edits need fresh approval. As soon as both parents approve the connection, friends see level, displayed badges, pet and gear. Teammates see contribution status. Hiding profile details leaves this progress visible. Remove the friendship to stop sharing. Dreams, balances, earnings, purchases, wish lists, individual scores and diary entries stay private. Messages are preset cheers.
5. Choose two to six mutually approved friends including yourself. Each hero needs 10 of 10 correct in a team battle. For shared real-world missions, each parent verifies and can reward only their own child.

### Moving from Sophieville

Open the new address in the same browser profile on the original device. The app copies existing browser keys and keeps the existing private sync endpoint. Check the balance before replacing an old Home Screen shortcut. Keep a backup when changing browser or device.

## GitHub Pages edition

Open the link in a regular browser tab. If installing a Home Screen copy, open that copy first because it may have separate storage.

### Automatic sync

1. On the one device with the correct balances, open Guild Masters. If starting fresh, use **Practice → Start family setup**. You can also restore a backup there before creating a town.
2. In Guild Masters choose **Create sync account**, pick a unique town nickname and enter your existing parent password. Save the Family ID as a backup. Existing accounts can choose **Set town name** or **Change town name** in Guild Masters. Registration does not connect your family with anyone.
3. On each other device, open **Parents → Join synced town**. Enter the town name or Family ID and your parent password. Capitalization does not matter for town names. The original founding account can use `home`. If there is already a separate town on that device, unlock Guild Masters there and download a backup first. Joining switches to the shared town without merging local records.
4. Look for **Auto-sync** at the bottom. Each confirmed change saves immediately. The app checks on open, on return and every two minutes while visible outside a dialog. Use **Sync now** for an immediate check. If a change conflicts, sync and check the balance before retrying. Synced towns need a connection. Allowances, maturity and reminders catch up when connected. No push service runs while closed in this edition.

### Local storage and backups

- Practice uses tab storage. Until you choose sync, the family ledger uses local browser storage. A synced device keeps a session for up to 90 days. Guild Masters unlocks separately for ten minutes.
- **Parents → Download backup** saves your tasks and balances to a JSON file. Keep it private. Save a copy before clearing site data, changing browsers or switching domains. Browser storage can be lost. The parent password guards the interface and is not encryption. Other sites hosted on the same origin share its storage boundary. Use only trusted devices and a unique password.
- To move from a PC running the server edition, use its Guild Masters backup button, transfer the file to the iPad and restore it there. Choose a password on the new device. Changes to either copy do not transfer automatically.
- The public repository contains source code, sample records, tests and artwork. Do not commit ledger files, backups or credentials.

For local testing, run `npm ci`, `npm run build:pages` and `npm run test:pages`. The deployment workflow publishes only `pages-dist/` after tests pass on main. The build uses the path `/rising-heroes/`. For a dedicated domain root, build with `npx vite build --mode pages --base=/ --outDir pages-dist`.

### Sync service deployment

The Vercel project runs the Node function in `api/sync.js` with `ledger.js`, `heroes.js`, `guild.js`, Luxon and @vercel/blob. Use a dedicated private Blob store with consistent reads and conditional writes. Configure SYNC_SETUP_SHA256 with the lowercase SHA-256 hex digest of a random activation code in the deployment environment or inject only that digest during the backend build. Keep the activation code outside source control. Use a separate project and credentials for any fork, update the allowed origin and device endpoint, and redeploy API changes separately from Pages.

Run node tests/sync.mjs against the temporary isolated /api/check endpoint. Set REGISTRATION_ONLY=1 for the short signup and second-device test.

## Server edition

The optional self-hosted server has its own database. These instructions apply only to that edition.

On this PC, visit [Rising Heroes](http://127.0.0.1:4173). If the server is stopped, double-click **Start Rising Heroes.cmd** in this folder. Keep one server running. The local address works on this PC only.

### Try a week in a minute

1. Start in Practice. This sample town is separate from family money and resets on a server restart.
2. Go to Wallet → Buy something. Enter NeeDoh, $10 and 1 week. Check that tax is $1 and the withdrawal is $11. Tap Buy it!
3. Choose Practice → Skip 1 week. Tap the happiness question. Saving $11 instead would have made $12.10. Answering does not affect the wallet.
4. Visit Bank and choose whether to collect or save again. Check the bell for messages.
5. Try a mission. Mark it complete, then open Parents to verify and pay. Practice has no parent password.

### Start the real family ledger

Choose **Practice → Start family setup** on the host computer. Select the family time zone, first payday and opening wallet. Today as payday adds $5 immediately. Future paydays occur at the start of the selected weekday in that time zone. Weekly tasks reset Monday. Saving lasts exactly 168 hours. The one-month enjoyment option uses 30 days.

Choose one private parent password and store it safely. A parent uses it to sign in on each device for up to 90 days and separately unlock Guild Masters for up to 10 minutes. Sophie can use the signed-in device without knowing the password. Tap Exit before handing back the device. There is no email recovery. Setup is once per server and closes practice mode.

Parents hold the actual USD, fund allowance, missions and 10% weekly interest, and retain the 10% purchase tax. The app never transfers funds to or from an external bank. Purchases immediately debit the wallet. In Parents → Cash handoffs, mark the item price paid when you hand it over. This does not approve or charge the purchase again. Use wallet corrections to record adjustments with reasons. Check the budget periodically. $10 reinvested every week grows to roughly $1,420 after a year.

### iPad installation

The default server is private to the PC. Use a trusted HTTPS address that the iPad can reach. Keep the computer awake or run a single Node instance on an always-on private host with persistent storage. Use the same database for both devices.

- For a private HTTPS reverse proxy, forward to 127.0.0.1:4173 and preserve the incoming Host header. Complete family setup locally first. Restrict access to family devices.
- Alternatively supply TLS_CERT and TLS_KEY as paths to a trusted certificate chain and private key outside the public and dist directories. Set HOST to the private network address and PORT to the desired port. Use the hostname covered by the certificate in Safari. If setting up remotely, first set SETUP_CODE to a long random value on the server. Remove it after setup.
- To enable system alerts, set PUSH_CONTACT to a real contact URI such as mailto:parent@example.org before starting the server. Replace the example address. Outbound HTTPS to the push service must work. Keys are stored with the ledger. Without this setting, use the in-app inbox.
- In Safari on iPadOS 16.4 or later, open the HTTPS site, use Share → Add to Home Screen, then launch from that icon. A parent signs in with the parent password. Open the bell and tap Enable notifications, then allow alerts. Lock-screen messages are generic. See [WebKit's installation and permission notes](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- On a physical iPad check both orientations, notification permission allowed and denied, and a reminder with the app closed. Verify the wallet matches on both devices. These device tests are still pending.

Changes require a connection. The server checks every 30 seconds and on requests. After an outage, reopen or refresh to catch up. If a payment seems interrupted, check history before submitting again.

### Maintenance

Use Node 22.16 or a compatible newer Node version. In PowerShell run the following in the project directory to rebuild from source.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd run test:browser
npm.cmd start
```

The browser suite uses installed Chrome and a separate test database under work. The application uses React, Vite, Express and Node's built-in SQLite module. Node 22 may print an experimental SQLite warning.

Back up the entire private data directory with the server stopped, including any SQLite sidecar files. Protect backups like passwords. Restore with the server stopped. The database includes purchase history, active sessions and push keys. Never serve the project directory as static files. Only dist contains public assets. DATA_DIR overrides the storage directory. Keep the server process working directory at the project root.
