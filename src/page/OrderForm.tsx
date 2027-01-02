import type { Notice } from '@traderspost/accounts'
import { priceOrNone } from '@traderspost/accounts/text'
import { SymbolPicker, useStore } from '@traderspost/react'
import { OrderForm as Form } from '@traderspost/react/orders'
import type { Desk } from '../order/desk.ts'
import { symbols } from '../traderspost/client.ts'
import styles from './OrderForm.module.css'

/** An order in the account that is copied. The person confirms it, and the copies follow by themselves while copying is on. */
export function OrderForm({ desk, notice }: { desk: Desk; notice: Notice }) {
    const { ticket, book } = desk
    useStore(desk, 100)
    useStore(ticket)
    useStore(notice)

    return (
        <section aria-labelledby="order-title">
            <h2 id="order-title">Trade in the account you copy from</h2>
            <p className={styles.help}>
                Or place your orders anywhere else, as in the app of your
                broker. They are copied too.
            </p>
            <Form ticket={ticket} book={book}>
                <div className={styles.symbol}>
                    <SymbolPicker
                        account={book.account}
                        symbol={ticket.instrument.symbol}
                        find={(typed, one) => symbols.find(typed, one)}
                        onPick={picked => desk.trade(picked)}
                    />
                    <output aria-label="Price">
                        {priceOrNone(desk.price)}
                    </output>
                </div>
            </Form>
            <p className={styles.notice} role="status">
                {notice.text}
            </p>
        </section>
    )
}
