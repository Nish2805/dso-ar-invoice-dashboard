// Auto-generated from the plan step — do not hand-edit (overwritten on the next `npm run generate`).
import type { FilterDef } from "./filter-conditions";

export const filterDefs: FilterDef[] = [
    {
        "key": "business-unit",
        "label": "Business Unit",
        "table": "Dim - Business Unit",
        "column": "Business Name",
        "interaction": "dropdown",
        "valueType": "text"
    },
    {
        "key": "year",
        "label": "Year",
        "table": "Dim - Dates",
        "column": "Year",
        "interaction": "dropdown",
        "valueType": "number"
    },
    {
        "key": "month",
        "label": "Month",
        "table": "Dim - Dates",
        "column": "Month_Name",
        "interaction": "dropdown",
        "valueType": "text"
    },
    {
        "key": "invoice-month-click",
        "label": "Selected Invoice Month",
        "table": "Dim - Dates",
        "column": "Start_of_Month",
        "interaction": "click",
        "valueType": "date"
    },
    {
        "key": "customer-click",
        "label": "Selected Customer",
        "table": "Dim - Customer",
        "column": "PartyName",
        "interaction": "click",
        "valueType": "text"
    },
    {
        "key": "invoice-source-click",
        "label": "Selected Invoice Source",
        "table": "Dim - AR Invoice Source",
        "column": "Name",
        "interaction": "click",
        "valueType": "text"
    },
    {
        "key": "transaction-class-click",
        "label": "Selected Transaction Class",
        "table": "Fact - AR Invoice",
        "column": "Transaction Class",
        "interaction": "click",
        "valueType": "text"
    }
];
