# TradersPost Copier

**Trade in one of your accounts, and have the same done in your others.** Each gets a size of its own, at any broker
[TradersPost](https://traderspost.io) supports, and one page shows how all of them stand. Built with React and the
[TradersPost App Kit](https://github.com/TradersPost/traderspost-app-kit).

**An official TradersPost app, made to be changed by you and your AI coding agent:** take it as the start of [your own app](#build-your-own-app-from-it).

[![CI](https://github.com/TradersPost/traderspost-copier-app/actions/workflows/ci.yml/badge.svg)](https://github.com/TradersPost/traderspost-copier-app/actions/workflows/ci.yml)

![The accounts with their balances and profit, one of them out of step with a button to match it. All data is invented](docs/screenshot.png)

> **Not trading advice.** While copying is on, **orders are sent in your other accounts at once**, with real money too if you allow that.
> Try it with paper accounts, read the code before you trust it with money, and use it at your own risk.

> **Only between your own accounts.** All of them come from your one TradersPost login. Do not use it to trade for somebody else, or to follow
> somebody else: TradersPost does not allow that.

## Build your own app from it

**This repository is a starting point for you and an AI coding agent,** such as [Claude Code](https://claude.com/claude-code), [Codex](https://openai.com/codex) or [Cursor](https://cursor.com). You say what
your app should do, and the agent changes the code. The parts that are hard to get right are here already: the sign-in, live positions and orders of every account, and copying that never sends an order twice.

1. **Get the code** and run it with invented accounts, as [below](#try-it-in-a-minute).
2. **Open the folder in your agent** and tell it what you want to make:

    ```text
    Read README.md and AGENTS.md first. I want to turn this app into my own:
    a copier for my own futures accounts that pauses an account once it lost $200 on the day.

    Ask me what you need to know, and show me a short plan before you change anything.
    Try it out with the invented accounts of `npm run demo`, never with a live account.
    When it works, run `npm run check` and `npm run test:e2e`, and show me how it looks.
    ```

3. **Look at it, and ask for the next change.** There are more ideas under [Make it yours](#make-it-yours).

[AGENTS.md](AGENTS.md) is written for the agent: where things are, how to test a change, and what must never break, such as sending an order twice.
Most agents read it by themselves. Before you trade real money with what you made, have the code that sends orders reviewed, and try it with a paper account.

## Try it in a minute

You need [Node](https://nodejs.org) 24 or newer, and no account:

```bash
git clone https://github.com/TradersPost/traderspost-copier-app.git
cd traderspost-copier-app
npm ci
npm run demo
```

Open http://127.0.0.1:8904 and choose "Sign in to TradersPost", then "Allow". The accounts and prices are invented and gone when you stop it.

Then try this:

1. **Add** two accounts, and give each a multiplier and a largest position.
2. Choose **Turn on copying**. Search for `MNQ` in the order form, and buy 2 with a stop loss.
3. **Pause** one account and buy again. It falls out of step: choose **Resume**, then **Match**.
4. Choose **Flatten all**.
5. Open the settings for the light theme, and for a sound or a voice when an order fills in the account you copy from. A copy that a broker refused is
   told there too.

It works on a phone too:

<img src="docs/phone.png" width="250" alt="The same page on a phone, with a card for each account">

## What is copied

| What                                | How it is copied                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Copy orders**                     | An order is copied when it is placed, with its stop loss and take profit, and so are its changes and cancel |
| **Copy on fill**                    | Nothing is sent until the order fills. Then the account gets a market order                                 |
| **Orders you placed elsewhere**     | They are copied too, as from the app of your broker, when the broker tells TradersPost of them              |
| **What you held before**            | It is not copied. An account that should hold it says so, and **Match** gets it                             |
| **An order the broker cannot take** | It is copied when it fills                                                                                  |

Accounts drift apart in real life: a limit order fills in one and not in the other, or a broker says no. The page shows what an account holds beside
what it should, and never corrects that without you.

Not every broker tells of every change. At Alpaca, a stop loss that waits beside a take profit can be moved without a word to TradersPost, so the copies
keep theirs. Check them when you move a stop loss there.

## What keeps it safe

It is in `Copier` of [`@traderspost/orders`](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/orders), where the tests of it are
too:

- **It is off until you turn it on.** A reload turns it off.
- **Each account has a largest position,** which you have to enter.
- **What gets out only gets out.** A sell that closes your position never opens a short in another account.
- **An order is never sent twice.** When no answer comes, nothing new is opened in that account until you have looked.
- **Nothing old is entered.** What filled while the connection was away is not bought late. Getting out is still done.
- **Flatten all turns copying off first,** then cancels every order and closes every position in all accounts, and says what is still open.
- **Real money is allowed apart,** with a box on the sign-in page, and marked in red.

**It only works while the page is open.** Close the laptop, and nothing is copied. A stop loss that was copied stays at the broker, one that is copied
on the fill does not. It does not know what you can afford to lose either: set limits at your broker too.

## Use it with your TradersPost account

```bash
npm run dev
```

Open http://127.0.0.1:8904 and sign in on TradersPost. There is no key to create and nothing to configure: the app registers itself and never sees
your password. It asks for these permissions:

| Permission            | For                                               |
| --------------------- | ------------------------------------------------- |
| `read:account`        | Your broker accounts                              |
| `read:trading`        | Positions, orders and balances                    |
| `write:trading:paper` | Orders in paper accounts                          |
| `stream:market`       | Live prices                                       |
| `stream:trading`      | Live changes of positions and orders              |
| `write:trading:live`  | Orders with real money, **only when you tick it** |

**The public API is not open to everyone yet.** Until it is, use `npm run demo`. The [documentation](https://docs.traderspost.io) has the news.

## The heart of it

```ts
import { Copier } from '@traderspost/orders'

const copier = new Copier({
    client,
    capabilities,
    source,
    targets: [{ book, settings: { ratio: 0.5, max: 5, how: 'orders' } }],
    onEvent: show,
})

// Once, after the person read what it means and said yes.
copier.start()

copier.targets[0].differences // What it holds and should not, or the other way around.
copier.targets[0].match(difference) // One order brings it in line.
copier.flattenAll()
```

## Good to know

- **It was tried with invented accounts, and with paper accounts at two brokers.** Start with paper accounts too.
- **Prices differ.** Each account fills by itself, a moment later, at a price of its own.
- **A size is cut to what can be traded.** Half of one contract is none.
- **The multipliers and largest positions are kept in this browser.** That copying was on is not.
- **Only some brokers send changes live.** The page says so for one that cannot be copied.
- **A rule of a prop firm can forbid it.** Read theirs before you copy between accounts there.
- **The App Kit is not on npm yet.** Its packages are installed from its GitHub release, which `.npmrc` allows.
- **There is no server.** The tokens are in the `sessionStorage` of the open tab and gone when it closes. [SECURITY.md](SECURITY.md) has more.

## Keep it on your server

The app remembers the accounts and sizes of the copier, the theme and the sounds in the browser. To have that on every device of a person, keep it on your server. It is one call,
as the first thing in `open` of [`main.tsx`](src/main.tsx), when the person is signed in and before the page is drawn:

```ts
import { openServerStorage, setStorage } from '@traderspost/accounts'

setStorage(
    await openServerStorage({
        // Everything of this person: { 'traderspost-theme': 'light', ... }
        load: () => fetch('/api/kept').then(answer => answer.json()),
        save: async (key, value) => {
            const answer = await fetch(`/api/kept/${encodeURIComponent(key)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(value),
                keepalive: true,
            })
            if (!answer.ok) {
                throw new Error(`Not saved: ${answer.status}`)
            }
        },
    }),
)
```

Nothing else in the app changes: the accounts and sizes go there, and what you add with `readStored` and `writeStored` goes there too. Your server needs a sign-in of its own and one
table with the person, the key and the value. More is in the
[App Kit](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/accounts#keep-it-on-your-server). The tokens of TradersPost stay in the tab, and that
copying was on is never kept.

## Make it yours

Some ideas to ask your agent for:

- "Pause an account when it lost $200 today."
- "Only copy futures."
- "Tell me when an account is out of step."
- "Show what each account paid more or less than the source."

To put it online, run `npm run build` and serve `dist/` over `https` at the root of a domain. Give it your own logo and name: the TradersPost logo
and those of the brokers are trademarks of their owners, and only show what TradersPost connects to.

| Command            | What it does                                                                       |
| ------------------ | ---------------------------------------------------------------------------------- |
| `npm run demo`     | Runs the app with invented accounts                                                |
| `npm run dev`      | Runs it with your TradersPost account                                              |
| `npm run check`    | Lint, types, unit tests and build                                                  |
| `npm run test:e2e` | The browser tests. The first time, run `npx playwright install chromium` before it |

For a chart and a full order form, see the [Chart app](https://github.com/TradersPost/traderspost-chart-app). For large buttons, see the
[Scalping app](https://github.com/TradersPost/traderspost-scalping-app). For all accounts on one page without trading, see the
[Portfolio app](https://github.com/TradersPost/traderspost-portfolio-app).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md) for security problems.

## License

[Apache 2.0](LICENSE). The font is [Inter](https://rsms.me/inter/): see [NOTICE](NOTICE).
