import { orderText, positionText } from '@traderspost/accounts/text'
import type { Asked, Confirmation } from '@traderspost/orders'
import { reviewOf } from '@traderspost/orders/text'
import { BrokerLogo, Pending, useStore } from '@traderspost/react'
import { Dialog } from '../ui/Dialog.tsx'
import styles from './ReviewDialog.module.css'

/** What an order would do, and the button that sends it. */
export function ReviewDialog({ confirmation }: { confirmation: Confirmation }) {
    useStore(confirmation)
    const { asked } = confirmation

    return (
        asked !== null && (
            <Review
                asked={asked}
                onSend={() => confirmation.send()}
                onClose={() => confirmation.close()}
            />
        )
    )
}

function Review({
    asked,
    onSend,
    onClose,
}: {
    asked: Asked
    onSend: () => void
    onClose: () => void
}) {
    const { account, step } = asked
    const { title, head, about, figures, details, notes, action, tone } =
        reviewOf(asked)
    const isSending = step === 'sending'

    return (
        <Dialog
            aria-labelledby="review-title"
            canClose={!isSending}
            onClose={onClose}
        >
            <h2 id="review-title">{title}</h2>
            <p className={styles.account}>
                <BrokerLogo name={account.broker} />
                {account.label}
            </p>
            {head !== null && (
                <p className={styles.head}>
                    {head === undefined ? (
                        <Pending width="14ch" />
                    ) : 'type' in head ? (
                        orderText(head)
                    ) : (
                        positionText(head)
                    )}
                </p>
            )}
            {about !== '' && <p>{about ?? <Pending width="20ch" />}</p>}
            <dl className={styles.facts}>
                {figures.map(({ name, value, note, way }) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd data-way={way}>
                            {value ?? <Pending width="7ch" />} {note}
                        </dd>
                    </div>
                ))}
                {details.map(({ name, value }) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
            <div role="alert">
                {notes.map(note => (
                    <div
                        key={note.title}
                        className={styles.note}
                        data-kind={note.kind}
                    >
                        <strong>{note.title}</strong>
                        {note.texts.map(text => (
                            <p key={text}>{text}</p>
                        ))}
                    </div>
                ))}
            </div>
            <div className="actions">
                <button type="button" disabled={isSending} onClick={onClose}>
                    {step === 'over' ? 'Close' : 'Go back'}
                </button>
                {step !== 'over' && (
                    <button
                        type="button"
                        className={
                            tone === 'sell' || tone === 'danger'
                                ? 'danger'
                                : 'main'
                        }
                        disabled={step !== 'ready'}
                        onClick={onSend}
                    >
                        {isSending
                            ? 'Sending'
                            : step === 'checking'
                              ? 'Checking'
                              : action}
                    </button>
                )}
            </div>
        </Dialog>
    )
}
