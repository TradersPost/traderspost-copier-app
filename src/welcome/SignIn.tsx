import { type NotSignedIn, SignInPage } from '@traderspost/react'
import { goToSignIn } from '../traderspost/sign-in.ts'

export const SignIn = ({ reason }: { reason: NotSignedIn | null }) => (
    <SignInPage
        title={
            <>
                One trade.
                <br />
                All your accounts.
            </>
        }
        lead="Trade in one of your broker accounts, and have the same done in the others, each in a size of its own."
        help="Copying is off until you turn it on, and only between your own accounts. This app never sees your password."
        footer="An official TradersPost app, built with the App Kit."
        asksForLive
        reason={reason}
        onSignIn={goToSignIn}
    />
)
