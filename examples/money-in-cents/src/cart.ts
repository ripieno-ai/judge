export interface CartLine {
  name: string;
  priceInCents: number;
  quantity: number;
}

export function cartTotalInCents(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.priceInCents * line.quantity, 0);
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
