# Snap Ledger

Your money, sorted, without the busywork. A personal expense ledger for iPhone that
runs entirely on the phone.

- **Convenient.** Payments log themselves from your bank's alert emails (DBS, PayLah!,
  Citi so far), with the merchant, card and category filled in. For anything else, snap
  a screenshot or PDF statement and it's read on the phone.
- **Insightful.** Your budget becomes what you can spend today. See where the month will
  end, what each day did to it, and why you're short if you are.
- **Robust.** Paid for friends or work? Their share is tracked as owed to you, not your
  spending, and your balances still match your bank app. Card bills and transfers aren't
  counted as spending either, and duplicates are caught.
- **Private.** Your data stays on the phone: no sign-up, no ads, no AI service.

## Put it online (GitHub Pages, free)

1. Sign in at github.com (or create a free account).
2. Create a new repository named `snap-ledger`, set to **Public**.
3. On the empty repo page, click **uploading an existing file**. Drag in everything
   inside this folder (the files and the `icons`, `img`, `fonts` and `lib` folders, not the outer
   folder itself). Click **Commit changes**.
4. Go to **Settings > Pages**. Under "Build and deployment", set Source to
   **Deploy from a branch**, Branch to **main** and folder **/ (root)**. Save.
5. After a minute the site is live at `https://YOUR-USERNAME.github.io/snap-ledger/`.

## Install on your iPhone

1. Open that address in **Safari**.
2. Tap **Share** (behind **•••** on newer versions of Safari), then **Add to Home Screen**.
3. Open it from the new home-screen icon while online once, so it can finish
   downloading the text reader. After that it works offline.

Always open it from the home-screen icon. Its data is kept separately from Safari.

## Choose how deep to go

The first time you open it, four short pages show what it does, and you can play with each one: spend from a
made-up allowance, add payments from email, and drag the month towards its target. To show them to someone else,
open **Settings > About and scanning > Show Snap Ledger to a friend**. They only use made-up figures, and the last one can
share the link.

Then pick how much you want from the app. You can change this any
time in **Settings > Your setup**, and nothing you've entered is lost.

- **Track spending:** see where your money goes, by category and card.
- **Stick to a budget:** plus monthly budgets and how much you can spend each day.
- **Save and plan:** plus a savings target, balances that match your bank, transfers,
  paybacks and where the month will end.

## Finding your way around

The app opens on **Stats**, followed by Ledger, Scan, Budget and Cards. **+** floats above the tabs on every screen.
A number on Scan shows how many bank email payments are waiting. A small **i** beside a title explains the
figures under it.

**Undo** is the arrow at the top left of every screen. It takes back any change, one step at a time: an entry added,
edited or deleted, a budget, a card, a confirmed balance, or a whole batch of approved payments, which go back to
the list to review. The message after each change has Undo too. It covers up to 50 steps until the app is closed.
Restoring a backup can't be undone.

The **Ledger** always shows filters for your cards and categories. Tap the magnifying glass to search every month by
name, category, card, date or amount, like `kopi`, `transport dec` or `>50`. The filters apply to the results as well.

A short checklist on the Ledger walks you through setting up what you picked, one
step at a time, and ticks each step off as you do it.

## Set up your cards

Add each card in the **Cards** tab with its last 4 digits (if a card's app shows
more than 4 digits, enter the last 4). For an e-wallet, choose **E-wallet** and
leave the digits empty. You can then add screenshots from all
your cards in one go, and the app works out which card each screenshot belongs to.

## Balances and transfers

To track what you have and owe, tap **Add balance** on a card or account and copy the
figure from your bank app. From then on, spending, income and transfers move the
balance. Check it now and then. If your bank app shows the same figure, tap **Confirm**
and the card is marked as checked today, with no typing. If it's different, tap **Update**
and enter the figure, and a correction entry makes up the difference so it matches your bank again.
The pencil in a card's corner edits it, and tapping the card opens its entries.
Card payments and wallet top-ups are transfers: they move
money between your own accounts and never count as spending. Under Net, the Cards tab projects where
it will be at the end of the month: income still to come, less spending still to come if
every budget is used up.

Balances are in whole dollars, and each card keeps its cents. Tap **Net** to see it by day: Net at the end of each day over 3 months, the year to date (YTD) or everything (Max).
A dashed line runs to where the month is projected to end, and on to the end of the year in YTD and Max. Drag along the line to see a day's figure and
how much it changed that day. Each day counts from the latest balance you'd entered by then. Before
a card's first balance, its figure is worked back from that balance and the entries before it.

## Adding an entry

Tap **+** and type the merchant, or pick one you use often. Tap Next on the keyboard to move to the amount, then choose
the category and card from their lists. Picking a merchant you've used before fills both in. Beside the amount you see what the
entry leaves you for today. **Split it or get paid back** records someone else's share.

For an entry dated after today, like next month's phone plan, tick **Already paid** and pick the day you paid. It then comes off
your balance on that day, while budgets and Stats count it on the entry's own date.

## Paid for work or friends

On an expense, set **Paid back by** to Work or Friends, with the whole amount or just
their part of a split bill. Only your share counts as spending, while the card still
takes the full charge. When money comes back, record a **Payback** (or change a scanned
incoming payment to Payback) and tick what it pays for: one meal several friends are
paying back bit by bit, or all the claims covered by a lump sum from work. With nothing
ticked, a payback clears the oldest claims first. The Cards tab shows what's still owed
to you, and each claim shows how much of it has come back.

## A new budget for a new year

In the **Budget** tab, tap **+ New budget** and pick the month it starts, like January 2027. It begins
as a copy of the budget before it, with its own category amounts, monthly bills and expected income,
so you only change what's different. Each amount and the totals show how much they changed from the budget
before, in dollars and percent, including your projected savings. It applies until the next one starts. Earlier months keep the
budget they had, so Stats, savings targets and the six-month charts still measure each month
against its own budget. You can set one up ahead of time, and it takes over when its month comes.

## Monthly bills

Bills that land once a month, like rent or utilities, can be marked **Monthly** in the
Budget tab by tapping the word Daily on their row, even if each month's total comes in several payments. Stats checks them
against their own budget only and leaves them out of the daily pace, so they stay green
until they go over. If one comes in over budget, the difference comes out of what's left for daily
spending. Projected savings count each one at its budget until it comes in higher.

## Different amounts for weekdays and weekends

In the **Budget** tab, **Weekdays and weekends** gives one category, usually food, an amount a day for
weekdays and another for weekends, which can start on Friday or Saturday. Its monthly budget is worked
out from the calendar, and the daily allowance in Stats follows each day's amount, together with your
other daily categories. Each budget keeps its own amounts, so you can step them down from one month to
the next.

## Days off budget

In the **Budget** tab, **Days off budget** is a calendar where you tap days that shouldn't use your monthly
budget, like days overseas. It has its own months, so you can set days ahead or go back. A trip with dates
can fill them in with one tap, and you can still change each day. Nothing is taken off by itself. The same calendar
opens from **Day by day** on Stats.

Each day off takes its own share out of that month's daily budgets, and the other days keep theirs. Monthly
bills stay as they are. What's freed goes toward that month's Special Spending first, so gross savings and the
target stay comparable with other months, and a trip doesn't look like extra saving. Stats shows it as **Budget from days
off** under Special Spending, and net savings still match your balances. The whole amount is set aside until the month ends.
After that, whatever Special Spending didn't use counts as saved. The yearly Special Spending budget still counts
trips in full. Everyday spending on a day off still counts toward the month, unless you move it to Special
Spending. Days off don't count for or against your streak, and the week wrap adds up only the days with a
budget. A week that's fully off gets no wrap.

A short pop-up shows how it works once, the first time the app opens with daily budgets set.

## Taxis apart from buses and trains

If taxis and public transport share a category, the **Budget** tab offers **Split out taxis**. It moves
taxi and ride-hailing entries to a **Taxi** category in every month and shares each budget between the
two the way you've been spending, so your totals stay the same. New rides then go to Taxi.
Taxi stays out of the daily allowance and has its own monthly budget.

## Stats

Stats opens with today's allowance for your daily categories and what they've spent so
far, with a cheer when you've kept within it on recent days. The allowance is your daily
budget, or less when you need to make up for spending above plan or a monthly bill over
budget. It never drops below half your daily budget, and whatever that leaves unmade comes out
of the month's savings. Once you've gone past it, the panel turns red and says how far over you are. Below that is one bar
for the whole month's budget, with a marker for where today's plan is. Once you're over budget,
the bar marks where the budget was, and the figure beside it is still how far you are above
today's plan, up to the month's last day. Tap the month for the likely month end in dollars. Below
it are your categories in your own order, each with one status in words, and a switch
to see spending by card. Tap **Day by day and last six months**, or any category, to
see each day and the months before. Slide the daily spend under Savings to see where your savings
would end up, and tap **Reset** to go back to your daily budget. Savings leads with **gross savings**: income less everything except Special
Spending, projected for this month and checked against your target (expected income minus
your monthly budgets). Stick to your budgets and you hit the target, however big a one-off
purchase is. Below it, Special Spending comes off to give **net savings**, which matches your
balances and the end-of-month projection in Cards. Each month's bar is gross savings: the
solid part is net savings and the hollow part is what Special Spending took, against the
target line. At the bottom, the year so far: gross savings, less Special Spending, gives net
savings. Go back to an earlier month and the year stops there, here and under Special Spending. Tap Special Spending to see the year by category, each trip with its total and entries.

## Wraps for a week, a month and a year

When a week, a month or a year ends, a **Ready to wrap** row waits at the top of Stats. Nothing pops up, and
the row goes away once you've seen the last page. If payments from that time are still waiting to be checked,
the row says so, because they'd change the figures.

- **The week** (Monday to Sunday) shows which days went over your allowance, what changed most from the week
  before, and what you can spend on a weekday and a weekend day in the new week, as it stood on Monday morning. A day's bar is green within its allowance and red over it.
  The second page draws the month's daily spending so far against your budget and your usual month, which is
  the average of up to six before it. Below that are the monthly budgets already over, and your projected savings
  with how much they changed from last week.
- **The month** shows what you saved against your target and which categories did it. For each one
  over budget it names the biggest purchase, and says so when there were more of them than usual, or pricier
  ones. With one or none over, it can also show a budget you haven't needed in the last six months. **Lower it** opens a budget
  for next month with that amount filled in, and nothing changes until you save it. The second page is
  the year: what it's heading to save if the months left go to budget, how much that changed from the month
  before, and what changed it, from everyday spending, Special Spending and income. Special Spending counts
  as its whole yearly budget, like a monthly bill, so it only changes the projection once you go over.
- **The year** waits through January and February. It goes from your target to what you saved, through Special
  Spending against an even pace, to where next year is heading, and ends with a picture you can save. The amounts on it can be hidden.

In the month's second page and the year, the target is planned income less every budget, including
Special Spending's yearly budget. The solid or hollow stamp beside a past month on Stats shows whether you hit
that month's target. Tap it to see its wrap again. Once you've seen a week's, it's
under that month's days, in **Day by day and last six months**. For a past
year's, look under **Savings by month and year**.

A week needs daily budgets. A month and a year need income too, and a year at least three months of it.

## Special Spending and trips

**Special Spending** is its own type, next to Expense and Income, for trips and one-offs like
furniture. It has its own categories, such as a trip or Others. It counts toward balances and
net savings, but not your budgets, daily allowance, gross savings or target.

Add a trip in the **Budget** tab under Special Spending and give it dates. Payments dated
within them, from email, screenshots or added by hand, still go to the merchant's usual category.
Change the type to Special Spending and the trip is picked for you. Bookings made earlier, like
flights, you put under the trip yourself. A trip drops out of the
pickers a month after it ends, but stays in Stats. Each trip shows what you've spent on it,
your share only if friends are paying you back. To turn a trip into an ordinary category, tap it and
then **Remove dates**. What you already put under it stays there.

Set a **yearly budget** for Special Spending in the Budget tab, for this year and next. Next
year keeps this year's amount until you give it its own. Stats then has a Special Spending section with
this month, the year so far, and each trip or category with both. It compares the year with an even
pace through your budget, says how far ahead or under you are, and from March estimates where the year
will end. Entries dated later in the year count toward it. Tap any figure or the bar to see the entries behind
it. **Plus … Special Spending** on the Ledger opens the month's, and you can switch to the year.
Sort the entries by date or by amount.

In Cards, Balances projects your net at the end of the month and at the end of the year. The year adds
each later month's expected income less its budgets, and takes off the Special Spending still to come:
what's left of the yearly budget, or more if your pace is heading past it. In December it shows the end of
next year.

## Payments from email

Snap Ledger can bring in payments from your bank's alert emails, so you don't type them.
It reads DBS card, PayLah! and Citi card alerts for now. A small script (`email-inbox.gs`) runs in your own
Google account: when the app asks with its secret key, the script looks for emails from
your banks' addresses since the last check and sends their text to the phone. It only
reads, keeps nothing, and ignores every other email.

Set it up once in **Settings > Payments from email**: copy the setup script, paste it
into a new project at script.google.com, deploy it as a web app (Execute as Me, Who has
access Anyone), and paste the Web app URL back into the app. After that the app checks
whenever you open it, and a banner shows new payments to review before they're added.
The link and key stay on the phone and aren't part of backups.

## Your own photo

In **Settings > Display**, tap **Use your own photo** to show a photo of your choice on the success
screen when you add entries, in place of the bunny. It becomes the default as soon as you pick it,
and you can switch back or remove it there. The photo stays on the phone and isn't part of backups.

## Your data

Everything is stored on the phone. Use **Settings > Back up now** from time to time
and save the file to Files or iCloud Drive. **Restore backup** brings it back on a
new phone.

## Tests

`node tests/run.js` drives the app in Chromium with a made-up ledger. It needs Playwright (`npm i --no-save playwright`).

## Updating

Upload changed files to the same repository. The app picks up the new version the
next time it opens while online.

## Third-party components

- Tesseract OCR engine (tesseract.js-core) and English language data (tessdata_fast),
  Apache License 2.0. See `lib/LICENSE-tesseract-js-core.txt` and `lib/LICENSE-tessdata.txt`.
- Newsreader and Hanken Grotesk typefaces, SIL Open Font License 1.1. See `fonts/LICENSE-newsreader.txt`
  and `fonts/LICENSE-hanken-grotesk.txt`.
- PDF.js by Mozilla, Apache License 2.0. See `lib/LICENSE-pdfjs.txt`.
