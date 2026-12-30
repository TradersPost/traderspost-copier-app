// @vitest-environment jsdom
import type { Account } from '@traderspost/accounts'
import { beforeEach, expect, test } from 'vitest'
import { numberIn, Setup } from '../src/copy/setup.ts'

const account = (id: string, canTrade = true) =>
    ({ id, canTrade, label: id }) as Account
const ACCOUNTS = [account('a', false), account('b'), account('c')]

beforeEach(() => localStorage.clear())

test('starts with an account that can trade, and copies to none before the person chose', () => {
    const setup = new Setup(ACCOUNTS)

    expect(setup.source).toBe('b')
    expect(setup.targets).toEqual([])
    // No largest position is made up.
    expect(setup.settingsOf('c')).toEqual({ ratio: 1, max: 0, how: 'orders' })
})

test('keeps what was chosen, as far as the accounts are still there', () => {
    const setup = new Setup(ACCOUNTS)
    setup.add('a')
    setup.add('c')
    setup.size('c', { ratio: '0.5', max: '3', how: 'fills' })

    const again = new Setup(ACCOUNTS)
    expect(again.targets).toEqual(['a', 'c'])
    expect(again.settingsOf('c')).toEqual({ ratio: 0.5, max: 3, how: 'fills' })
    expect(new Setup([account('b')]).targets).toEqual([])
})

test('an account is never copied to itself, and keeps no copy of the source', () => {
    const setup = new Setup(ACCOUNTS)
    setup.add('b')
    expect(setup.targets).toEqual([])
    setup.add('c')
    setup.copyFrom('c')
    expect(setup.source).toBe('c')
    expect(setup.targets).toEqual([])
})

test('what is kept can be broken', () => {
    for (const kept of [
        'no json',
        'null',
        '[]',
        '{"source":3,"targets":[1,"c"],"sizes":{"c":{"ratio":2,"how":"?"}}}',
    ]) {
        localStorage.setItem('copier', kept)
        const setup = new Setup(ACCOUNTS)
        expect(setup.source).toBe('b')
        expect(setup.sizeOf('c')).toEqual({
            ratio: '1',
            max: '',
            how: 'orders',
        })
    }
})

test('a number is above 0 or none', () => {
    expect(['2', '0.5', '-1', 'x', ''].map(numberIn)).toEqual([2, 0.5, 0, 0, 0])
})
