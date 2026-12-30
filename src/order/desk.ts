// The order form of the account that is copied: enough to trade without another app beside this one.

import {
    type AccountBook,
    type Capabilities,
    type Instrument,
    keyOfPosition,
    priceIn,
    type Quoting,
    Store,
} from '@traderspost/accounts'
import { Ticket, Trader } from '@traderspost/orders'
import { sentText } from '@traderspost/orders/text'
import { symbols, traderspost } from '../traderspost/client.ts'
import type { Notice } from '../ui/notice.ts'

export class Desk extends Store {
    readonly book: AccountBook
    readonly trader: Trader
    readonly ticket: Ticket
    price: number | null = null
    #quotes: Quoting
    #stop = () => {}

    constructor(
        book: AccountBook,
        {
            quotes,
            capabilities,
            notice,
        }: { quotes: Quoting; capabilities: Capabilities; notice: Notice },
    ) {
        super()
        this.book = book
        this.#quotes = quotes
        this.trader = new Trader(traderspost, book, {
            onSent: (what, sent) => notice.say(sentText(what, sent)),
        })
        this.ticket = new Ticket({
            book,
            trader: this.trader,
            capabilities,
            priceOf: () => this.price,
            pointValueOf: instrument =>
                Number(
                    book.positions.get(keyOfPosition(instrument))?.pointValue,
                ) || (instrument.assetClass === 'futures' ? null : 1),
        })
        this.#start().catch(console.error)
    }

    /** Something to trade is there at once: what is held, or the first thing the broker has. */
    async #start(): Promise<void> {
        const { account } = this.book
        const [first] = await symbols.find('', account)
        if (first !== undefined && this.ticket.instrument.symbol === '') {
            this.trade(first)
        }
    }

    trade(instrument: Instrument): void {
        this.#stop()
        this.price = null
        this.#stop = this.#quotes.quotes(
            this.book.account.id,
            [instrument.symbol],
            quote => {
                this.price = priceIn(quote) ?? this.price
                this.changed()
            },
        )
        this.ticket.trade(instrument).catch(console.error)
        this.changed()
    }

    close(): void {
        this.#stop()
        this.trader.confirmation.close()
    }
}
