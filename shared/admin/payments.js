/** paid_amount after undoing a verification of `amount`; never below 0. */
export const unverifyAmount = (paid, amount) => Math.max(0, paid - amount);
