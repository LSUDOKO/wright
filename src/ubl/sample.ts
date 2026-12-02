/** A synthetic starting invoice for the editor, tests and docs. All parties are made up. */
import type { InvoiceDoc } from "./model";

export function sampleInvoice(): InvoiceDoc {
  return {
    kind: "Invoice",
    number: "NW-2026-0001",
    issueDate: "2026-12-01",
    dueDate: "2026-12-31",
    currency: "EUR",
    buyerReference: "PO-4711",
    seller: {
      name: "Northwind Studio BV",
      street: "Example Street 1",
      city: "Brussels",
      postalZone: "1000",
      country: "BE",
      vatId: "BE0000000097",
      endpointId: "0000000097",
      endpointScheme: "0208",
      legalId: "0000000097",
    },
    buyer: {
      name: "Aurelia Bakery BV",
      street: "Sample Lane 2",
      city: "Ghent",
      postalZone: "9000",
      country: "BE",
      vatId: "BE0000000196",
      endpointId: "0000000196",
      endpointScheme: "0208",
    },
    lines: [
      { name: "Design work", quantity: "10", unitCode: "HUR", price: "75.00", category: "S", rate: "21" },
      {
        name: "Stock photo licence",
        quantity: "1",
        unitCode: "C62",
        price: "120.00",
        category: "S",
        rate: "21",
      },
    ],
    iban: "BE00000000000000",
  };
}
