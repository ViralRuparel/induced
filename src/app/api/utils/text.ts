export class TxtExtractor {
  async extract(buf: Buffer) {
    const text = Buffer.isBuffer(buf) ? buf.toString("utf8") : buf;
    const parts = text
      .split(/\n{2,}/g)
      .map((s) => s.trim())
      .filter(Boolean);
    const paragraphs = parts.map((t) => ({
      text: t,
      page: null,
      section: null,
    }));
    return { mime: "text/plain", ext: "txt", paragraphs };
  }
}
