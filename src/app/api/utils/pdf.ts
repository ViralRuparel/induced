import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`;

export class PdfExtractor {
  async extract(buf: Buffer) {
    const loadingTask = pdfjsLib.getDocument({ data: buf });
    const pdf = await loadingTask.promise;
    const pages = pdf.numPages;

    const paragraphs = [];
    for (let i = 1; i <= pages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map((it: any) => it.str).join(" ");
      // Split into paragraphs by two+ spaces or newlines
      const parts = text
        .split(/\n{2,}|\s{2,}/g)
        .map((s: string) => s.trim())
        .filter((s: string) => Boolean(s));
      let offset = 0;
      for (const t of parts) {
        paragraphs.push({
          text: t,
          page: i,
          section: null,
          startChar: offset,
          endChar: offset + t.length,
        });
        offset += t.length + 1;
      }
    }
    return { mime: "application/pdf", ext: "pdf", pages, paragraphs };
  }
}
