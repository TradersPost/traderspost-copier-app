// Asks to sign in, or shows the accounts.

import { startApp } from '@traderspost/react'
import { CopierPage } from './page/CopierPage.tsx'
// The theme is there before anything is drawn.
import './theme.ts'
import { signIn } from './traderspost/sign-in.ts'
import { SignIn } from './welcome/SignIn.tsx'
import { openWorkspace } from './workspace.ts'

await startApp({
    signIn,
    welcome: reason => <SignIn reason={reason} />,
    open: async ({ show }) =>
        show(<CopierPage workspace={await openWorkspace(signIn.scopes)} />),
})
