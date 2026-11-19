function csvEscape(value: string): string {
    if (/[",\n]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

/** Downloads a client-side-generated CSV file — no server round trip. */
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null)[][]): void {
    const lines = [headers.map(csvEscape).join(",")];
    for (const row of rows) {
        lines.push(row.map((v) => csvEscape(v == null ? "" : String(v))).join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
