import { type AccountBook, keyOfPosition } from '@traderspost/accounts'
import { orderText, wayOf } from '@traderspost/accounts/text'
import type { Copier, CopyTarget, Difference } from '@traderspost/orders'
import { AccountMenu, BrokerLogo, Pending } from '@traderspost/react'
import type { ReactNode } from 'react'
import { numberIn } from '../copy/setup.ts'
import {
    type Standing,
    sourceStanding,
    targetStanding,
} from '../copy/standing.ts'
import { amountIn, heldText, profitIn } from '../text.ts'
import { goToSignIn } from '../traderspost/sign-in.ts'
import type { Workspace } from '../workspace.ts'
import styles from './Accounts.module.css'

/** Every account of the copier in a row, the one that is copied first. */
export function Accounts({
    workspace,
    copier,
}: {
    workspace: Workspace
    copier: Copier
}) {
    const { others, desk } = workspace
    const { source, targets, isOn } = copier

    return (
        <section aria-labelledby="accounts-title">
            <div className={styles.head}>
                <h2 id="accounts-title">Accounts</h2>
                <div className={styles.from}>
                    <span>Copy from</span>
                    <fieldset disabled={isOn}>
                        <legend className="hint">
                            The account that is copied
                        </legend>
                        <AccountMenu
                            accounts={workspace.portfolio.books.map(
                                ({ account }) => account,
                            )}
                            chosen={source.account}
                            onChoose={account => workspace.copyFrom(account)}
                        />
                    </fieldset>
                </div>
            </div>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th scope="col">Account</th>
                        <th scope="col">Positions and orders</th>
                        <th scope="col" data-number>
                            Balance
                        </th>
                        <th scope="col" data-number>
                            Open P&amp;L
                        </th>
                        <th scope="col" data-number>
                            Today&rsquo;s P&amp;L
                        </th>
                        <th scope="col">Size</th>
                        <th scope="col">
                            <span className="hint">Actions</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <Row
                        book={source}
                        standing={sourceStanding(copier)}
                        holds={
                            <Holds
                                book={source}
                                onCancel={order => desk?.trader.cancel(order)}
                            />
                        }
                        size={<span className={styles.source}>Source</span>}
                        actions={
                            <button
                                type="button"
                                className={styles.flatten}
                                disabled={copier.isFlatteningSource}
                                onClick={() => workspace.askFlattenSource()}
                            >
                                Flatten
                            </button>
                        }
                    />
                    {targets.map(target => (
                        <Target
                            key={target.account.key}
                            workspace={workspace}
                            copier={copier}
                            target={target}
                        />
                    ))}
                </tbody>
            </table>
            {others.length > 0 && !isOn && (
                <div className={styles.others}>
                    <h3>
                        {targets.length === 0
                            ? 'Choose the accounts to copy to'
                            : 'Not copied to'}
                    </h3>
                    <ul>
                        {others.map(({ account }) => (
                            <li key={account.key}>
                                <button
                                    type="button"
                                    onClick={() => workspace.add(account)}
                                >
                                    <BrokerLogo name={account.broker} />
                                    <span>{account.label}</span>
                                    <strong>
                                        Add
                                        <span className="hint">
                                            {' '}
                                            this account
                                        </span>
                                    </strong>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    )
}

function Target({
    workspace,
    copier,
    target,
}: {
    workspace: Workspace
    copier: Copier
    target: CopyTarget
}) {
    const { account, book, isPaused, isFlattening } = target
    const standing = targetStanding(target, copier)

    return (
        <Row
            book={book}
            standing={standing}
            holds={<Holds book={book} target={target} isOn={copier.isOn} />}
            size={
                <SizeFields
                    workspace={workspace}
                    copier={copier}
                    target={target}
                />
            }
            more={
                target.whyNot === 'not-allowed' && (
                    <button
                        type="button"
                        className="link"
                        onClick={() =>
                            goToSignIn(account.mode === 'live').catch(
                                console.error,
                            )
                        }
                    >
                        Allow it
                    </button>
                )
            }
            actions={
                <>
                    {standing.isToSee ? (
                        <button type="button" onClick={() => target.resume()}>
                            {isPaused || target.isUnclear
                                ? 'I looked, go on'
                                : 'Dismiss'}
                        </button>
                    ) : isPaused && !isFlattening ? (
                        <button type="button" onClick={() => target.resume()}>
                            Resume
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={isFlattening}
                            onClick={() => target.pause()}
                        >
                            Pause
                        </button>
                    )}
                    <button
                        type="button"
                        className={styles.flatten}
                        disabled={isFlattening || !account.canTrade}
                        onClick={() => workspace.askFlatten(target)}
                    >
                        Flatten
                    </button>
                    {!copier.isOn && (
                        <button
                            type="button"
                            className={styles.remove}
                            aria-label={`Do not copy to ${account.label}`}
                            onClick={() => workspace.remove(account)}
                        >
                            Remove
                        </button>
                    )}
                </>
            }
        />
    )
}

function Row({
    book,
    standing: { name, why, kind },
    holds,
    size,
    actions,
    more,
}: {
    book: AccountBook
    standing: Standing
    holds: ReactNode
    size: ReactNode
    actions: ReactNode
    more?: ReactNode
}) {
    const { account, balance, read } = book
    const { now } = balance
    const currency = now?.currency ?? 'USD'
    const open = now?.open ?? (read === 'ready' ? book.openProfit : null)
    const isLoading = balance.state === 'loading'

    return (
        <tr>
            <th scope="row">
                <div className={styles.account}>
                    <BrokerLogo
                        name={account.broker}
                        className={styles.logo ?? ''}
                    />
                    <div>
                        <strong>{account.label}</strong>
                        <p className={styles.standing} data-kind={kind}>
                            <span>{name}</span>
                            {account.mode === 'live' && (
                                <em className={styles.real}>Real money</em>
                            )}
                        </p>
                        {why !== '' && (
                            <p className={styles.why}>
                                {why} {more}
                            </p>
                        )}
                    </div>
                </div>
            </th>
            <td className={styles.holds}>{holds}</td>
            <td data-number data-label="Balance">
                {isLoading ? (
                    <Pending width="8ch" />
                ) : now === null ? (
                    '–'
                ) : (
                    amountIn(now.value, currency)
                )}
            </td>
            <td data-number data-label="Open P&L" data-way={wayOf(open)}>
                {isLoading ? <Pending width="7ch" /> : profitIn(open, currency)}
            </td>
            <td data-number data-label="Today’s P&L" data-way={wayOf(now?.day)}>
                {isLoading ? (
                    <Pending width="7ch" />
                ) : (
                    profitIn(now?.day ?? null, currency)
                )}
            </td>
            <td className={styles.size}>{size}</td>
            <td className={styles.actions}>
                <div>{actions}</div>
            </td>
        </tr>
    )
}

/** What an account holds, beside what it should hold while it is copied to, and what waits at the broker. */
function Holds({
    book,
    target,
    isOn = false,
    onCancel,
}: {
    book: AccountBook
    target?: CopyTarget
    isOn?: boolean
    onCancel?: (order: AccountBook['working'][number]) => void
}) {
    if (book.read === 'loading') {
        return <Pending width="18ch" />
    }
    if (book.read === 'failed') {
        return <span className={styles.none}>Not known</span>
    }
    const held: Difference[] =
        target !== undefined && isOn
            ? target.all.filter(one => one.held !== 0 || one.should !== 0)
            : [...book.positions.values()].map(position => {
                  const quantity =
                      Number(position.quantity) *
                      (position.side === 'short' ? -1 : 1)

                  return { ...position, held: quantity, should: quantity }
              })
    const { working } = book

    return (
        <>
            {held.length === 0 && (
                <p className={styles.none}>
                    {working.length === 0 ? 'No positions or orders' : 'Flat'}
                </p>
            )}
            <ul>
                {held.map(one => (
                    <li key={keyOfPosition(one)}>
                        <span
                            className={styles.held}
                            data-way={
                                one.held === 0
                                    ? ''
                                    : one.held > 0
                                      ? 'up'
                                      : 'down'
                            }
                        >
                            {heldText(one.held)}
                        </span>{' '}
                        {one.symbol}
                        {one.held !== one.should && target !== undefined && (
                            <span className={styles.should}>
                                {' '}
                                should be {heldText(one.should).toLowerCase()}
                                {target.isOutOfStep && (
                                    <button
                                        type="button"
                                        disabled={!target.canMatch(one)}
                                        onClick={() => target.match(one)}
                                    >
                                        Match
                                        <span className="hint">
                                            {' '}
                                            {one.symbol}
                                        </span>
                                    </button>
                                )}
                            </span>
                        )}
                    </li>
                ))}
                {working.map(order => (
                    <li key={order.id} className={styles.order}>
                        {orderText(order)}
                        {onCancel !== undefined && (
                            <button
                                type="button"
                                aria-label={`Cancel: ${orderText(order)}`}
                                onClick={() => onCancel(order)}
                            >
                                ×
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </>
    )
}

/** How much of the source this account gets. It is changed only while copying is off. */
function SizeFields({
    workspace,
    copier: { isOn },
    target,
}: {
    workspace: Workspace
    copier: Copier
    target: CopyTarget
}) {
    const { label, id = '' } = target.account
    const { ratio, max, how } = workspace.setup.sizeOf(id)
    if (isOn) {
        return (
            <p>
                <strong>× {ratio}</strong>, at most {max}
                <span className={styles.source}>
                    {how === 'orders' ? 'Copies orders' : 'Copies on fill'}
                </span>
            </p>
        )
    }

    return (
        <fieldset className={styles.fields}>
            <legend className="hint">Size of {label}</legend>
            <label>
                Multiplier
                <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={ratio}
                    aria-invalid={numberIn(ratio) === 0}
                    onChange={({ target: { value } }) =>
                        workspace.size(target, { ratio: value.trim() })
                    }
                />
            </label>
            <label>
                Largest position
                <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    value={max}
                    aria-invalid={numberIn(max) === 0}
                    onChange={({ target: { value } }) =>
                        workspace.size(target, { max: value.trim() })
                    }
                />
            </label>
            <label className={styles.how}>
                <span className="hint">What is copied</span>
                <select
                    value={how}
                    onChange={({ target: { value } }) =>
                        workspace.size(target, {
                            how: value === 'fills' ? 'fills' : 'orders',
                        })
                    }
                >
                    <option value="orders">Copy orders</option>
                    <option value="fills">Copy on fill</option>
                </select>
            </label>
        </fieldset>
    )
}
