import { useStore } from '@traderspost/react'
import { useEffect } from 'react'
import type { Workspace } from '../workspace.ts'
import { Accounts } from './Accounts.tsx'
import { Activity } from './Activity.tsx'
import styles from './CopierPage.module.css'
import { FlattenDialog } from './FlattenDialog.tsx'
import { Header } from './Header.tsx'
import { OrderForm } from './OrderForm.tsx'
import { ReviewDialog } from './ReviewDialog.tsx'
import { Switch } from './Switch.tsx'
import { Totals } from './Totals.tsx'

/** How often it is drawn again at most. Prices come much faster. */
const DRAW_MS = 100

/** The page of a customer who is signed in: what the accounts are worth, how each stands, and an order form for the one that is copied. */
export function CopierPage({ workspace }: { workspace: Workspace }) {
    useStore(workspace, DRAW_MS)
    useStore(workspace.setup)
    const { copier, desk, books } = workspace
    const isOn = copier?.isOn ?? false
    useStaying(isOn)
    const live = books.filter(({ link }) => link === 'live').length

    return (
        <>
            <Header
                status={
                    books.length === 0
                        ? 'No accounts'
                        : live === books.length
                          ? 'Live'
                          : `${live} of ${books.length} live`
                }
                kind={live === books.length && live > 0 ? 'live' : 'wait'}
            />
            {copier === null || desk === null ? (
                <NoAccounts />
            ) : (
                <main className={styles.page}>
                    <div className={styles.top}>
                        <Totals workspace={workspace} />
                        <Switch workspace={workspace} copier={copier} />
                    </div>
                    <Accounts workspace={workspace} copier={copier} />
                    <div className={styles.below}>
                        <OrderForm
                            key={desk.book.account.key}
                            desk={desk}
                            notice={workspace.notice}
                        />
                        <Activity workspace={workspace} />
                    </div>
                    <FlattenDialog question={workspace.question} />
                    <ReviewDialog confirmation={desk.trader.confirmation} />
                </main>
            )}
        </>
    )
}

/** Nothing is copied once the page is gone, so the browser asks first. */
function useStaying(isOn: boolean): void {
    useEffect(() => {
        document.title = `${isOn ? 'Copying' : 'Copier'} | TradersPost`
        if (!isOn) {
            return
        }
        const ask = (event: Event) => event.preventDefault()
        addEventListener('beforeunload', ask)

        return () => removeEventListener('beforeunload', ask)
    }, [isOn])
}

const NoAccounts = () => (
    <main className={styles.waiting}>
        <h1>There is no account to copy yet</h1>
        <p>Connect at least two broker accounts to TradersPost, then reload.</p>
    </main>
)

/** The page before the accounts are read, or with why they could not be. */
export const WaitingPage = ({ why }: { why?: string }) => (
    <>
        <Header
            status={why === undefined ? 'Connecting' : 'No data'}
            kind={why === undefined ? 'wait' : ''}
        />
        <main className={styles.waiting}>
            {why === undefined ? (
                <p aria-busy>Reading your accounts</p>
            ) : (
                <>
                    <h1>Your accounts could not be loaded</h1>
                    <p>{why}</p>
                    <button type="button" onClick={() => location.reload()}>
                        Try again
                    </button>
                </>
            )}
        </main>
    </>
)
