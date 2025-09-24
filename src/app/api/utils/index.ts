import { HtmlExtractor } from "./html";
import { MdExtractor } from "./md";
import { PdfExtractor } from "./pdf";
import { TxtExtractor } from "./text";

const byExt = {
  html: HtmlExtractor,
  md: MdExtractor,
  pdf: PdfExtractor,
  txt: TxtExtractor,
};

export const getExtractor = (ext: string) => {
  return byExt[ext?.toLowerCase() as keyof typeof byExt] ?? new TxtExtractor();
};
