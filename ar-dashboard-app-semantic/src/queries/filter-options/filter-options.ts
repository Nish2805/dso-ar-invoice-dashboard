import entitiesDax from "./entities.dax?raw";
import invoiceTypesDax from "./invoice-types.dax?raw";
import trxClassesDax from "./trx-classes.dax?raw";
import yearsDax from "./years.dax?raw";

const connection = "diezfinance";

/** Unfiltered reference lists for the filter-bar dropdowns — each query is tiny and cheap to cache. */
export const entityOptions = { connection, query: entitiesDax };
export const invoiceTypeOptions = { connection, query: invoiceTypesDax };
export const trxClassOptions = { connection, query: trxClassesDax };
export const yearOptions = { connection, query: yearsDax };
