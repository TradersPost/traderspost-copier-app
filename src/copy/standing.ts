// How an account stands, in a word and a sentence.

import type { AccountBook } from '@traderspost/accounts'
import type { Copier, CopyTarget, GotOut } from '@traderspost/orders'
import { copyText, gotOutText, noCopyText } from '@traderspost/orders/text'

export interface Standing {
    name: string
    /** What to know or to do about it, or empty. */
    why: string
    kind: 'good' | 'wait' | 'bad' | 'off'
    /** Whether the person has to say that they saw it. */
    isToSee?: boolean
}

const isLeft = ({ positions, orders, errors, isUnclear }: GotOut) =>
    positions.length + orders.length + errors.length > 0 || isUnclear

/** An account that closes, or was closed. Null for one that did neither. */
function outOf(
    isFlattening: boolean,
    left: GotOut | null,
    { read, link, positions, working }: AccountBook,
): Standing | null {
    if (isFlattening) {
        return { name: 'Flattening', why: '', kind: 'wait' }
    }

    // A slow broker closes it after the wait was over.
    const isFlatByNow =
        read === 'ready' &&
        link === 'live' &&
        positions.size + working.length === 0

    return left === null
        ? null
        : isLeft(left) && (left.isUnclear || !isFlatByNow)
          ? { name: 'Not flat', why: gotOutText(left), kind: 'bad' }
          : null
}

export function sourceStanding(copier: Copier): Standing {
    const { source, isFlatteningSource, sourceGotOut, isOn } = copier
    const out = outOf(isFlatteningSource, sourceGotOut, source)
    if (out !== null) {
        return out
    }
    const missing = missingIn(source)
    if (missing !== null) {
        return missing
    }

    return isOn
        ? { name: 'Copied', why: '', kind: 'good' }
        : { name: 'Copying is off', why: '', kind: 'off' }
}

function missingIn({ account, read, link }: AccountBook): Standing | null {
    if (link === 'unsupported') {
        return {
            name: 'Not live',
            why: `${account.broker} does not send changes live, so this account cannot be copied.`,
            kind: 'bad',
        }
    }
    if (read === 'failed') {
        return {
            name: 'Disconnected',
            why: `${account.broker} could not be reached.`,
            kind: 'bad',
        }
    }

    return read === 'loading' || link === 'connecting'
        ? { name: 'Connecting', why: '', kind: 'wait' }
        : link === 'live'
          ? null
          : {
                name: 'Disconnected',
                why: 'This account is not live right now, so nothing is copied.',
                kind: 'bad',
            }
}

export function targetStanding(
    target: CopyTarget,
    { isOn }: Pick<Copier, 'isOn'>,
): Standing {
    const { account, book, isFlattening, gotOut, problem, isPaused, whyNot } =
        target
    const out = outOf(isFlattening, gotOut, book)
    if (out !== null) {
        return { ...out, isToSee: !isFlattening }
    }
    if (target.isUnclear) {
        return {
            name: 'Check this account',
            why:
                problem === null
                    ? 'An order got no answer. Look at your broker first.'
                    : copyText(problem),
            kind: 'bad',
            isToSee: true,
        }
    }
    if (problem !== null) {
        return {
            name: problem.kind === 'refused' ? 'Order rejected' : 'Not copied',
            why: copyText(problem),
            kind: 'bad',
            isToSee: true,
        }
    }
    const why = noCopyText(whyNot, account)
    switch (whyNot) {
        case 'ratio':
        case 'max':
            return { name: 'Needs a size', why, kind: 'wait' }
        case 'not-allowed':
        case 'disabled':
        case 'untold':
            return { name: 'Cannot trade', why, kind: 'bad' }
        case 'reading':
        case 'link':
            return missingIn(book) ?? { name: 'Disconnected', why, kind: 'bad' }
    }
    if (isPaused) {
        return {
            name: 'Paused',
            why: gotOut === null ? '' : 'Flat: no positions and no orders.',
            kind: 'off',
        }
    }
    if (!isOn) {
        return { name: 'Ready', why: '', kind: 'off' }
    }

    return target.isOutOfStep
        ? {
              name: 'Out of step',
              why: 'It does not hold what it should.',
              kind: 'wait',
          }
        : { name: 'Copying', why: '', kind: 'good' }
}
