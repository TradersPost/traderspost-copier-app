/** What is held, where short is below zero. */
export const heldText = (quantity: number): string =>
    quantity === 0
        ? 'Flat'
        : `${quantity > 0 ? 'Long' : 'Short'} ${Math.abs(quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })}`
