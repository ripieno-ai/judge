import { api } from "./api.js";

export async function invoicesOf(customerId: string) {
  try {
    return await api.listInvoices(customerId);
  } catch (error) {
    throw new Error(`could not list invoices for ${customerId}`, { cause: error });
  }
}
