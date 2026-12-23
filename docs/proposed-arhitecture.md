# POD — proposed production architecture

- **Status:** proposal for discussion, written 2026-12-23. Nothing here is decided, installed or deployed.
- **Feeds:** D-007 (hosting and EU data region), D-013 (offline), D-009 (audience, age, consent). Adopting any part needs a decision record in `docs/decisions/`.
- **Prices:** checked against the vendors' pages in December 2026. They change often: check them again before budgeting. The monthly totals in section 9 are my own estimates from those rates, not quotes.
- **Legal points** are an engineering checklist, not legal advice (see `docs/SECURITY_PRIVACY.md`).
- **The owner's direction so far (2026-12-23), not yet recorded as decisions:** leaning to option A (Cloudflare, Cloud Run, Neon, R2); learners in Romania and Hungary for now; POD will soon be run by a registered non-governmental organisation; browser first, then Android, then iOS; characters with free colours, a boy or a girl build and some clothes; lessons generated from templates by POD's own software and adapted to each learner.

---

## 1. The short version

Keep the code you have. Change where each part runs:

| Part | Today | Proposed | Why |
| --- | --- | --- | --- |
| Angular app | built locally, no host | **Cloudflare** (static files on its global network) | free, fast everywhere, the app opens even if the API is down |
| Express API | runs with `npm start` | **one Docker container on Google Cloud Run**, Frankfurt | scales from 0 to many copies by itself, billed per use |
| PostgreSQL | local Docker container | **Neon** (managed serverless PostgreSQL), Frankfurt | scales with load, sleeps when idle, backups and restore included |
| Audio, character parts, scene scripts, lesson packs | none yet (sound is synthesised, art is generated SVG) | **Cloudflare R2** (file storage) behind the Cloudflare CDN | downloads cost nothing, however many learners |
| Learning animations | one roleplay scene, written as code inside the app | **scenes as data, played by the app's own rig engine with the learner's character** (section 4.6) | every learner sees their own character; no videos |
| Lessons | fixed content, with adaptive selection begun | **templates + a reviewed item bank; the server plans each learner's next lessons, the device plays them** (section 4.7) | each learner gets their own pace, and it still works offline |
| Front door | none | **Cloudflare** (DNS, HTTPS, firewall, DDoS protection) | one protected address for everything |
| Android / iOS | none | **Capacitor** shell around the same Angular build | one codebase for browser and both stores |
| Pipeline | GitHub Actions runs checks only | GitHub Actions also builds, migrates and deploys | repeatable releases with rollback |

At demo and pilot size this costs about **$0–10 a month**. It grows with use, to very roughly **$100–200 a month at 50,000 monthly learners** (section 9).

The one idea to remember: **only the API is containerised.** A container image runs the same on Cloud Run, Railway, Render, Fly.io, AWS or a rented server, so the hosting choice is never a trap. The frontend is plain files (a CDN serves them better than a container), and the database is a managed service (so backups, patches and failover are not your job).

---

## 2. What the app is today

From the repository on `main`:

- **Frontend** (`Frontend/`): Angular 22, standalone components, signals, zoneless, plain CSS, no SSR. The production build is a static site of about 3 MB with Angular's service worker (`ngsw-config.json`), so it opens with no network after one online visit (D-042).
- **Backend** (`Backend/`): Express 5 on Node.js 26, `pg` with plain SQL, zod, helmet, rate limiting. Layers: route → middleware → controller → service → repository. It is already close to "cloud ready": configuration only from environment variables and failing fast, a health endpoint, a clean shutdown on `SIGTERM`, sessions kept in the database (not in memory).
- **Database**: PostgreSQL 18, seven forward-only SQL migrations. Tables for the content, `users`, `user_sessions` and `user_progress` (one JSON document per account and area, with a revision number so two devices cannot overwrite each other, D-040).
- **Accounts**: email and password (scrypt), an HTTP-only `SameSite=Strict` cookie scoped to `/api`. **The app and the API must share one origin.**
- **Offline**: unsent progress waits on the device and is sent later; two devices' progress is merged by pure rules (D-041).
- **Characters and animation**: the learner's avatar is a layered SVG rig built from whitelisted options (`features/map/art/avatar.ts`), saved with the account. The roleplay has a real animation engine: bones, inverse kinematics for the arms, procedural breathing, blinking, walking and a talking mouth (`roleplay/rig.ts`), directed by verbs such as walk, look, say, reach and hand over (`roleplay/director.ts`), and it already plays the learner's own saved avatar (`roleplay/art.ts`, `learner(cfg)`). Its one scene is TypeScript code inside the app (`scenario-mama-manu.ts`).
- **Docker**: only the local database (`Backend/docker-compose.yml`). There is no Dockerfile for the API yet.
- **CI**: GitHub Actions runs lint, types, unit tests, builds and the Playwright browser tests. Nothing is deployed.
- **Not there yet**: any hosting, password reset, email verification, roles (teacher, admin), native apps, recorded audio, a media pipeline, server-side checking of answers (SEC-001), leaderboards.

### What must change in the code for production

These are small, but they are real and each belongs to its owner (the backend ones to Codex):

1. **A Dockerfile for the API.** In a container `HOST` must be `0.0.0.0`, and the port comes from the platform's `PORT`. The config already reads both.
2. **Rate limiting is in memory.** With several copies of the API (or one that restarts from zero) each copy counts alone. Move the coarse limits to Cloudflare, and the precise ones (sign-in) to a shared store.
3. **The weather cache is in memory** too. It still works with several copies, only less efficiently. Open-Meteo's free terms are also non-commercial (an open point of D-044).
4. **Database connections.** Each API copy opens up to 10. Use the provider's pooled connection address for the API and the direct one for migrations.
5. **The real client address.** Behind Cloudflare and Cloud Run the API must read the visitor's IP from a trusted header, and accept traffic only from our own Cloudflare Worker (a shared secret header).
6. **Hosting rules of the service worker** (already listed in `Frontend/README.md`): `index.html`, `ngsw.json` and `ngsw-worker.js` never cached, HTTPS, and `index.html` for page addresses. They are untested on a real host.
7. **Content publishing.** The import script refuses to run against production, on purpose. Production needs an approved way to publish a content version.
8. **Server authority (SEC-001).** Today the server stores the progress the app reports. Before real learners, and absolutely before leaderboards or prizes, the server must check answers itself with the same pure domain rules.
9. **Password reset and email verification**, which need a transactional email service.

---

## 3. Cloudflare and AWS in plain words

**Cloudflare** is a network of servers in hundreds of cities (Bucharest and Budapest among them) that sits **between your learners and your servers**. Think of it as the front door and the delivery vans:

- it answers your domain name (DNS) and gives you HTTPS certificates;
- it keeps copies of your files near each learner (a CDN), so the app loads fast in Cluj or in Manila;
- it blocks attacks before they reach you (DDoS protection, a web firewall, rate limits, bot checks);
- it can host static sites and small programs at the edge (**Workers**);
- it stores files (**R2**) and, unlike almost everyone else, **does not charge for downloads**.

For POD it is useful from day one, and its free plan covers a lot.

**AWS** (Amazon Web Services) is a catalogue of 200+ rentable building blocks: servers, databases, storage, queues, and so on. Anything can be built with it, and the largest apps in the world run on it. The price is complexity: you assemble the pieces yourself (networks, load balancers, permissions), and a wrong setting can cost money or open a hole. **Google Cloud** and **Azure** are the same kind of thing.

For POD, AWS as a whole is more than you need now. The proposal borrows **one** service from this family, Google **Cloud Run**, because it does exactly one job simply: "here is my container; run 0 to N copies of it and bill me for what was used".

**Vercel, Render, Railway, Fly.io** are friendlier layers built on top of clouds like AWS: fewer choices, faster start, usually a higher price per unit at scale. Section 8 compares them.

---

## 4. The proposed architecture

```text
  Browser (PWA)        Android app            iOS app
       |          (Capacitor shell)     (Capacitor shell)
       +-------------------+-------------------+
                           | HTTPS
                           v
  +------------------- Cloudflare (edge) -------------------+
  |  DNS, TLS, CDN, DDoS protection, firewall, rate limits  |
  |                                                         |
  |  pod.example/          -> the Angular build (static)    |
  |  pod.example/api/*     -> forwarded to the API          |
  |  pod.example/media/*   -> R2 bucket: audio, character   |
  |                           parts, scene scripts          |
  +----------------------------+----------------------------+
                               |
                               v
        Express API, one Docker image on Cloud Run
        Frankfurt, 0..N copies, stateless
               |                          |
               v                          v
     Neon PostgreSQL (Frankfurt)   later: Redis-compatible store
     accounts, sessions, progress, (leaderboards, shared rate
     content, later attempts       limits), a realtime service
     and leagues                   for live races
```

### 4.1 One origin, on purpose

The session cookie is `SameSite=Strict` and scoped to `/api`, so the app and the API must look like one site. A small Cloudflare Worker does this: requests for files are served from the static build, requests to `/api/*` are passed to Cloud Run. The browser only ever sees `https://pod.example`. Your current security design stays exactly as it is, with no CORS and no third-party cookies.

Illustrative sketch of that Worker (not tested, for understanding only):

```js
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const target = env.API_ORIGIN + url.pathname + url.search;
      const upstream = new Request(target, request);
      // The API refuses requests that do not carry this secret.
      upstream.headers.set('x-origin-secret', env.ORIGIN_SECRET);
      return fetch(upstream);
    }
    return env.ASSETS.fetch(request); // the Angular build
  },
};
```

### 4.2 Frontend on Cloudflare

Requests for static files are free and unlimited on Cloudflare Workers; only the `/api` requests that pass through the Worker count (100,000 a day free; then $5 a month for 10 million, $0.30 per extra million).

### 4.3 API on Cloud Run

- You give it a container image. It starts copies when requests arrive and removes them when they stop, down to zero.
- With request-based billing you pay only while a copy is handling a request: about $0.000024 per vCPU-second and $0.40 per million requests in Frankfurt, after a monthly free allowance of 180,000 vCPU-seconds and 2 million requests.
- **Cold start:** after a quiet period the first request waits one to a few seconds while a copy starts. For the pilot that is acceptable (the app itself opens from the service worker). Later, keep one copy warm for about $13 a month.
- Always set a **maximum number of copies**. That is your cost ceiling and it protects the database from too many connections.

### 4.4 Database on Neon

- Standard PostgreSQL (version 18 is supported), reached with the same `pg` driver and the same SQL. No code changes beyond the connection address.
- Compute grows and shrinks with load and can sleep after 5 idle minutes. Launch plan: $0.106 per compute-unit hour, $0.35 per GB-month of storage, no monthly minimum.
- **Point-in-time restore** (7 days on Launch): go back to the minute before a mistake.
- **Branches**: a copy of the database in seconds, for a staging environment or for testing a migration on real-shaped data.
- The API and the database are in the same city but on different clouds (Google and AWS). That adds 1–3 ms per query, encrypted over the internet. If measurement or policy ever objects, swap Neon for Google Cloud SQL (fixed price, same PostgreSQL) without touching the code.

### 4.5 Media on R2

Your instinct is right: large files do not belong in the app bundle or in the database.

- **Storage:** $0.015 per GB-month, the first 10 GB free. **Downloads: $0**, at any volume. On most other clouds downloads are the largest bill of a media app.
- **Versioned, never-changing files:** each file's name contains a hash of its content (`/media/v/3f9a…/salut.m4a`), so browsers and the CDN may keep it for ever, and a new version is simply a new name.
- **A manifest per content version** lists every asset ID with its file, size and checksum. This is the "versioned manifest" your architecture already requires (stable asset IDs, never filenames).
- **Formats:** speech as mono AAC or MP3 at 48–64 kbps (a 2-second word is about 15 KB; 5,000 clips in two languages are about 150 MB). Animations are not video files: they are small scene scripts and character parts (section 4.6).
- Create the bucket with the EU jurisdiction setting.

### 4.6 Customisable characters and dynamic animations

The requirement: each learner fully customises a character, and that character plays in the learning animations. So no animation can be a pre-made video.

**The idea.** An animation is three separate things:

| Piece | What it is | Where it lives |
| --- | --- | --- |
| **The character** (who) | a skeleton with slots (hair, top, hat…), and the learner's choices for each slot | choices: a dozen small values saved with the account; art: the versioned parts catalogue |
| **The script** (what happens) | a list of steps for *roles*: "learner walks to the stall, shopkeeper says line 12, learner reaches for the tomato" | versioned content, a few KB of JSON per scene |
| **The player** (how) | the engine that plays any script with any character, live, on the device | the app |

A video bakes the three together, which is why it can never show the learner's own character. Kept apart, one script works for every possible character.

**You already have the core of this**, in the roleplay: the rig, the director and the learner drawn from the saved avatar. What turns it from one scene into an architecture:

1. **Scripts become data.** Today a scene is TypeScript compiled into the app. Make it a JSON document checked by a schema, delivered like any other content. Then a new lesson's animation ships without a new app release (and without a store review), and the people who write lessons do not write code. Scripts must stay data played by a fixed engine, never downloaded code: that is safer and it is what the app stores allow.
2. **The catalogue becomes data.** The avatar's options are constants in the code today (6 hairstyles, 3 tops, 5 hats…). Move them to a versioned catalogue: slots, parts, palettes, which are starter items and which are earned.
3. **One skeleton standard.** Every human character shares the same bone names, pivots and slots, so every animation works with every combination of parts. Podi has its own skeleton with a variant per growth stage.
4. **Chosen from lists, plus free colours.** Parts and builds are keys from the catalogue, never free text, drawings or uploads. That keeps the feature safe for children (nothing to moderate). Free colours are the one value a learner really types in, so they are accepted only as a plain colour code (`#RRGGBB`), checked on the device and again on the server; anything else falls back to a default. This replaces today's rule that colours come only from fixed palettes, so it needs a decision and its own tests.
5. **The server owns the wardrobe.** The account stores the chosen parts and a ledger of what was earned; the server refuses a part the account does not own. The domain contracts for this exist in `docs/ARCHITECTURE.md` (avatar, cosmetics, reward ledger).
6. **Speech and mouths.** A "say" step names an audio ID. The mouth moves procedurally today; later, mouth timing can be computed once when the content is built and stored in the manifest. No speech service is involved.
7. **Reduced motion and failure:** every scene has a still summary, and a missing part or a slow device falls back to it. Animation never blocks progress (already your rule).

**The scope chosen: free colours, a boy or a girl, some clothes.**

- **Free colours cost no extra art.** Each part is drawn once with one to three colour zones (main, second, detail), and the engine paints the learner's colours into them and works out the shadows itself (the avatar code already does this). Outlines keep a shape readable whatever colour is picked. One thing to decide: whether skin is a free colour too, or a natural range.
- **Boy or girl means two builds on one skeleton.** Both share the same bones, so every animation plays on both. Each piece of clothing must fit both builds, so it is drawn for each. Letting any clothes go on either build is simpler to build and excludes nobody.
- **"Some clothes" keeps the art affordable.** The count is parts × 2 builds × 2 views (the map shows the character from the front, scenes from the side). Twenty parts are about 80 drawings, each of which must bend correctly in every pose. Grow the catalogue in small themed sets.

**Which engine?**

| Option | For | Against |
| --- | --- | --- |
| **A. Your own engine, extended** (SVG rig + data scripts) | exists and works; no licence; no new dependency; exact picture-book style; tiny files | no visual editor, so scenes are authored by hand; SVG has a performance ceiling on weak phones |
| **B. Rive** | a visual editor; state machines; documented character-creator features (data binding, swapping components at runtime); runtimes for web, Android, iOS; no runtime fees | paid editor seats; all art redone in Rive; a new canvas/WebGL dependency; runtime licence to check |
| **C. Spine** | the game industry's standard for exactly this (skeletons, skins that mix and match) | editor licence needed to use its runtime (about $70–450 once; an enterprise licence above $500,000 revenue); all art redone; canvas/WebGL dependency |
| **D. Lottie / dotLottie** | good for small interface flourishes; colours, text and images can be swapped | not built for a skeleton with interchangeable parts |
| **E. Video** | — | ruled out by the requirement |

**Recommendation: A now**, because it exists, fits the project rule against animation libraries without a measured need, and is the only option that costs no rework. Design the script and the rig data so they do not mention SVG. Then the renderer can be replaced by B or C later, without touching a single script, if either of two things happens: scenes drop below a smooth frame rate on a mid-range Android phone, or artists need a visual editor to keep up.

**What this changes elsewhere in the proposal**

- **Media gets much smaller.** A scene script is a few KB and a part is a few KB of vector data; a catalogue of 200 parts is 1–2 MB. Audio is now almost the whole download. Hosting cost for animation is effectively zero, and offline packs are easier.
- **The work moves to the device.** The learner's phone draws every frame, so performance on real mid-range phones becomes a release gate (already required by `AGENTS.md`).
- **Versions must agree.** A script carries a format version; the app says which versions it understands; the manifest serves content the installed app can play. This matters most for the store apps, which update slowly.
- **Content checks in CI** (section 7): every script passes its schema, every audio and part ID it names exists, every part exists for both views, and each script is test-played with a set of random characters.
- **Leaderboards and classes** can show everyone's character for free: a character is a dozen values drawn on the device, not an image to store or download.
- **An authoring preview** comes later: an internal page (like the Design Lab) that plays a script with random characters. Until then developers write the scene templates.

### 4.7 Lessons generated from templates and adapted to each learner

The plan: developers define the lesson templates, POD's own software generates the lessons from them, and each learner gets a pace that suits them.

**The same split as for animation**

| Piece | What it is | Where it lives |
| --- | --- | --- |
| **The item bank** | every word, sentence and grammar point, with a stable ID, a difficulty, its translations and its audio ID | versioned, reviewed content |
| **The templates** | the shape of a lesson ("teach 4 new words → match → listen and choose → build a sentence → a scene") and scene templates with empty places (the shop scene with *an item*) | versioned content, written by developers for now |
| **The learner's record** | what this learner has seen, how often they were right, and when each item is due again | the database, per account |
| **The composer** | a rule: template + item bank + learner's record → one concrete lesson | code |

**You have the beginnings of each:** the CSV authoring templates and their validator (`content/templates/`), adaptive selection by proficiency, mistakes and review urgency (`core/domain/adaptive-learning.ts`), automatic difficulty and round generators in Practice (`core/domain/practice/difficulty.ts`, `generators.ts`).

**Where the composer runs.** Recommended: **the server plans, the device plays.**

- When the device is online, the server composes the learner's next few lessons (say five) from their record and sends them. The device keeps them for offline play.
- Inside a lesson, the device makes the small adjustments itself with simple fixed rules (a missed word comes back before the end).
- After a lesson the device sends what happened; the server checks it, updates the record and plans further ahead.
- Offline limit: a learner can play the lessons already planned, and the plan catches up at the next connection. That matches "playable without network, with some limits".

This keeps the server in charge of progress (needed anyway, SEC-001) and avoids copying the rules into two projects. Composing a lesson takes a few milliseconds, so it does not change the hosting cost.

**One constraint decides what "generate" can mean.** POD uses human-recorded audio only (D-012). A sentence that was never recorded has no sound. So while a learner plays, generating must mean **choosing and ordering reviewed, recorded items**, not writing new text. Writing new items belongs in the workshop, before publication: the generator proposes words and sentences, a teacher and a native speaker review them, they are recorded, and only then do they enter the item bank. If the generator uses AI, that is also where it belongs, never live in front of a child: live output cannot be reviewed, has no recording, does not work offline and costs money per learner. The project rules currently exclude external AI for the demo, so this needs its own decision.

**What it changes elsewhere**

- **The database.** One JSON document per account will not hold a record per item for long. Add a table of attempts (each with a unique ID, append only) and a table of the learner's state per item. At 500,000 learners this is the largest data in the system (tens of GB), still ordinary for PostgreSQL and inside the cost ranges of section 9.
- **Scenes.** The composer fills a scene template's empty places with the chosen item: its picture, its word and its audio. So a library of props (tomato, bread, ticket…) joins the character parts.
- **Checks in CI.** Every template is composed with a sample of items and learner records and must give a valid lesson; every item used has approved audio or is marked text-only.
- **Privacy.** A learner's record is a profile of how a child learns. Use it only to teach, show it only to the learner and, in a class, to their teacher, never to sponsors, and include it in the DPIA.
- **Teaching quality.** The numbers behind the adaptation (when to repeat, when to move on) need a teacher's review (D-010, D-028).

### 4.8 Offline, by layers

| Layer | What it holds | Size | Status |
| --- | --- | --- | --- |
| 1. App shell | the Angular build | ~3 MB | built (D-042) |
| 2. Lesson data | lesson text and rules, as JSON | KBs | built for two endpoints |
| 3. Media packs | a chapter's audio and scene scripts, plus the character parts catalogue | 5–20 MB a chapter (almost all audio); 1–2 MB for the catalogue | **new** |
| 4. Progress | what was played and not yet sent | KBs | built (D-041) |
| 5. Planned lessons | the learner's next few lessons, composed by the server (section 4.7) | KBs | **new** |

The new part is layer 3, with a storage budget, which is the "limit" you expected:

- download the current chapter and the next one automatically on Wi-Fi; older chapters are removed first when the budget (say 150–200 MB) is reached;
- a "Download for offline" switch per world in Settings, with the size shown;
- ask the browser for persistent storage, so it does not clear the packs by itself;
- online only: registration and sign-in, leaderboards, races, prizes.

When the server becomes authoritative (SEC-001), layer 4 changes from "send my new progress document" to "send the list of what I did, each item with a unique ID". The server replays that list through the same pure rules and decides the XP. That is also what makes offline play safe for leaderboards: nothing counts until the server has checked it.

Anything stored on the device changes D-013/D-042 and needs a decision.

### 4.9 Android and iOS

**Capacitor** wraps the existing Angular build in a native shell for both stores. Same code, same design, same tests.

- **Sign-in is the one real design change.** Inside a native shell the page's origin is not `https://pod.example`, so a `SameSite=Strict` cookie is not sent. Proposal: the browser keeps the cookie; the native apps send the **same opaque session token** in an `Authorization` header and keep it in the phone's secure storage (Keychain / Keystore). The server's session table does not change. This needs a backend decision.
- **Offline in the native app** is simpler and more reliable than in a browser: the app's files ship inside the app, and media packs go to the app's own storage, which the system does not clear.
- **iPhone as a web app:** it installs from Safari and works, but sources disagree on whether Safari may clear an installed web app's data after 7 unused days. For offline-first learning on iPhones, plan on the native app.
- **Store rules to plan for:** Apple can reject an app that is only a website in a wrapper (guideline 4.2), so real offline lessons and notifications matter. Both stores require in-app account deletion (you have it). If the listing targets children, Apple's Kids category and Google's Families policy forbid advertising IDs, precise location requests and most third-party analytics. Note that the live-weather position feature (D-044) would need review for a children's listing.
- **Cheaper first step for Android:** a Trusted Web Activity publishes the existing PWA in Google Play with no code change and the cookie working as it does now.
- **Fees:** Apple Developer Program US$99 a year, Google Play US$25 once (long-standing fees; confirm at enrolment). Apple waives its fee for eligible non-profits in some countries: worth checking.
- **Publish as the organisation, in two countries.** Enrol in both stores in the NGO's name, not a private person's. Both stores ask an organisation for a D-U-N-S number, which is free but can take weeks, so request it as soon as the NGO is registered. List the app in Romania and Hungary only at first: fewer legal systems to satisfy, and it can be widened later.

### 4.10 Users, schools and shared devices

- Every learner already has their own account and progress.
- For schools, add **organisations → classes → learners**, with a teacher role. Children should not need an email address: a teacher creates the class, and a child joins with a class code and a nickname. Then the **school is the data controller** and POD its processor, which is the cleanest legal position for minors.
- Shared tablets: signing out already removes the account's data from the device. Keep that rule.
- Leaderboards show nicknames or avatars only, never real names (already a rule in `AGENTS.md`).

### 4.11 Later: leaderboards, races, prizes

Build them in this order, each only when needed:

1. **Server authority first** (SEC-001). Without it a leaderboard is a list of who edited their browser storage best.
2. **Weekly leagues** in PostgreSQL: a table of weekly XP per learner, read with a simple query, cached for a minute. This is enough for tens of thousands of learners.
3. **A Redis-compatible store** (for example Upstash, EU region, billed per request) when the ranking queries get heavy: sorted sets give "my rank among 500,000" instantly. The same store then holds the shared rate limits.
4. **Races.** Start with asynchronous ones ("beat this time today"), which need no new infrastructure. Truly live races need open connections (WebSockets): either a second small Cloud Run service or Cloudflare Durable Objects (one tiny server per race room, billed per use).
5. **Prizes** raise the stakes: anti-cheat, pseudonyms, tie-breaks, appeals, and legal rules for prize promotions in Romania and Hungary (section 6), with extra care because of minors.

---

## 5. Security

**Already built:** hashed passwords (scrypt), opaque session tokens stored only as SHA-256, HTTP-only strict cookies, an origin check against CSRF, zod validation everywhere, per-account authorisation, rate limits, helmet headers, logs without personal data, configuration that refuses unsafe values.

**The proposal adds:**

- **At the edge (Cloudflare):** DDoS protection and the free managed firewall rules on every plan; a rate-limit rule in front of sign-in; a bot check (Turnstile) on registration; HTTPS only, with HSTS.
- **Origin lock:** the API accepts only requests carrying the Worker's secret header, so nobody can go around Cloudflare.
- **Secrets:** in Google Secret Manager and GitHub environment secrets, never in the image or the repository. The pipeline signs in to Google with short-lived tokens (OIDC), so no long-lived key exists to leak.
- **Database:** TLS required; one role for the API (no schema changes), another for migrations; encrypted backups; point-in-time restore; a restore test on a schedule.
- **Application:** server-side checking of answers (SEC-001); a strict Content-Security-Policy; password reset and email verification; MFA for staff and admin accounts; an audit log for privileged changes; a data-export function for learners.
- **Supply chain:** Dependabot or Renovate, `npm audit`, secret scanning and CodeQL in CI, an image scan before deploy, a minimal non-root container.
- **Readiness:** an incident contact list, a breach procedure (GDPR requires notifying the authority within 72 hours), and an external penetration test before the public launch.

---

## 6. Laws and rules to respect

For the owner, legal counsel and the DPO to confirm. D-009 stays open until they do. Learners are in Romania and Hungary for now, so EU law and those two national laws are the ones to satisfy.

| Topic | What it means for POD |
| --- | --- |
| **GDPR** | A lawful basis for each kind of data, a privacy notice in RO/HU/EN that a child can understand, a record of processing, a data-processing agreement with every vendor, data minimisation, the rights to access, export and deletion (deletion is built; export is not). |
| **Children (GDPR Art. 8)** | The age of digital consent is **16 in both Romania and Hungary**. Where consent is the legal basis, a parent must consent for a younger child. A school acting as controller may rely on another basis. |
| **Romania's "digital age of majority" bill** | Passed the Senate in October 2025; it would require verifiable parental consent under 16. I could not confirm a final vote by December 2026. **Check its status** before opening registration to minors. |
| **DPIA** | Children's data at scale very likely requires a data protection impact assessment before launch. |
| **Where data lives** | Database and API in Frankfurt. Cloudflare, Google and Neon are US companies: transfers rely on the EU–US Data Privacy Framework (upheld in September 2025, under appeal at the EU Court of Justice) plus standard contractual clauses. If the DPO wants EU-owned vendors only, see option F in section 8. |
| **Cookies (ePrivacy)** | The session cookie is strictly necessary, so no cookie banner is needed, as long as you add no advertising or tracking. For statistics, use cookieless, EU-hosted analytics. |
| **Accessibility** | Public schools will expect EN 301 549 / WCAG AA. The project already targets WCAG 2.2 AA. |
| **App stores** | Apple Kids category and Google Play Families policy when children are a target audience; privacy labels; in-app account deletion. |
| **Prizes and races** | Prize promotions are regulated in both countries (published rules, sometimes notarised; tax on prizes; special care with minors). Legal review before the first prize. |
| **Content rights** | Releases for voice recordings, licences for art and fonts (D-012, D-018), and Open-Meteo's commercial terms (D-044). |
| **Minors on platforms (DSA)** | If leaderboards or any social feature appear: private by default, pseudonyms, no dark patterns, no profiling of minors. |

---

## 7. DevOps: CI/CD and operations

You already have the hard half, a serious CI. The proposal adds the delivery half.

### 7.1 The pipeline

```text
pull request
  -> CI (exists): lint, types, unit tests, build, Playwright
  -> preview: a database branch + an API revision + a frontend preview
              (private address, removed when the pull request closes)

merge to main
  -> build the API image once, tagged with the commit
  -> scan the image
  -> STAGING:    migrations -> deploy API -> deploy frontend -> smoke test
  -> manual approval in GitHub
  -> PRODUCTION: backup point -> migrations -> API to 10% of traffic
                 -> watch errors -> 100% -> deploy frontend -> smoke test
```

- **Build once, promote the same image.** What was tested on staging is byte for byte what runs in production.
- **Three environments:** preview (per pull request), staging (always the latest `main`, synthetic data), production. Separate databases and secrets. Production data never reaches the others.
- **Approval gate:** GitHub Environments can require a named person to approve the production step. That fits the project rule "no deploy without explicit approval".
- **Content has its own small pipeline.** Lessons, audio, scene scripts and character parts change far more often than code. A content release is checked in CI (schemas pass, every audio and part ID exists, every part exists for both views, each scene is test-played with random characters), uploaded to R2 under a new version, and switched on by publishing its manifest. Going back is publishing the previous manifest.

### 7.2 Database migrations

- The existing forward-only SQL files run as their own pipeline step **before** the new API version, with the migration role.
- Use **expand, then contract**: first add the new column or table (old code still works), deploy the code, and remove the old thing in a later release. Then a release never needs downtime and a rollback of the code is always safe.
- Try each migration on a database branch first.

### 7.3 Rollback

- **API:** Cloud Run keeps earlier revisions; sending traffic back is one command and takes seconds.
- **Frontend:** Cloudflare keeps earlier versions too. Remember that the service worker gives learners the new app on their *next* visit, so API changes must stay compatible with the previous frontend for a while.
- **Database:** point-in-time restore is the last resort. Expand/contract is what avoids needing it.

### 7.4 Seeing what happens

- **Logs:** the API already writes structured logs without personal data; Cloud Run collects them.
- **Uptime check** on `/api/v1/health` from outside, every minute, with an alert to your phone.
- **Error tracking** (for example Sentry with EU data storage, or a self-hosted equivalent) for both the Angular app and the API, with personal data scrubbed.
- **Four numbers to watch:** request rate, error rate, response time (95th percentile), database connections.
- **A load test** (for example k6) before each milestone, to learn your real cost per learner and where it breaks.

### 7.5 Cost guardrails

Pay-per-use needs brakes:

- a maximum number of API copies on Cloud Run;
- a maximum compute size on Neon;
- budget alerts at 50%, 90% and 100% on Google Cloud, Neon and Cloudflare (alerts warn, they do not stop spending; the maximums are what stop it);
- Cloudflare rate limits, so an attack is absorbed at the edge and never becomes a compute bill.

### 7.6 Backups

Point-in-time restore on Neon, plus a weekly logical dump (`pg_dump`) encrypted into a separate bucket, plus a **restore test every quarter**. A backup that was never restored is a hope, not a backup.

### 7.7 Infrastructure as code

Describe the cloud setup in files (Terraform/OpenTofu, or at first a documented script of `gcloud` and `wrangler` commands) kept in the repository. Then the setup is reviewable, repeatable, and staging really equals production.

### 7.8 Mobile releases

A separate workflow builds the Capacitor apps and uploads them to TestFlight and to Google Play's internal track (Fastlane is the usual tool). Store review takes days, so the mobile apps must always work with the current API **and** the previous one: version the API (`/api/v1` exists) and never break a version still in the stores.

### 7.9 A note on CI cost

The Playwright jobs run on Windows runners, which GitHub bills at twice the Linux rate, and iOS builds need macOS runners at about ten times. On a private repository the included allowance will run out; budget for it, or check GitHub's non-profit plan.

---

## 8. The options, compared

At about 5,000 monthly learners. "Free when idle" means paying nothing for the API while nobody uses the app.

| Option | Grows by itself | Free when idle | Effort to run | Cost a month | Verdict |
| --- | --- | --- | --- | --- | --- |
| **A. Cloudflare + Cloud Run + Neon + R2** | yes, 0 to hundreds of copies | yes | medium | $15–35 | **Recommended** |
| **B. Vercel (app + API) + Neon + R2** | yes | yes | low | $30–45 | Good and simplest; runs Express natively now; dearer at scale; costs harder to predict |
| **C. Railway (API + database)** | in size only; more copies by hand | yes (sleeping) | lowest | $25–40 | Fine for the demo; its database is less managed |
| **D. Render** | yes, on paid plans | no (fixed sizes) | low | $30–60 | Predictable, but you pay for idle |
| **E. Fly.io** | yes | yes (auto stop) | medium | about $45 | Capable, but it is closing its Bucharest region and keeping six, Frankfurt among them |
| **F. One rented server** (Hetzner and similar) with Docker Compose | no | no | high: you are the operations team | $5–20 | Cheapest and fully EU-owned; no automatic scaling, no failover |
| **G. AWS** (Fargate + Aurora + S3 + CloudFront) | yes | partly | highest | $60–100 before traffic | Powerful; too much to operate now. App Runner, its simple option, closed to new customers in April 2026 |

Why A over B: your API is written as a long-running server (a connection pool, an in-memory cache, a clean shutdown). A container runs it exactly as it runs on your machine, and the image is portable. On Vercel it runs as a function, which works, but ties the deployment shape to one vendor.

Why not "containerise everything and put it on one platform": it works, but you would pay a container to serve files that a CDN serves better and for free, and you would run the database yourself.

**If the DPO requires EU-owned vendors only:** the same shape works with Scaleway (serverless containers and managed PostgreSQL) or a Hetzner server, and Bunny.net for CDN and storage. You lose some polish and the generous free tiers, not the design.

---

## 9. Costs

### 9.1 Unit prices (December 2026)

| Service | Free allowance | Then |
| --- | --- | --- |
| Cloudflare static files | unlimited | free |
| Cloudflare Worker (`/api` requests) | 100,000 a day | $5 a month for 10 million, $0.30 per extra million |
| Cloudflare R2 storage | 10 GB | $0.015 per GB-month |
| Cloudflare R2 downloads | unlimited | **$0** |
| Cloudflare security | DDoS protection, free managed rules, one rate-limit rule | paid plans add the full rule sets |
| Cloud Run (Frankfurt) | 180,000 vCPU-seconds and 2 million requests a month | $0.000024 per vCPU-second, $0.40 per million requests |
| Cloud Run, one copy kept warm | — | about $13 a month |
| Neon (Launch) | a free plan exists (100 compute-hours per project) | $0.106 per compute-unit hour, $0.35 per GB-month, restore history $0.20 per GB-month |
| Apple Developer Program | — | $99 a year |
| Google Play | — | $25 once |
| Domain | — | about $10–20 a year |

### 9.2 Estimated monthly totals for option A

Assumptions: one learner in five is active on a given day, plays about 10 minutes and causes about 30 API requests. These are my estimates; a load test will give you real numbers.

| Stage | Monthly learners | API | Database | Cloudflare | Extras (errors, email, Redis) | **Total** |
| --- | --- | --- | --- | --- | --- | --- |
| Demo / pilot | up to 500 | $0 | $0–5 | $0 | $0 | **$0–10** |
| Early | 5,000 | $0–15 | $10–15 | $0–5 | $0 | **$15–35** |
| Growing | 50,000 | $20–40 | $45–85 | $5–30 | $30–50 | **$100–200** |
| Large | 500,000 | $200–300 | $350–700 | $60–300 | $100–300 | **$700–1,600** |

That is well under one cent per learner per month at every stage, and it falls back by itself in a quiet month, which is what you asked for.

**What can surprise you:** an attack or a bug in a retry loop (hence the maximums in 7.5), a database that never sleeps because something polls it, logs kept too long, and CI minutes.

**Once the NGO is registered**, ask about Cloudflare's Project Galileo, Google for Nonprofits cloud credits, GitHub for Nonprofits and Apple's fee waiver before paying list prices. These programmes usually check the organisation's registration through a partner, which takes time, so apply early. I have not checked each programme's rules for Romania.

**The NGO also matters legally.** It becomes the data controller: the body that signs the vendors' data-processing agreements, publishes the privacy notice and answers learners' requests. Open every account (Cloudflare, Google Cloud, Neon, the stores, the domain) in its name, and do not register real learners before it exists.

---

## 10. Pros and cons of the recommendation

**Pros**

- Costs follow real use, from almost nothing to large, with no re-architecture in between.
- The code barely changes: same Angular, same Express, same SQL, same one-origin security.
- Each piece is replaceable: the container moves to any host, PostgreSQL to any PostgreSQL, R2 speaks the S3 protocol.
- Media downloads are free, the usual killer cost of an audio-and-animation app.
- Animations as data (section 4.6) make that media small, let every learner see their own character, and let new scenes ship without an app release.
- Learners in Romania and Hungary get the app from a nearby Cloudflare city, and the data stays in Frankfurt.
- Strong protection (DDoS, firewall, rate limits) from the first day, on a free plan.

**Cons**

- Three vendors to learn and three bills, instead of one.
- Cold starts on the API, until you pay to keep one copy warm.
- The API and the database sit on different clouds (a few milliseconds, and one more thing to explain to a DPO).
- All three vendors are US companies with EU regions; a strict "EU-owned only" policy would push you to option F.
- Pay-per-use needs discipline: limits and alerts are not optional.
- Google Cloud's console is more complex than Railway's or Vercel's.
- Dynamic character animation moves cost from servers to people and devices: more art to draw (each part, each view), scenes authored without a visual editor at first, and frame rate on weak phones to measure.

---

## 11. Short setup guide

Each step is small. Nothing here should be run before D-007 is decided and the deployment is approved.

**Phase 0 — decisions and accounts**

1. Decide D-007 (provider, EU region, budget, domain) and record it.
2. Register the domain. Create the Cloudflare, Google Cloud and Neon accounts in the NGO's name, with 2-factor sign-in, and sign each vendor's data-processing agreement. Apply to the non-profit programmes and request the D-U-N-S number. Until the NGO exists, a staging environment with synthetic data only can run on a team account.

**Phase 1 — a private staging environment (enough for the sponsor demo)**

3. **Database:** create a Neon project in Frankfurt (PostgreSQL 18). Keep two addresses: the pooled one for the API, the direct one for migrations. Run `npm run migrate` against it, and publish the content.
4. **API image:** add `Backend/Dockerfile` (two stages, a non-root user, `npm run build`, start with `node dist/src/server.js`). Test it locally with `docker run`.
5. **Cloud Run:** push the image to Google Artifact Registry and deploy it, roughly:
   `gcloud run deploy pod-api --image … --region europe-west3 --min-instances 0 --max-instances 3 --memory 512Mi --set-secrets DATABASE_URL=…`
   with `NODE_ENV=production`, `HOST=0.0.0.0`, `CORS_ORIGINS=https://<your domain>` and the right `TRUST_PROXY`.
6. **Media:** create the R2 bucket (EU jurisdiction) and connect it to `/media`.
7. **Frontend and router:** deploy the Angular build (`dist/pod-frontend/browser`) as a Cloudflare Worker with static assets and the small `/api` router of section 4.1. Add the no-cache rule for `index.html`, `ngsw.json` and `ngsw-worker.js`.
8. **Domain and protection:** point the domain at the Worker; turn on "always HTTPS", HSTS and the free managed rules; add a rate-limit rule on `/api/v1/auth/*`; protect staging with Cloudflare Access so only invited people can open it.
9. **Check:** run `npm run e2e:offline` and the browser tests against staging. This closes the open point "the host's rules for the service worker are untested".

**Phase 2 — the pipeline**

10. Add a deploy workflow to GitHub Actions: build and scan the image, migrate, deploy to staging, smoke test; production behind a manual approval. Sign in to Google with OIDC, not a stored key.
11. Add the uptime check, error tracking, budget alerts and the weekly backup dump. Do one restore test.

**Phase 3 — before real learners**

12. Server authority (SEC-001), password reset and email verification, shared rate limits, data export, the legal reviews of section 6, an external security test, and a load test.

**Phase 4 — mobile**

13. Android first as a Trusted Web Activity, or Capacitor for both stores, with the header-token sign-in for native apps and the media packs in app storage. Then the store listings and their privacy forms.

**Phase 5 — growth features**

14. Characters and scenes as data (section 4.6): the scene-script format and its schema, the parts catalogue with the two builds and free colours, the existing roleplay scene converted as the proof, the content checks in CI, and a frame-rate measurement on a mid-range Android phone. The authoring preview page comes later.
15. Generated lessons (section 4.7): the item bank and the lesson templates as content, the attempts and per-item tables, the composer on the server, and the planned-lessons buffer on the device.
16. Classes and teachers; media packs with the offline budget; weekly leagues; later the Redis store, races and prizes.

---

## 12. Decisions this proposal needs

Nothing below is recorded as a decision yet. "Where it stands" is the owner's direction of 2026-12-23.

| Decision | My recommendation | Where it stands |
| --- | --- | --- |
| Hosting and region (D-007) | option A, in Frankfurt | owner leans to A |
| US vendors with EU regions, or EU-owned only | US vendors with EU regions, with their data agreements, unless the DPO objects | **open**: choosing A accepts US vendors, so ask the DPO before real learners |
| Cold starts | accept for the pilot; keep one copy warm (~$13 a month) for the public launch | open |
| Native apps | browser for the demo, Android next, iOS for the public launch | agreed in principle |
| Sign-in for native apps | the session token in a header, kept in the phone's secure storage | open (backend) |
| Character customisation | free colours as checked colour codes, two builds on one skeleton, a small set of clothes, two views | owner: free colours, boy or girl, some clothes. Open: skin as a free colour or a natural range; clothes shared by both builds |
| Animation engine | own engine now; formats that do not mention SVG, so the renderer can change after a measurement | open |
| Who writes scenes and lessons | developers write the templates; a preview tool later | owner: the same |
| How lessons are generated | the server plans the next lessons from reviewed, recorded items; the device plays them | owner: POD's own generator, lessons adapted to each learner. Open: where it runs, and whether it uses AI |
| Offline budget | current and next chapter of media, 150–200 MB cap, a switch in Settings; five planned lessons | open |
| Server authority (SEC-001) | before any real learner, and before any ranking | open |
| School accounts | classes with codes, the school as controller | open |
| Redis and realtime | when needed (both are deferred by `AGENTS.md` today) | open |

---

## Sources

Pricing and platform facts (checked December 2026):

- Cloudflare R2 pricing — https://developers.cloudflare.com/r2/pricing/
- Cloudflare Workers pricing — https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Workers static assets, billing — https://developers.cloudflare.com/workers/static-assets/billing-and-limitations
- Cloudflare Containers pricing — https://developers.cloudflare.com/containers/pricing/
- Cloudflare WAF and plans — https://developers.cloudflare.com/waf/ and https://developers.cloudflare.com/plans/
- Google Cloud Run pricing — https://cloud.google.com/run/pricing
- Neon pricing and plans — https://neon.com/pricing and https://neon.com/docs/introduction/plans.md
- Neon regions and PostgreSQL versions — https://neon.com/docs/introduction/regions and https://neon.com/docs/introduction/roadmap
- Fly.io pricing and region consolidation — https://fly.io/pricing/ and https://fly.io/blog/the-region-consolidation-project/
- Railway pricing — https://railway.com/pricing and https://docs.railway.com/pricing/plans
- Render pricing and regions — https://render.com/pricing and https://render.com/docs/regions
- Vercel pricing and Fluid compute — https://vercel.com/docs/pricing and https://vercel.com/docs/fluid-compute/pricing
- AWS App Runner closing to new customers — https://builder.aws.com/content/3GTDvDPpeAoes8agF2E06hlgJEK/choosing-aws-serverless-compute-in-now-that-app-runner-is-winding-down
- GitHub Actions billing — https://docs.github.com/en/billing/managing-billing-for-github-actions/about-billing-for-github-actions

Mobile and offline:

- Capacitor cookies and HTTP — https://capacitorjs.com/docs/apis/cookies and https://capacitorjs.com/docs/apis/http
- WebKit storage policy — https://webkit.org/?p=14403
- Storage quotas and eviction (MDN) — https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Google Play Families policy — https://support.google.com/googleplay/android-developer/answer/9893335

Animation:

- Rive data binding and runtime asset swapping — https://rive.app/docs/runtimes/web/data-binding and https://rive.app/docs/game-runtimes/unity/runtime-asset-swapping
- Rive pricing and "no runtime fees" — https://rive.app/pricing and https://rive.app/blog/rive-s-new-9-mo-plan
- Spine purchase and licences — https://esotericsoftware.com/spine-purchase and https://en.esotericsoftware.com/spine-editor-license
- dotLottie theming and slots — https://docs.lottiefiles.com/en/format/dotlottie/interactivity

Legal:

- Children's digital consent, Romania — https://childreninthedigitalworld.twobirds.com/home/romania
- Children's digital consent, Hungary — https://childreninthedigitalworld.twobirds.com/home/hungary
- Romania's digital age of majority bill — https://cms.law/en/rou/legal-updates/romania-approves-draft-law-creating-stricter-rules-for-protecting-children-online
- EU–US Data Privacy Framework appeal — https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law-blog/20251201-european-court-of-justice-to-review-challenge-to-eu-us-data-privacy-framework
