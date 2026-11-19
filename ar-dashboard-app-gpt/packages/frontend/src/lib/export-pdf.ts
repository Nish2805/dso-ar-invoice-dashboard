/**
 * Captures `element` and triggers a direct PDF file download — unlike
 * `window.print()`, this never opens the browser's print dialog. html2canvas
 * screenshots the DOM (so dashboard theming/charts come through as rendered),
 * then jsPDF slices that screenshot across A4 pages and saves it as a file.
 */
export async function downloadElementAsPdf(element: HTMLElement, filename: string): Promise<void> {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);

    const backgroundColor = window.getComputedStyle(document.body).backgroundColor;

    const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor,
        useCORS: true,
        onclone: (clonedDoc) => {
            clonedDoc.querySelectorAll<HTMLElement>(".print-hide").forEach((node) => {
                node.style.display = "none";
            });
        },
    });

    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const imgData = canvas.toDataURL("image/png");

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
    }

    pdf.save(filename);
}
