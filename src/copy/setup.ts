// Which account is copied, to which others, and in what size. Kept in this browser. That copying was on is never kept: the person turns it on
// each time.

import { type Account, idOf, Store } from '@traderspost/accounts'
import type { CopySettings } from '@traderspost/orders'

/** What is typed for one account, as text. */
export interface Size {
    ratio: string
    /** Empty until the person says how large a position may get. */
    max: string
    how: CopySettings['how']
}

interface Kept {
    source: string
    targets: string[]
    sizes: Record<string, Size>
}

const KEY = 'copier'
const START: Size = { ratio: '1', max: '', how: 'orders' }

/** The number in a field, or 0 while there is none above it. */
export const numberIn = (text: string): number => Math.max(0, Number(text)) || 0

export class Setup extends Store {
    #kept: Kept

    /** What was chosen before, as far as those accounts are still there. */
    constructor(accounts: Account[]) {
        super()
        const ids = accounts.filter(({ id }) => id !== undefined).map(idOf)
        const { source = '', targets = [], sizes = {} } = readKept()
        const first = accounts.find(({ canTrade }) => canTrade) ?? accounts[0]
        const chosen = ids.includes(source) ? source : (first?.id ?? '')
        this.#kept = {
            source: chosen,
            targets: ids.filter(id => targets.includes(id) && id !== chosen),
            sizes,
        }
    }

    get source(): string {
        return this.#kept.source
    }

    get targets(): readonly string[] {
        return this.#kept.targets
    }

    sizeOf(id: string): Size {
        return this.#kept.sizes[id] ?? START
    }

    settingsOf(id: string): CopySettings {
        const { ratio, max, how } = this.sizeOf(id)

        return { ratio: numberIn(ratio), max: numberIn(max), how }
    }

    /** The account that was copied is no target by itself: the person adds it. */
    copyFrom(id: string): void {
        this.#keep({
            source: id,
            targets: this.targets.filter(one => one !== id),
        })
    }

    add(id: string): void {
        if (id !== this.source && !this.targets.includes(id)) {
            this.#keep({ targets: [...this.targets, id] })
        }
    }

    remove(id: string): void {
        this.#keep({ targets: this.targets.filter(one => one !== id) })
    }

    size(id: string, change: Partial<Size>): void {
        this.#keep({
            sizes: {
                ...this.#kept.sizes,
                [id]: { ...this.sizeOf(id), ...change },
            },
        })
    }

    #keep(change: Partial<Kept>): void {
        this.#kept = { ...this.#kept, ...change }
        localStorage.setItem(KEY, JSON.stringify(this.#kept))
        this.changed()
    }
}

/** What is kept can be of an older version, or changed by hand. */
function readKept(): Partial<Kept> {
    try {
        const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
        if (!isRecord(kept)) {
            return {}
        }
        const { source, targets, sizes } = kept

        return {
            source: typeof source === 'string' ? source : '',
            targets: Array.isArray(targets)
                ? targets.filter(one => typeof one === 'string')
                : [],
            sizes: Object.fromEntries(
                Object.entries(isRecord(sizes) ? sizes : {}).map(
                    ([id, size]) => [id, sizeIn(size)],
                ),
            ),
        }
    } catch {
        return {}
    }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null

function sizeIn(kept: unknown): Size {
    const { ratio, max, how } = isRecord(kept) ? kept : {}

    return {
        ratio: typeof ratio === 'string' ? ratio : START.ratio,
        max: typeof max === 'string' ? max : START.max,
        how: how === 'fills' ? 'fills' : 'orders',
    }
}
