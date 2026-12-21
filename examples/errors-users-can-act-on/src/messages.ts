export const errorMessages = {
  runLoadFailed: "Couldn't load this run. Check your connection, then reload the page.",
  cardDeclined: (paymentId: string) =>
    `Your card was declined. Try another card, or ask your bank why. (Reference: ${paymentId})`,
};
