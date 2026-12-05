# Not On The List

**A daily deduction game on Reddit. You work the door of a club. The owner has a secret guest list rule. Work it out before the night ends.**

Every night at midnight UTC a new post appears in the subreddit. Sixteen guests queue at the velvet rope. Swipe them in or turn them away, see who you got wrong, and work out the rule. When you think you have it, call it and prove it on six more guests.

> Built with Devvit Web for Reddit's Game of the Day hackathon.

---

## How to play

1. **Look at the guest.** Every guest has a build (short, tall, broad), an outfit colour (yellow, blue, pink, green), a pattern (plain, stripes, spots), and may wear a hat or eyewear and carry something.
2. **Let them in or turn them away.** Swipe right or tap **Let in**; swipe left or tap **Nope**. The owner tells you if you were right, and every guest goes on the evidence board.
3. **Call it.** After at least 3 guests, tap **I've cracked the rule**. You then face 6 test guests. Get all 6 right to win the night.
4. **Score.** Your score is how many guests you needed, and lower is better.
   - A failed call adds 3.
   - A hint adds 2, and there are up to 2 per night.
   - Three failed calls, or running out of line, and you're busted.

A rule might be *"Only guests who wear green"* on a Monday, or *"Only guests who are tall or don't carry anything"* on a Saturday.

### The week

Difficulty climbs through the week, like a newspaper puzzle:

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|
| Easy | Easy | Medium | Tricky | Tricky | Devious | Tricky |

- **Easy:** one plain rule.
- **Medium:** one negated rule.
- **Tricky:** two plain rules joined by AND or OR.
- **Devious:** one plain and one negated rule joined.

---

## What makes it fair

The puzzle is generated, not hand-written, so fairness is checked in code.

- **Every possible rule is enumerated.** There are 1,728 possible guests, and the rule grammar covers every single condition and every AND/OR pair. Rules that admit exactly the same guests are merged, so the game knows every theory a player could hold.
- **Each guest is picked to teach something.** The line is built so that each new guest splits the theories that are still possible roughly in half. It also keeps the number let in and turned away close to even.
- **The exam can't be passed by a near miss.** The six test guests are chosen to catch any theory that gets at least 10% of guests wrong. If your theory is wrong in a way that matters, the exam finds it.
- **Rules are balanced.** A secret rule admits between 30% and 70% of all guests, so "let everyone in" never works.
- **Hints never give it away.** They narrow down which part of the guest matters ("it's about what they wear"), never the value.

## Reddit features

- **A new post every night**, made by a scheduled job. Moderators also get a menu item to post tonight's list if one is missing.
- **Playable in the feed.** The inline view shows a living guest, the night's difficulty and your streak, plus a warning when your streak is at risk.
- **Comment your result.** One tap posts your spoiler-free grid as a comment from your account, once per night. Your rank shows as flair: Rookie, Bouncer, Head of Door, Velvet Legend.
- **Tonight's sharpest:** a leaderboard on each night's post, plus a chart of how everyone did.
- **Share** copies your result with a link back to tonight's post:

  ```
  Not On The List #5 🚪 cracked in 16

  🟩🟥🟩🟥🟥🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩 🔑

  Can you work the door? https://www.reddit.com/r/…/comments/…/
  ```

## Polish

- **Guests:** cartoon people who walk in, blink, look around, and react when you let them in or turn them away.
- **The street:** a club front with neon and party bulbs, and people dancing behind the windows. A clock runs from 10 PM to 4 AM as the line moves, and the sky darkens.
- **The door:** it swings open with a burst of music and party lights. The rope unhooks to let guests through.
- **Sound and haptics:** sound is synthesized in the browser, so there are no audio files to load. Both follow the mute button.
- **Progress:** streaks, best streak, a 7-day strip, and how your scores are spread.
- **Accessibility:** works with mouse, touch and keyboard (← / →), and respects reduced-motion settings.

---

## Tech

- **Devvit Web** (Reddit's developer platform)
- **React 19, Tailwind CSS 4, Vite** for the client
- **Hono** on Node 22 for the server
- **Redis** for plays, streaks and leaderboards

```
src/
  client/   React app: game.html (expanded view), splash.html (feed view)
  server/   Hono routes, the daily post job, Reddit and Redis access
  shared/   The game itself: guests, rules, puzzle generation, play logic
```

The game logic lives in `src/shared/game` and runs on both sides. The client plays it, and the server replays the same moves to check a score before it counts.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Playtest on your test subreddit (uploads on every change) |
| `npm run dev:local` | Run the game locally in a browser, with an in-memory store |
| `npm run build` | Build client and server |
| `npm run test:types` | Type-check |
| `npm run lint` | Lint |
| `npm run test:unit` | Unit tests for puzzle fairness, scoring and the service |

## License

See [LICENSE](LICENSE).
