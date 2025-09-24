import { JSDOM } from "jsdom";

export class HtmlExtractor {
  async extract(buf: Buffer) {
    const html = Buffer.isBuffer(buf) ? buf.toString("utf8") : buf;
    const dom = new JSDOM(html);
    const doc = dom.window.document;

    const paragraphs: any[] = [];
    let currentSection: string | null = null;
    doc.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote").forEach((el) => {
      if (/^H\d$/.test(el.tagName)) {
        currentSection = el.textContent
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "-");
      } else {
        const text = el.textContent.trim();
        if (text)
          paragraphs.push({ text, section: currentSection, page: null } as any);
      }
    });
    return { mime: "text/html", ext: "html", paragraphs };
  }
}
