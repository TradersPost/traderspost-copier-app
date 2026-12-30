import { Store } from '@traderspost/accounts'

const SHOWN_MS = 10_000

/** What became of the last order of the form, for a moment. */
export class Notice extends Store {
    text = ''
    #timer: ReturnType<typeof setTimeout> | undefined

    say(text: string): void {
        clearTimeout(this.#timer)
        this.text = text
        this.changed()
        if (text !== '') {
            this.#timer = setTimeout(() => this.say(''), SHOWN_MS)
        }
    }
}
