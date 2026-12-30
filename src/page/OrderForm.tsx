import type { Notice } from '@traderspost/accounts'
import { priceOrNone, TYPE_NAMES } from '@traderspost/accounts/text'
import type { OrderFields } from '@traderspost/orders'
import { warningText, whyText } from '@traderspost/orders/text'
import { SymbolPicker, useStore } from '@traderspost/react'
import { numberIn } from '../copy/setup.ts'
import type { Desk } from '../order/desk.ts'
import { symbols } from '../traderspost/client.ts'
import styles from './OrderForm.module.css'

const SIDES = [
    ['buy', 'Buy'],
    ['sell', 'Sell'],
] as const
/** A trailing stop needs more fields than there are here. */
const TYPES = ['market', 'limit', 'stop', 'stop_limit']

/** An order in the account that is copied. The person confirms it, and the copies follow by themselves while copying is on. */
export function OrderForm({ desk, notice }: { desk: Desk; notice: Notice }) {
    const { ticket, book } = desk
    useStore(desk, 100)
    useStore(ticket)
    useStore(notice)
    const { fields, instrument, isReady, can, extras } = ticket
    const { account } = book
    const isStop = fields.type.startsWith('stop')
    const isLimit = fields.type.endsWith('limit')
    const isWhole =
        numberIn(fields.quantity) > 0 &&
        (!isStop || numberIn(fields.stop) > 0) &&
        (!isLimit || numberIn(fields.limit) > 0)
    const field = (name: keyof OrderFields & string, label: string) => (
        <label>
            {label}
            <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                disabled={!isReady}
                value={String(fields[name])}
                onChange={({ target }) =>
                    ticket.set({ [name]: target.value.trim() })
                }
            />
        </label>
    )

    return (
        <section aria-labelledby="order-title">
            <h2 id="order-title">Trade in the account you copy from</h2>
            <p className="help">
                Or place your orders anywhere else, as in the app of your
                broker. They are copied too.
            </p>
            <form
                className={styles.form}
                onSubmit={event => {
                    event.preventDefault()
                    ticket.review()
                }}
            >
                <div className={styles.symbol}>
                    <SymbolPicker
                        account={account}
                        symbol={instrument.symbol}
                        find={(typed, one) => symbols.find(typed, one)}
                        onPick={picked => desk.trade(picked)}
                    />
                    <output aria-label="Price">
                        {priceOrNone(desk.price)}
                    </output>
                </div>
                <fieldset className={styles.sides} disabled={!isReady}>
                    <legend className="tp-hint">Side</legend>
                    {SIDES.map(([side, name]) => (
                        <label key={side} data-side={side}>
                            <input
                                type="radio"
                                name="side"
                                checked={fields.side === side}
                                onChange={() => ticket.set({ side })}
                            />
                            {name}
                        </label>
                    ))}
                </fieldset>
                <div className={styles.fields}>
                    <label>
                        Type
                        <select
                            value={fields.type}
                            disabled={!isReady}
                            onChange={({ target }) =>
                                ticket.set({ type: target.value })
                            }
                        >
                            {(can?.supportedOrderTypes ?? [])
                                .filter(type => TYPES.includes(type))
                                .map(type => (
                                    <option key={type} value={type}>
                                        {TYPE_NAMES[type] ?? type}
                                    </option>
                                ))}
                        </select>
                    </label>
                    {field('quantity', 'Quantity')}
                    {isStop && field('stop', 'Stop price')}
                    {isLimit && field('limit', 'Limit price')}
                    {extras.hasExits && (
                        <>
                            {field('profit', 'Take profit')}
                            {field('loss', 'Stop loss')}
                        </>
                    )}
                </div>
                <button
                    type="submit"
                    className={fields.side === 'sell' ? 'tp-danger' : 'tp-main'}
                    disabled={!isReady || !isWhole}
                >
                    Review order
                </button>
                <p className={styles.why}>
                    {whyText(ticket, account) || warningText(ticket)}
                </p>
                <p className={styles.why} role="status">
                    {notice.text}
                </p>
            </form>
        </section>
    )
}
