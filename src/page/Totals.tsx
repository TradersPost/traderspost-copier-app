import { plural } from '@traderspost/accounts/text'
import { Totals as Sums } from '@traderspost/react'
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

            return (
                books.length > 0 && (
                    <div key={mode}>
                        <h2>
                            {name}
                            <small>{plural(books.length, 'account')}</small>
                        </h2>
                        <Sums portfolio={workspace.portfolio} books={books} />
                    </div>
                )
            )
        })}
    </section>
)
