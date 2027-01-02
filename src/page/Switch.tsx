import type { Copier } from '@traderspost/orders'
import { noStartText } from '@traderspost/orders/text'
import { Button } from '@traderspost/react'
import { Card, CardContent } from '@traderspost/ui/card'
import type { Workspace } from '../workspace.ts'
import styles from './Switch.module.css'

/** Turns copying on, after it says what that means, and off. This is the only question before the orders in the other accounts. */
export function Switch({
    workspace,
    copier,
}: {
    workspace: Workspace
    copier: Copier
}) {
    const { isOn, source, targets, whyNot } = copier
    const { isLive } = workspace
    const ready = targets.filter(
        one => one.whyNot === null && !one.isPaused,
    ).length
    const count = ready === 1 ? '1 account' : `${ready} accounts`

    return (
        <section aria-label="Copying">
            <Card
                className={styles.card}
                data-on={isOn || undefined}
                data-live={(isOn && isLive) || undefined}
            >
                <CardContent className={styles.switch}>
                    <p>
                        {isOn ? (
                            <>
                                <strong>Copying is on</strong>
                                {isLive ? ' with real money' : ''}. What you do
                                in {source.account.label} is done in {count}{' '}
                                too. Keep this page open.
                            </>
                        ) : (
                            <>
                                <strong>Copying is off.</strong> Once it is on,
                                every order in {source.account.label} is sent to
                                the accounts below at once, and nothing asks you
                                again.
                            </>
                        )}
                    </p>
                    <div className={styles.buttons}>
                        {isOn ? (
                            <Button onClick={() => copier.stop()}>
                                Turn off copying
                            </Button>
                        ) : (
                            <Button
                                look={isLive ? 'danger' : 'main'}
                                disabled={whyNot !== null || ready === 0}
                                onClick={() => copier.start()}
                            >
                                {isLive
                                    ? 'Turn on copying with real money'
                                    : 'Turn on copying'}
                            </Button>
                        )}
                        <Button
                            className={styles.flatten ?? ''}
                            disabled={copier.isFlatteningSource}
                            onClick={() => workspace.askFlattenAll()}
                        >
                            Flatten all
                        </Button>
                    </div>
                    {!isOn && whyNot !== null && (
                        <p className={styles.why}>
                            {targets.length === 0
                                ? 'Add an account to copy to first.'
                                : noStartText(whyNot, source.account)}
                        </p>
                    )}
                </CardContent>
            </Card>
        </section>
    )
}
