import logo from '../assets/traderspost-logo.svg'
import { signIn } from '../traderspost/sign-in.ts'
import styles from './Header.module.css'

export const Header = ({
    status,
    kind,
}: {
    status: string
    kind: 'live' | 'wait' | ''
}) => (
    <header className={styles.header}>
        <img src={logo} alt="TradersPost" width="152" height="16" />
        <output id="status" className={styles.status} data-kind={kind}>
            {status}
        </output>
        <button type="button" className="link" onClick={() => signIn.end()}>
            Sign out
        </button>
    </header>
)
