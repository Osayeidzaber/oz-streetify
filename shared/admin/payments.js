/** paid_amount after undoing a verification of `amount`; never below 0. */
export const unverifyAmount = (paid, amount) => Math.max(0, paid - amount);

/** Undo is only safe when the order still holds the money we verified and wasn't cancelled. */
export const canUnverify = (order, amount) =>
  order.status !== "cancelled" && ["paid", "partially_paid"].includes(order.payment_status) && order.paid_amount >= amount;
