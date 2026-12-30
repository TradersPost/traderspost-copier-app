import {
    SettingsButton,
    SignalToasts,
    TopBar,
    useStore,
} from '@traderspost/react'
import { FlattenDialog, ReviewDialog } from '@traderspost/react/orders'
import { useEffect } from 'react'
import type { Question } from '../copy/question.ts'
import { theme } from '../theme.ts'
import { signIn } from '../traderspost/sign-in.ts'
import type { Workspace } from '../workspace.ts'
import { Accounts } from './Accounts.tsx'
import { Activity } from './Activity.tsx'
import styles from './CopierPage.module.css'
import { OrderForm } from './OrderForm.tsx'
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
            <TopBar
                onSignOut={() => signIn.end()}
                end={
                    <SettingsButton theme={theme} signals={workspace.signals} />
                }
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
                    <Flattening question={workspace.question} />
                    <ReviewDialog confirmation={desk.trader.confirmation} />
                </main>
            )}
            <SignalToasts signals={workspace.signals} />
        </>
    )
}

/** The one question before accounts are closed. */
function Flattening({ question }: { question: Question }) {
    useStore(question)
    const { asked } = question

    return (
        asked !== null && (
            <FlattenDialog
                title={asked.title}
                text={asked.text}
                action={asked.action}
                books={asked.books}
                onAnswer={isYes => question.answer(isYes)}
            />
        )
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
    <main className="tp-waiting">
        <h1>There is no account to copy yet</h1>
        <p>Connect at least two broker accounts to TradersPost, then reload.</p>
    </main>
)
