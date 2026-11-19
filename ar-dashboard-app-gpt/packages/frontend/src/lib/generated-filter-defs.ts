// Auto-generated from the plan step — do not hand-edit (overwritten on the next `npm run generate`).
import type { FilterDef } from "./filter-conditions";

export const filterDefs: FilterDef[] = [
    {
        "key": "year",
        "label": "Year",
        "table": "Dim - Dates",
        "column": "Year",
        "interaction": "dropdown",
        "valueType": "number"
    },
    {
        "key": "business-unit",
        "label": "Business Unit",
        "table": "Dim - Business Unit",
        "column": "Business Name",
        "interaction": "dropdown",
        "valueType": "text"
    },
    {
        "key": "quarter",
        "label": "Quarter",
        "table": "Dim - Dates",
        "column": "Quarter",
        "interaction": "dropdown",
        "valueType": "number"
    },
    {
        "key": "invoice-month",
        "label": "Invoice Month",
        "table": "Dim - Dates",
        "column": "Start_of_Month",
        "interaction": "click",
        "valueType": "date"
    },
    {
        "key": "customer",
        "label": "Customer",
        "table": "Dim - Customer",
        "column": "PartyName",
        "interaction": "click",
        "valueType": "text"
    },
    {
        "key": "invoice-source",
        "label": "Invoice Source",
        "table": "Dim - AR Invoice Source",
        "column": "Name",
        "interaction": "click",
        "valueType": "text"
    },
    {
        "key": "transaction-class",
        "label": "Transaction Class",
        "table": "Fact - AR Invoice",
        "column": "Transaction Class",
        "interaction": "click",
        "valueType": "text"
    }
];
