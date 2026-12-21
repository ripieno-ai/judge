import { NotFound } from "./errors.js";
import { invoices } from "./invoices.js";
import type { Router } from "./router.js";

export function registerInvoiceRoutes(router: Router) {
  router.get("/api/invoices/:id", async (ctx) => {
    const invoice = await invoices.byId(ctx.session.workspaceId, ctx.params.id);
    if (!invoice) throw new NotFound();

    return { status: 200, body: invoice };
  });
}
