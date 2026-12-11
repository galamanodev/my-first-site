import { memo } from "react";
import Markdown, { type Components } from "react-markdown";

// Only what a short chat reply needs. Anything else the bot writes (a heading,
// code, a table) is shown as its plain text, and an image is never loaded.
// HTML in the reply is never run: react-markdown shows it as text.
const ALLOWED = ["p", "strong", "em", "ul", "ol", "li", "a", "br"];

const COMPONENTS: Components = {
  // Opens in a new tab, so the visitor keeps the site. noopener noreferrer:
  // the new page can't control this tab or see where the visitor came from.
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-1 list-disc ps-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-1 list-decimal ps-5">{children}</ol>,
  p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0">{children}</p>,
};

// A bot reply, with its Markdown (bold, lists, links) shown as formatting.
function ChatMarkdown({ text }: { text: string }) {
  return (
    <Markdown
      allowedElements={ALLOWED}
      unwrapDisallowed
      components={COMPONENTS}
    >
      {text}
    </Markdown>
  );
}

// memo: while a reply streams in, only its own bubble is parsed again; the
// earlier replies keep the same text, so React skips them.
export default memo(ChatMarkdown);
