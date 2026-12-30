import { type AccountBook, Store } from '@traderspost/accounts'

/** What is about to be closed, for the person to say yes to. */
export interface Asked {
    title: string
    text: string
    books: AccountBook[]
    /** What the button says. */
    action: string
    run: () => Promise<void>
}

/** The one question before accounts are closed. */
export class Question extends Store {
    asked: Asked | null = null

    ask(asked: Asked): void {
        this.asked = asked
        this.changed()
    }

    answer(isYes: boolean): void {
        const { asked } = this
        this.asked = null
        this.changed()
        if (isYes) {
            asked?.run().catch(console.error)
        }
    }
}
