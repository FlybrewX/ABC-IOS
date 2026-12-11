# ABC Touch Move: how much will parents pay?

Date: 2026-12-10

## What this is and isn't

No parents have been asked yet. This document has three parts:

1. **Desk research:** what parents already pay for similar apps today.
2. **A starting price** based on that research.
3. **A survey and an in-app test** to get real numbers from real parents.

## What we're selling

- 14 alphabet games for ages 2 to 6. Landscape. No ads, no login, no tracking.
- 3 games are free forever: Touch & Move, Bubble Pop and Tracing.
- 11 games unlock with one non-consumable purchase, `com.flybrewx.abc.fullunlock`.
- A child can try each locked game once before they hit the paywall.

## Part 1: what similar apps charge (US App Store, Dec 2026)

### One-time unlock, alphabet apps

| App | What the purchase gets | Price |
|---|---|---|
| ABC: Learn English Alphabet | Premium | $0.99 |
| 123 Kids Fun Alphabet | Unlock all games | $3.99 |
| Alphabet Learning (VKids) | Unlock all letters | $4.99 |
| Alphabet World | Full version | $4.99 |
| Abc English Kids | Lifetime access | $5.99 |
| Learning ABC Alphabet | Paid app | $6.99 |
| Endless Alphabet (best-known brand) | One-time | $8.99 |
| ABC Tracing and Phonics | Unlock forever | $29.99 |
| Baby ABC Alphabet & Phonics | Lifetime premium | $69.99 |

**The typical price is $3.99 to $6.99. Endless Alphabet sets the ceiling at $8.99.**
The $29.99 and $69.99 prices are outliers. They are usually a fallback offer shown
to parents who decline a subscription.

### Subscription apps, for reference

ABCmouse, Lingokids, Sago Mini and Toca Boca Jr. all cost about $6 to $15 a month.
Khan Academy Kids is free and has no paid tier. That makes it the "why pay at all?"
benchmark many parents have in mind.

### What the research says about parents

- Parents look at **educational value first and price second**. In a 2013 PBS KIDS
  survey, about 80% considered educational content and about 56% considered price.
  The survey is old, but the order fits our paywall: lead with learning, not cartoons.
- Higher-income parents buy more paid apps (Joan Ganz Cooney Center).
- Parents are commonly said to prefer one-time purchases over subscriptions for
  kids' apps. This claim is mostly opinion; no rigorous study backs it. Our current
  single unlock is the safe choice for a 14-game alphabet app.

## Part 2: starting price

**Done on 2026-12-10:** the unlock went from $0.99 ($0.70 to us) to $4.99 ($3.50 to us),
with the US as base price and other countries converted automatically by Apple.

**Launch at $4.99, then test $6.99.**

- $4.99 sits in the middle of the cluster of one-time ABC unlocks, so the paywall
  won't look out of line.
- With 14 games and no ads, the app plausibly offers more than the $3.99 to $4.99
  apps, which is the case for testing $6.99.
- Stay under $8.99, Endless Alphabet's price, until reviews and ratings back up a
  premium price.
- Don't go below $3.99. At $0.99 to $2.99, a 2-to-6 app earns almost nothing per
  buyer after Apple's 15% Small Business cut, and a price that low can signal
  low quality.

Revenue check: if $6.99 converts at least 72% as well as $4.99, it earns more.

## Part 3: get real answers from parents

### A. Survey (about 3 minutes, 100+ parents)

**Who to ask:** parents with a child aged 2 to 6 who owns or uses an iPad or iPhone.

**Where to find them:**
- Paid panels, for fast and clean results: Prolific, PickFu or Pollfish. Expect
  roughly $1 to $3 per response. Screen for parents of 2-to-6-year-olds.
- Free, slower and more biased: parenting Facebook groups, local mom/dad groups,
  preschool newsletters, and existing users through a link in Settings. Check each
  group's rules before posting.

**Before the questions:** show 3 store screenshots and one line:
"An alphabet app with 14 games for ages 2 to 6. 3 games are free. Unlock all 14
once, forever. No ads, no subscription."

**Screener**
1. How many children aged 2 to 6 live in your home? (0 = end the survey)
2. Has your child used a learning app in the last month? (Yes / No)
3. In the last year, have you paid for an app for your child? (Never / Once / 2 to 5 times / More than 5 times)

**Price questions (Van Westendorp).** Each is an open dollar amount.
4. At what price would this unlock be **so cheap** that you'd doubt its quality?
5. At what price would it be **a bargain**, a great deal for the money?
6. At what price would it start to feel **expensive**, though you'd still consider it?
7. At what price would it be **too expensive** to consider at all?

**Purchase intent at set prices.** Randomize the order. Each is on a 5-point scale
from "definitely would not" to "definitely would".
8. Would you pay **$2.99** to unlock all 14 games?
9. … **$4.99**?
10. … **$6.99**?
11. … **$9.99**?

**Model and value**
12. Which would you rather have? (one-time unlock / $1.99 a month / $14.99 a year / free with ads)
13. What would make it worth more to you? Pick up to 2. (progress report for parents /
    more games / phonics and reading / offline / multiple children / printable sheets)
14. What's the most you've ever paid for one kids' app? (open dollar amount)

**Profile:** child's age, household income band, country.

### How to read the results

- **Van Westendorp:** plot, for each price, the share of parents who answered "too cheap",
  "bargain", "expensive" and "too expensive". Where the "too cheap" and "too expensive"
  lines cross is the optimal price. The span between the "bargain" and "expensive"
  crossings is the acceptable range.
- **Purchase intent:** count "definitely would" plus half of "probably would". Then
  calculate price × that buy rate for each price. The highest result is the best
  survey-based price.
- Treat stated intent as a ceiling. Parents say they'll buy more often than they
  actually do.

### B. In-app test: real behaviour, the best evidence

Surveys tell you what parents say; a live test shows what they do.

1. In App Store Connect, add a second non-consumable unlock product at $6.99 next
   to the current one.
2. On first launch, put each new install at random into the A ($4.99) or B ($6.99)
   group and save the group. Show that group's product on the paywall. Restore must
   accept either product ID.
3. Track: paywall views, purchases and refunds per group. Keep any analytics
   privacy-safe for a Kids category app: no third-party trackers, aggregate counts only.
4. Run the test until each group has about 300 paywall views, then keep the price
   that earns more per paywall view.

Note: App Store Product Page Optimization only tests store page images and icons,
not prices, so the in-app split is the way to test price.

## Sources

- App Store listings: [Abc English Kids](https://apps.apple.com/app/id6768903765),
  [ABC Tracing and Phonics](https://apps.apple.com/us/app/abc-tracing-and-phonics/id1573406214),
  [ABC: Learn English Alphabet](https://apps.apple.com/hn/app/abc-learn-english-alphabet/id1671337696?l=en-GB),
  [Learning ABC Alphabet](https://apps.apple.com/us/app/learning-abc-alphabet/id1200251737),
  [123 Kids Fun Alphabet](https://apps.apple.com/us/app/id496816849),
  [Alphabet Learning](https://apps.apple.com/cy/app/alphabet-learning/id1201590165),
  [Baby ABC Alphabet & Phonics](https://apps.apple.com/app/id1638412290)
- [Kids' learning app prices 2026](https://besteducationalappsforkids.com/kids-learning-app-data-2026/)
- [What kids learning apps cost in 2026](https://learningappforkids.com/blog/kids-learning-apps-cost)
- [Best apps for toddlers 2026](https://www.weekend.com/post/best-apps-for-toddlers)
- [Making sense of children's educational apps (PBS KIDS survey)](https://www.gamedeveloper.com/business/making-sense-of-children-s-educational-apps)
- [Educational content apps for children (Cooney Center)](https://appdevelopermagazine.com/educational-content-apps-for-children/)
- [In-app purchase psychology for educational apps](https://winsomemarketing.com/edtech-marketing/in-app-purchase-psychology-for-educational-apps-what-parents-will-actually-pay-for)
- [RevenueCat: monetizing kids apps](https://www.revenuecat.com/blog/growth/whats-the-best-way-to-monetize-kids-apps/)
