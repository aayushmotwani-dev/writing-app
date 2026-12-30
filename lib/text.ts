import { getParagraphs } from "./analysis.ts";

export function countWords(manuscript: string | undefined): number {
  return getParagraphs(manuscript ?? "").reduce((sum, p) => sum + p.split(/\s+/).filter(Boolean).length, 0);
}

/** Offers a text as a file. Everything stays on this device. */
export function saveFile(name: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileName = (title: string) => title.replace(/[\\/:*?"<>|]+/g, "").trim() || "Untitled";

/** The manuscript as Markdown. Runs in the browser, because it reads the HTML with DOMParser. */
export function toMarkdown(title: string, html: string): string {
  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    const inner = [...node.childNodes].map(inline).join("");
    switch (node.nodeName) {
      case "STRONG": return inner.trim() ? `**${inner}**` : inner;
      case "EM": return inner.trim() ? `*${inner}*` : inner;
      case "S": return `~~${inner}~~`;
      case "CODE": return `\`${inner}\``;
      case "A": return `[${inner}](${(node as Element).getAttribute("href")})`;
      case "BR": return "  \n";
      default: return inner;
    }
  };
  const block = (el: Element): string => {
    switch (el.nodeName) {
      case "H1": return `## ${inline(el)}`;
      case "H2": return `### ${inline(el)}`;
      case "HR": return "---";
      case "BLOCKQUOTE": return [...el.children].map(block).join("\n\n").replace(/^/gm, "> ");
      case "UL": return [...el.children].map((li) => `- ${[...li.children].map(block).join("\n  ")}`).join("\n");
      case "OL": return [...el.children].map((li, i) => `${i + 1}. ${[...li.children].map(block).join("\n   ")}`).join("\n");
      case "PRE": return `\`\`\`\n${el.textContent}\n\`\`\``;
      default: return inline(el);
    }
  };
  const plain = !/<[a-z][^>]*>/i.test(html);
  const body = plain
    ? getParagraphs(html)
    : [...new DOMParser().parseFromString(html, "text/html").body.children].map(block);
  return `# ${title}\n\n${body.filter((part) => part.trim()).join("\n\n")}\n`;
}
