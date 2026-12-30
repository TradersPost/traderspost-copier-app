// Everything behind the page of a customer who is signed in: the live stream, the accounts, the copier and the order form.
// It knows nothing of React. The page in `src/page` draws what is in here and calls it.

import {
    type Account,
    type AccountBook,
    Capabilities,
    FillWatch,
    idOf,
    type LiveStream,
    Notice,
    openAccounts,
    Portfolio,
    SharedQuotes,
    Signals,
    Store,
} from '@traderspost/accounts'
import { fillSignal } from '@traderspost/accounts/text'
import { Copier, type CopyEvent, type CopyTarget } from '@traderspost/orders'
import { copyText } from '@traderspost/orders/text'
import type { Scope } from '@traderspost/sdk'
import { Question } from './copy/question.ts'
import { Setup, type Size } from './copy/setup.ts'
import { Desk } from './order/desk.ts'
import { traderspost } from './traderspost/client.ts'

/** How much of what was done is shown. */
const KEPT = 100

/** Opens the stream and reads the accounts. */
export async function openWorkspace(scopes: Scope[]): Promise<Workspace> {
    const { stream, accounts } = await openAccounts(traderspost, scopes)

    return new Workspace(stream, accounts)
}

export class Workspace extends Store {
    readonly accounts: Account[]
    /** The accounts of the copier, as they are chosen. The others are not read: each costs the person's rate limit. */
    readonly portfolio: Portfolio
    readonly setup: Setup
    readonly question = new Question()
    readonly notice = new Notice()
    /** Tells what the person should notice at once: a fill in the copied account, and a copy that did not get through. */
    readonly signals = new Signals()
    /** Null for a customer without an account. Another one takes its place when other accounts are chosen. */
    copier: Copier | null = null
    desk: Desk | null = null
    /** What was done in the other accounts, the newest first. */
    events: (CopyEvent & { id: number })[] = []
    #told = 0
    #fills: FillWatch | null = null
    #capabilities = new Capabilities(traderspost, () => this.changed())
    #quotes: SharedQuotes

    constructor(stream: LiveStream, accounts: Account[]) {
        super()
        this.#quotes = new SharedQuotes(stream)
        this.accounts = accounts.filter(({ id }) => id !== undefined)
        this.portfolio = new Portfolio(traderspost, stream, [])
        this.portfolio.onChange(() => this.changed())
        this.setup = new Setup(accounts)
        this.#build()
    }

    /** The accounts that are neither copied nor copied to. */
    get others(): Account[] {
        const { source, targets } = this.setup

        return this.accounts.filter(account => {
            const id = idOf(account)

            return id !== source && !targets.includes(id)
        })
    }

    /** The accounts of the copier, the source first. */
    get books(): AccountBook[] {
        return this.copier === null
            ? []
            : [
                  this.copier.source,
                  ...this.copier.targets.map(({ book }) => book),
              ]
    }

    /** Whether real money can be traded by turning it on. */
    get isLive(): boolean {
        return (
            this.copier?.targets.some(
                ({ account, whyNot, isPaused }) =>
                    account.mode === 'live' && whyNot === null && !isPaused,
            ) ?? false
        )
    }

    copyFrom(account: Account): void {
        this.#choose(() => this.setup.copyFrom(idOf(account)))
    }

    add(account: Account): void {
        this.#choose(() => this.setup.add(idOf(account)))
    }

    remove(account: Account): void {
        this.#choose(() => this.setup.remove(idOf(account)))
    }

    size(target: CopyTarget, change: Partial<Size>): void {
        if (this.copier?.isOn === false) {
            const id = idOf(target.account)
            this.setup.size(id, change)
            target.settings = this.setup.settingsOf(id)
            this.changed()
        }
    }

    /** Only while copying is off: which accounts there are does not change under it. */
    #choose(change: () => void): void {
        if (this.copier?.isOn !== true) {
            change()
            this.#build()
        }
    }

    #build(): void {
        const { source, targets } = this.setup
        const bookOf = (id: string) => {
            const account = this.accounts.find(one => one.id === id)

            return account && this.portfolio.add(account)
        }
        const from = bookOf(source)
        this.copier?.close()
        this.copier = null
        if (from !== undefined) {
            this.copier = new Copier({
                client: traderspost,
                capabilities: this.#capabilities,
                source: from,
                targets: targets.flatMap(id => {
                    const book = bookOf(id)

                    return book === undefined
                        ? []
                        : [{ book, settings: this.setup.settingsOf(id) }]
                }),
                onEvent: event => {
                    if (event.kind === 'refused' || event.kind === 'unclear') {
                        this.signals.tell({
                            kind: 'alert',
                            title: `Not copied to ${event.account.label}`,
                            text: copyText(event),
                        })
                    }
                    this.events = [
                        { ...event, id: ++this.#told },
                        ...this.events,
                    ].slice(0, KEPT)
                    this.changed()
                },
            })
            this.copier.onChange(() => this.changed())
        }
        if (this.desk?.book !== from) {
            this.desk?.close()
            this.#fills?.close()
            this.#fills =
                from === undefined
                    ? null
                    : new FillWatch(from, (order, quantity, account) =>
                          this.signals.tell(
                              fillSignal(order, quantity, account),
                          ),
                      )
            this.desk =
                from === undefined
                    ? null
                    : new Desk(from, {
                          quotes: this.#quotes,
                          capabilities: this.#capabilities,
                          notice: this.notice,
                      })
        }
        this.changed()
    }

    askFlattenAll(): void {
        const { copier } = this
        if (copier !== null) {
            this.question.ask({
                title: 'Flatten all accounts?',
                text: `Copying is turned off. Then every order is canceled and every position is closed in ${this.books.length === 1 ? 'this account' : `these ${this.books.length} accounts`}, also what was there before.`,
                books: this.books,
                action: 'Flatten all',
                run: () => copier.flattenAll(),
            })
        }
    }

    askFlattenSource(): void {
        const { copier } = this
        if (copier !== null) {
            this.question.ask({
                title: 'Flatten the account you copy from?',
                text: copier.isOn
                    ? 'Every order in it is canceled and every position is closed. Copying is on, so the other accounts get out of what they copied too.'
                    : 'Every order in it is canceled and every position is closed. Copying is off, so the other accounts stay as they are.',
                books: [copier.source],
                action: 'Flatten',
                run: () => copier.flattenSource(),
            })
        }
    }

    askFlatten(target: CopyTarget): void {
        this.question.ask({
            title: 'Flatten this account?',
            text: 'It is paused first, so nothing new is copied to it. Then every order in it is canceled and every position is closed, also what was there before.',
            books: [target.book],
            action: 'Flatten',
            run: () => target.flatten(),
        })
    }
}
