// Asks to sign in, or shows the accounts.

import { messageOf } from '@traderspost/accounts'
import { type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CopierPage, WaitingPage } from './page/CopierPage.tsx'
import { signIn } from './traderspost/sign-in.ts'
import { SignIn } from './welcome/SignIn.tsx'
import { openWorkspace } from './workspace.ts'

if (location.hostname === 'localhost') {
    // TradersPost sends the person back to the address with numbers.
    location.hostname = '127.0.0.1'
}
const root = document.getElementById('root')
if (root === null) {
    throw new Error('index.html has no element with the id "root".')
}
const page = createRoot(root)
const show = (shown: ReactNode) => page.render(<StrictMode>{shown}</StrictMode>)

const result = await signIn.resume()
if (signIn.isSignedIn) {
    show(<WaitingPage />)
    try {
        show(<CopierPage workspace={await openWorkspace(signIn.scopes)} />)
    } catch (error) {
        console.error(error)
        show(<WaitingPage why={messageOf(error)} />)
    }
} else {
    show(<SignIn reason={result === 'signed-in' ? null : result} />)
}
