import type { Account, Total } from '@traderspost/accounts'
import { wayOf } from '@traderspost/accounts/text'
import { Pending } from '@traderspost/react'
import { amountIn, listOf, profitIn } from '../text.ts'
import type { Workspace } from '../workspace.ts'
import styles from './Totals.module.css'

const MODES = [
    ['live', 'Real money'],
    ['paper', 'Paper money'],
] as const

/** What the accounts of the copier are worth together. Paper is no money, so the two are never one sum. */
export const Totals = ({ workspace }: { workspace: Workspace }) => (
    <section className={styles.totals} aria-label="Totals">
        {MODES.map(([mode, name]) => {
            const books = workspace.books.filter(
                ({ account }) => account.mode === mode,
            )
            if (books.length === 0) {
                return null
            }
            const isLoading = books.some(
                ({ balance }) => balance.state === 'loading',
            )
            const totals = isLoading ? [] : workspace.portfolio.totals(books)
            const missing = isLoading
                ? []
                : books.filter(({ balance }) => balance.now === null)

            return (
                <div key={mode} className={styles.mode}>
                    <h2>
                        {name}
                        <small>
                            {books.length === 1
                                ? '1 account'
                                : `${books.length} accounts`}
                        </small>
                    </h2>
                    {isLoading && (
                        <p className={styles.value} aria-busy>
                            <Pending width="8ch" />
                        </p>
                    )}
                    {totals.map(total => (
                        <OneTotal key={total.currency} total={total} />
                    ))}
                    {!isLoading && totals.length === 0 && (
                        <p className={styles.without}>No balance is known.</p>
                    )}
                    {totals.length > 0 && missing.length > 0 && (
                        <p className={styles.without}>
                            Not in this total:{' '}
                            {namesOf(missing.map(({ account }) => account))}.
                        </p>
                    )}
                </div>
            )
        })}
    </section>
)

const namesOf = (accounts: Account[]) =>
    listOf(accounts.map(({ label }) => label))

const OneTotal = ({
    total: { value, currency, open, day, openWithout, dayWithout },
}: {
    total: Total
}) => (
    <div>
        <p className={styles.value}>
            <span className="hint">Total balance </span>
            {amountIn(value, currency)}
        </p>
        <dl>
            <div>
                <dt>Open P&amp;L</dt>
                <dd data-way={wayOf(open)}>{profitIn(open, currency)}</dd>
            </div>
            <div>
                <dt>Today&rsquo;s P&amp;L</dt>
                <dd data-way={wayOf(day)}>{profitIn(day, currency)}</dd>
            </div>
        </dl>
        {open !== null && openWithout.length > 0 && (
            <p className={styles.without}>
                Open P&amp;L is without {namesOf(openWithout)}.
            </p>
        )}
        {day !== null && dayWithout.length > 0 && (
            <p className={styles.without}>
                Today&rsquo;s P&amp;L is without {namesOf(dayWithout)}.
            </p>
        )}
    </div>
)
