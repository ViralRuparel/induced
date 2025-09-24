import { unified } from "unified";
import remarkParse from "remark-parse";

export class MdExtractor {
  async extract(buf: Buffer) {
    const md = Buffer.isBuffer(buf) ? buf.toString("utf8") : buf;
    const tree = unified().use(remarkParse).parse(md);
    const paragraphs: any[] = [];
    let currentSection: string | null = null;

    function walk(node: any) {
      if (node.type === "heading") {
        const text = node.children
          ?.map((c: any) => c.value || "")
          .join(" ")
          .trim();
        currentSection = text ? text.toLowerCase().replace(/\s+/g, "-") : null;
      }
      if (
        node.type === "paragraph" ||
        node.type === "blockquote" ||
        node.type === "listItem"
      ) {
        const text = (node.children || [])
          .map((c: any) => c.value || "")
          .join(" ")
          .trim();
        if (text)
          paragraphs.push({ text, section: currentSection, page: null } as any);
      }
      (node.children || []).forEach(walk);
    }
    walk(tree);

    return { mime: "text/markdown", ext: "md", paragraphs };
  }
}
