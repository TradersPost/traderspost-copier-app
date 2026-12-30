import { copyText } from '@traderspost/orders/text'
import type { Workspace } from '../workspace.ts'
import styles from './Activity.module.css'

/** What was done in the other accounts, and what was not, the newest first. */
export const Activity = ({
    workspace: { events },
}: {
    workspace: Workspace
}) => (
    <section aria-labelledby="activity-title" className={styles.activity}>
        <h2 id="activity-title">Activity</h2>
        {events.length === 0 ? (
            <p>What is copied, and what is not, shows up here.</p>
        ) : (
            <ol>
                {events.map(event => (
                    <li
                        key={event.id}
                        data-kind={
                            event.kind === 'refused' || event.kind === 'unclear'
                                ? 'bad'
                                : event.kind === 'left'
                                  ? 'left'
                                  : ''
                        }
                    >
                        <time dateTime={event.at.toISOString()}>
                            {event.at.toLocaleTimeString()}
                        </time>
                        <strong>{event.account.label}</strong>
                        <span>{copyText(event)}</span>
                    </li>
                ))}
            </ol>
        )}
    </section>
)
