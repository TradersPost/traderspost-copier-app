// The built app in a browser, against the mock: what is sent to the other accounts, and only while copying is on.
import { test as base, expect, type Page } from '@playwright/test'

/** Fails a test when the page logs an error, as one the security policy stops. */
const test = base.extend<{ noErrors: undefined }>({
    noErrors: [
        async ({ page }, use) => {
            const errors: string[] = []
            page.on('pageerror', error => errors.push(error.message))
            page.on('console', message => {
                if (message.type() === 'error') {
                    errors.push(message.text())
                }
            })
            await use(undefined)
            expect(errors).toEqual([])
        },
        { auto: true },
    ],
})

const row = (page: Page, name: string) =>
    page.getByRole('row').filter({ hasText: name })
const button = (page: Page, name: string | RegExp) =>
    page.getByRole('button', { name })
const dialog = (page: Page) => page.getByRole('dialog')

/** Signs in. All tests share the accounts, so each ends with flat ones. */
async function open(page: Page, { isLive = false } = {}): Promise<void> {
    await page.goto('/')
    if (isLive) {
        await page
            .getByRole('checkbox', {
                name: 'Also allow trading with real money',
            })
            .check()
    }
    await button(page, 'Sign in to TradersPost').click()
    await page.getByRole('link', { name: 'Allow' }).click()
    await expect(page.locator('#status')).toHaveText('Live')
}

async function add(page: Page, name: string, ratio: string, max: string) {
    await page.getByRole('combobox', { name: 'Add account' }).click()
    await page.getByRole('option', { name }).click()
    await row(page, name).getByLabel('Multiplier').fill(ratio)
    await row(page, name).getByLabel('Largest position').fill(max)
}

async function flattenAll(page: Page) {
    await button(page, 'Flatten all').click()
    await dialog(page).getByRole('button', { name: 'Flatten all' }).click()
}

async function order(
    page: Page,
    fields: Record<string, string>,
    side = 'Buy',
): Promise<void> {
    await page.getByText(side, { exact: true }).click()
    for (const [name, value] of Object.entries(fields)) {
        await (name === 'Type'
            ? page.getByLabel(name).selectOption(value)
            : page.getByLabel(name, { exact: true }).fill(value))
    }
    await button(page, /^Review (buy|sell) order$/).click()
    await expect(dialog(page)).toContainText(`${side} ${fields.Quantity}`)
    await dialog(page).getByRole('button').last().click()
    await expect(dialog(page)).toBeHidden()
    await expect(
        page.getByRole('status').filter({ hasText: /sent/i }),
    ).toBeVisible()
}

async function chooseMnq(page: Page): Promise<number> {
    await page.getByRole('combobox', { name: 'Symbol' }).fill('MNQ')
    await page.getByRole('option', { name: /^MNQ/ }).first().click()
    const price = page.getByLabel('Price', { exact: true })
    await expect(price).toHaveText(/^2\d,/)

    return Math.round(Number((await price.textContent())?.replaceAll(',', '')))
}

/** Every request that changes something at a broker. One that only asks what would happen says so in its query. */
function writesOf(page: Page): string[] {
    const writes: string[] = []
    page.on('request', request => {
        const { pathname, search } = new URL(request.url())
        if (
            request.method() !== 'GET' &&
            /orders|positions/.test(pathname) &&
            search === ''
        ) {
            writes.push(`${request.method()} ${pathname}`)
        }
    })

    return writes
}

test('nothing is copied before it is turned on, then each account gets its size once', async ({
    page,
}) => {
    await open(page)
    await expect(button(page, 'Turn on copying')).toBeDisabled()
    await add(page, 'Evaluation', '1', '')
    await expect(row(page, 'Evaluation')).toContainText('Needs a size')
    await row(page, 'Evaluation').getByLabel('Largest position').fill('3')
    await add(page, 'New strategy', '0.5', '5')
    await chooseMnq(page)
    await order(page, { Quantity: '1' })
    await expect(row(page, 'TradersPost Paper')).toContainText('Long 1')
    await expect(row(page, 'Evaluation')).toContainText('No positions')

    const writes = writesOf(page)
    await button(page, 'Turn on copying').click()
    await expect(page.getByText('Copying is on')).toBeVisible()
    expect(writes).toEqual([])
    await order(page, { Quantity: '4' })
    // From 1 to 5 in the source: at most 3, without the 1 that was there before, and half of it.
    await expect(row(page, 'Evaluation')).toContainText('Long 2')
    await expect(row(page, 'New strategy')).toContainText('Long 2')
    expect(writes).toHaveLength(3)

    await flattenAll(page)
    await expect(page.getByText('Copying is off.')).toBeVisible()
    for (const name of ['TradersPost Paper', 'Evaluation', 'New strategy']) {
        await expect(row(page, name)).toContainText('No positions or orders')
    }
})

test('an account without a largest position says so while copying is on', async ({
    page,
}) => {
    await open(page)
    await add(page, 'Evaluation', '1', '3')
    await add(page, 'New strategy', '1', '')
    await button(page, 'Turn on copying').click()

    await expect(row(page, 'Evaluation')).toContainText('× 1, at most 3')
    await expect(row(page, 'New strategy')).toContainText(
        '× 1, largest position not set',
    )
    await expect(row(page, 'New strategy')).not.toContainText('at most')
    await flattenAll(page)
})

test('an order that waits is copied, and its cancel too', async ({ page }) => {
    await open(page)
    await add(page, 'Evaluation', '2', '9')
    const price = await chooseMnq(page)
    await button(page, 'Turn on copying').click()
    await order(page, {
        Type: 'limit',
        Quantity: '1',
        'Limit price': String(price - 1_000),
    })
    await expect(row(page, 'Evaluation')).toContainText(/Buy 2 MNQ\w+, limit/)
    await row(page, 'TradersPost Paper')
        .getByRole('button', { name: /^Cancel/ })
        .click()
    await dialog(page).getByRole('button').last().click()
    await expect(row(page, 'Evaluation')).toContainText(
        'No positions or orders',
    )
    await flattenAll(page)
})

test('a paused account falls out of step, and one button brings it back', async ({
    page,
}) => {
    await open(page)
    await add(page, 'Evaluation', '1', '9')
    await chooseMnq(page)
    await button(page, 'Turn on copying').click()
    const target = row(page, 'Evaluation')
    await target.getByRole('button', { name: 'Pause' }).click()
    await order(page, { Quantity: '2' })
    await expect(target).toContainText('should be long 2')
    await expect(target).toContainText('Paused')
    await target.getByRole('button', { name: 'Resume' }).click()
    await expect(target).toContainText('Out of step')

    const writes = writesOf(page)
    await target.getByRole('button', { name: /^Match/ }).click()
    await expect(target).toContainText('Long 2')
    await expect(target).toContainText('Copying')
    expect(writes).toHaveLength(1)

    // One account by itself, after a question that says what is in it.
    await target.getByRole('button', { name: 'Flatten' }).click()
    await expect(dialog(page)).toContainText(/Long 2 MNQ/)
    await dialog(page).getByRole('button', { name: 'Go back' }).click()
    expect(writes).toHaveLength(1)
    await target.getByRole('button', { name: 'Flatten' }).click()
    await dialog(page).getByRole('button', { name: 'Flatten' }).click()
    await expect(target).toContainText('Paused')
    await expect(target).toContainText('Flat: no positions and no orders.')
    await expect(row(page, 'TradersPost Paper')).toContainText('Long 2')
    await flattenAll(page)
    await expect(row(page, 'TradersPost Paper')).toContainText('No positions')
})

test('copying is off after a reload, and the accounts and sizes are kept', async ({
    page,
}) => {
    await open(page)
    await add(page, 'Evaluation', '3', '7')
    await button(page, 'Turn on copying').click()
    page.on('dialog', asked => asked.accept())
    await page.reload()
    await expect(page.getByText('Copying is off.')).toBeVisible()
    const target = row(page, 'Evaluation')
    await expect(target.getByLabel('Multiplier')).toHaveValue('3')
    await expect(target.getByLabel('Largest position')).toHaveValue('7')
})

test('the light theme is there again after a reload', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radio', { name: 'Light' }).check({ force: true })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('real money has to be allowed, and is marked', async ({ page }) => {
    await open(page)
    await add(page, 'Index futures', '1', '1')
    await expect(row(page, 'Index futures')).toContainText('Cannot trade')
    await expect(button(page, 'Turn on copying')).toBeDisabled()

    await button(page, 'Allow it').click()
    await page.getByRole('link', { name: 'Allow' }).click()
    await expect(button(page, 'Turn on copying with real money')).toBeEnabled()
    await expect(row(page, 'Index futures')).toContainText('Real money')
})
