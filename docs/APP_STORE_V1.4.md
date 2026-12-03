# App Store page for version 1.4 (en-US)

Paste each field into App Store Connect as it is. Every field is within Apple's limit; the character count is next to each heading.

This replaces the 1.3.0 text in `AppStore_V1.3.0/Metadata.en-US.json`.

**What changed from 1.3.0:**
- It now says 11 games instead of 8.
- It adds the new games, the guides, the daily goal, the sticker rewards and the free trial games.
- **It explains the one-time unlock.** The old text said "no subscriptions" but never mentioned the purchase at all. Apple expects the description to say which content costs extra.

---

## App name (30): unchanged

ABC Touch and Move

## Subtitle (27 / 30)

Alphabet Games for Toddlers

*Why:* Apple's search reads the name, subtitle and keywords together. "Alphabet", "games" and "toddlers" are among the words parents search for most, and none of them was in the name or the old subtitle. Alternatives: "Learn ABC Letters & Tracing" (27).

## Keywords (97 / 100)

```
preschool,kids,learning,letters,kindergarten,tracing,bingo,memory,matching,dress up,monster,train
```

*Why:*
- **No repeats.** Words already in the name or subtitle (abc, alphabet, games, toddler) are left out, because Apple indexes those already.
- **Commas without spaces**, so no characters are wasted.
- **No "phonics".** The app teaches letter names, not phonics, so that keyword would bring the wrong parents.

## Promotional text (142 / 170)

New: Hungry Monster, Memory Cards and Alphabet Train! Every game now shows little ones how to play, with a pointing hand and a friendly voice.

*This field can be changed at any time without a new app review.*

## What's New in this version

Three new games!
- Hungry Monster: feed the monster the cookie with the right letter.
- Memory Cards: flip cards to match each letter with its picture.
- Alphabet Train: put the missing letters back on the train.

Every game now teaches itself. A pointing hand shows the move, a friendly voice explains it, and a "?" button plays the help again.

Also new:
- Spoken cheers like "Good job!" and "You did it!" in every game.
- A daily goal of three stars, and a streak for every day in a row.
- Today's letter comes first in the letter games.
- Touch & Move now plays in short rounds that grow as your child does.
- Brighter celebrations when a game is won.
- Kids can no longer swipe out of a game by accident.

## Description (about 2,450 / 4,000)

Little fingers, big discoveries. ABC Touch and Move brings letters and colors to life through touch, sound and play.

Made for toddlers and preschoolers, eleven colorful games invite children to listen, match, trace and discover at their own pace. Every game shows them how to play with a pointing hand and a friendly voice, so even children who can't read yet can jump right in.

ELEVEN WAYS TO PLAY

- Touch & Move: drag each letter to its home, in short rounds that grow with your child.
- Picture Match: find the letter that starts each picture.
- Bubble Pop: listen for a letter and pop its bubble.
- Letter Tracing: follow the arrow to trace each letter.
- Peekaboo: watch where a letter hides, then find its door.
- Image Lanes: draw a line from each letter to its picture.
- Color Closet: listen for a color and dress a friendly character.
- Alphabet Bingo: find the called letters and make a line.
- Hungry Monster: feed the monster the cookie with the right letter.
- Memory Cards: flip cards to match each letter with its picture.
- Alphabet Train: put the missing letters back on the train.

GENTLE, CHEERFUL AND NEVER STRESSFUL

There are no timers and no game-over screens. A wrong answer brings a gentle hint, never a penalty. Real recorded voices name each letter and word, cheer children on, and celebrate every win with confetti.

A REASON TO COME BACK

- A daily goal of three stars and a streak for every day in a row.
- A letter of the day that leads the letter games.
- Stickers to collect in a sticker book, and a pet that grows as your child plays.
- Games that get a little harder as your child masters them.

MADE FOR FAMILIES

- Three games are free to play: Touch & Move, Bubble Pop and Letter Tracing.
- Every other game can be tried once for free.
- One in-app purchase unlocks all eleven games, and every game added in the future. It is a single payment, not a subscription.
- No ads, no accounts and no data collection.
- Purchases, settings and outside links are behind a grown-up check.
- Works offline. Every recording is built into the app.
- Large touch targets and a gentle design for small hands.

Bring a little more play to learning the ABCs.

---

## New screenshots worth adding

The current 18 screenshots show only the original 8 games. Lead with what a parent should notice first:

1. **Hungry Monster** with the guide hand dragging a cookie to its mouth.
   - Caption: "Feed the monster its letter!"
2. **Alphabet Train** mid-play.
   - Caption: "Put the letters back on the train"
3. **Memory Cards** with a matched pair.
   - Caption: "Match each letter to its picture"
4. **Any game with the hand and the "?" button showing.**
   - Caption: "Every game shows them how to play"
5. **Home** with the daily goal and streak.
   - Caption: "A little ABC practice every day"
6. **A win celebration with confetti.**
   - Caption: "Cheers and confetti for every win"

**Take these after the Codex art for Hungry Monster and Alphabet Train is wired in**, so the screenshots show the final look.

## Check before publishing

1. **Unlock price:** confirm the price in App Store Connect matches the "One-time purchase" label in the app.
2. **Family Sharing:** if you turn it on for the unlock, add "Family Sharing included" to Made for Families. Parents look for it.
3. **"No data collection":**
   - The app has no analytics or tracking SDKs, so this is true.
   - It must match the App Privacy answers in App Store Connect ("Data Not Collected").
   - The support link is a mailto link, so it doesn't collect anything.
