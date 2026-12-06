# Devpost write-up: Not On The List

> A draft to paste into Devpost. Change anything that doesn't sound like you. Fill in the [brackets] before submitting.

**Tagline (one line):**
Work the door of a club with a secret guest list. Every night, a new rule to crack.

---

## Inspiration

Everyone has stood in a queue outside a club wondering why *that* person got in and they didn't. We turned that into a puzzle. The bouncer's rule is secret, the line is the evidence, and you have one night to work it out. It plays like the "one puzzle a day" games people share every morning, but the puzzle is a deduction, not a word.

## What it does

Every night a new post appears in the subreddit. Sixteen guests queue at the rope. Each is a little cartoon person with a build, an outfit colour, a pattern, and maybe a hat, eyewear or something in their hands.

- **Swipe** each guest in or away. The owner tells you if you were right, and every guest goes on your evidence board.
- **Call it** when you think you know the rule, then prove it on six test guests. Get all six right and you've cracked the night.
- **Fewer guests is better.** A failed call costs 3 and a hint costs 2. Three failed calls and you're busted.
- **Difficulty climbs through the week,** from Easy on Monday ("wear green") to Devious on Saturday ("are tall or don't carry anything").

## How it fits the judging

**Delightful UX**
- **Guests feel alive:** they walk in, blink, look around, and react to your call.
- **The door has drama:** it swings open with a burst of music and party lights, and the rope unhooks.
- **The street moves through the night:** a clock on the club wall runs from 10 PM to 4 AM as the line moves, and the sky darkens.
- **Easy on every device:** you can swipe, tap or use the arrow keys, and there are haptics on phones.
- **Hints that help without spoiling:** they say which part of the guest matters, never the answer.

**Polish**
- **No audio files:** every sound is synthesized in the browser, so the game loads fast and mute covers everything.
- **Reduced motion is respected.**
- **The feed view is light:** it shows a living guest and your streak without loading the full game.
- **Wrong calls are recoverable:** a failed exam adds its guests to the evidence board, so even a mistake teaches you something.

**Reddit-y**
- **A new post every night,** made automatically by a scheduled job.
- **Comment your result** in one tap. You get a spoiler-free emoji grid and a rank flair: Rookie → Bouncer → Head of Door → Velvet Legend.
- **"Tonight's sharpest":** a leaderboard on every post, plus a chart of how the whole subreddit did.
- **Share** copies your result with a link back to tonight's post.

**Daily content**
- **New every night, forever:** the puzzles are generated, not hand-written.
- **Fairness is checked in code:**
  - The game enumerates every rule its grammar can express, across all 1,728 possible guests.
  - It builds each night's line so every guest splits the remaining theories roughly in half.
  - It picks the exam to catch any theory that's wrong on at least 10% of guests.
- **Habit features:** streaks, a 7-day strip and a "your streak is at risk" reminder bring people back.

## How we built it

- **Devvit Web:** React 19, Tailwind 4 and Vite for the client; Hono on Node 22 for the server; Redis for plays, streaks and leaderboards.
- **Shared rules:** the game is a pure reducer shared by client and server. The client plays it, and the server replays your moves before a score counts, so scores can't be faked.
- **Puzzle generator:**
  - picks a balanced rule for the day's difficulty (it admits 30–70% of guests)
  - builds the line to be as informative as possible
  - picks an exam that tells close theories apart
- **Cartoon guests:** drawn as SVG and animated with CSS.

## Challenges

- **Making a generated puzzle feel fair.** Early versions allowed "theories" that differed from the secret only on a handful of rare guests, so no short exam could tell them apart. We now treat a theory as wrong only if it misjudges at least 10% of guests.
- **Reddit's runtime.** We made comment posting safe to retry, so a network blip can't post twice or lock you out. Old saves upgrade cleanly.
- **Making blobs into people.** The first guests were shapes. Players wanted people, so builds became short, tall and broad, and the rule wording followed.

## What we're proud of

The game knows every theory you could hold, and it's built so you can always work the rule out from what you've seen.

## What's next

- Weekly themed nights (fancy dress, VIP night).
- Community-submitted rules, voted on in the comments.
- A "door history" archive to replay past nights.

---

## Links

- **Subreddit:** https://www.reddit.com/r/notonthelist_sj_dev/
- **Demo post:** https://www.reddit.com/r/notonthelist_sj_dev/comments/1yd3d9s/
- **App:** https://developers.reddit.com/apps/notonthelist-sj
- **Code:** https://github.com/Sahaj1207/not-on-the-list
- **Video:** https://youtube.com/shorts/czjWz2wGlUQ

## Built with

devvit, react, typescript, tailwindcss, vite, hono, redis, node.js
