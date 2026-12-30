import { moneyText, profitText, signedText } from '@traderspost/accounts/text'

const withCurrency = (text: string, currency: string) =>
    currency === 'USD' ? text : `${text} ${currency}`

/** An amount of money, as $1,234.50 or 1,234.50 EUR. */
export const amountIn = (amount: number, currency: string): string =>
    withCurrency(
        currency === 'USD'
            ? signedText(amount).replace(moneyText(amount), '$$$&')
            : signedText(amount),
        currency,
    )

/** What was made or lost, with its sign. A dash is one that is not known, which is not zero. */
export const profitIn = (profit: number | null, currency: string): string =>
    profit === null
        ? '–'
        : withCurrency(
              currency === 'USD'
                  ? profitText(profit).replace(moneyText(profit), '$$$&')
                  : profitText(profit),
              currency,
          )

/** What is held, where short is below zero. */
export const heldText = (quantity: number): string =>
    quantity === 0
        ? 'Flat'
        : `${quantity > 0 ? 'Long' : 'Short'} ${Math.abs(quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })}`

/** "A", "A and B" or "A, B and C". */
export const listOf = (names: string[]): string =>
    new Intl.ListFormat('en').format(names)
