import type { AccountBook } from '@traderspost/accounts'
import { listOf, plural, positionText } from '@traderspost/accounts/text'
import { BrokerLogo, Dialog, useStore } from '@traderspost/react'
import type { Question } from '../copy/question.ts'
import styles from './FlattenDialog.module.css'

/** The accounts that would be closed, with what is in them. */
export function FlattenDialog({ question }: { question: Question }) {
    useStore(question)
    const { asked } = question

    return (
        asked !== null && (
            <Dialog
                aria-labelledby="flatten-title"
                onClose={() => question.answer(false)}
            >
                <h2 id="flatten-title">{asked.title}</h2>
                <p className="help">{asked.text}</p>
                <ul className={styles.list}>
                    {asked.books.map(book => (
                        <li key={book.account.key}>
                            <BrokerLogo name={book.account.broker} />
                            <strong>{book.account.label}</strong>
                            <span>{contentOf(book)}</span>
                        </li>
                    ))}
                </ul>
                <div className="tp-actions">
                    <button
                        type="button"
                        onClick={() => question.answer(false)}
                    >
                        Go back
                    </button>
                    <button
                        type="button"
                        className="tp-danger"
                        onClick={() => question.answer(true)}
                    >
                        {asked.action}
                    </button>
                </div>
            </Dialog>
        )
    )
}

function contentOf({ read, positions, working }: AccountBook): string {
    if (read !== 'ready') {
        return 'What it holds is not known'
    }
    const parts = [
        ...[...positions.values()].map(positionText),
        ...(working.length > 0 ? [plural(working.length, 'open order')] : []),
    ]

    return parts.length === 0 ? 'Flat already' : listOf(parts)
}
