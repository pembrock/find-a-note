import Markdown from "react-markdown";
import { BrowserOpenURL } from "../wailsjs/runtime/runtime";

function httpsUrl(value: string) {
  if (!/^https:\/\//i.test(value)) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {
    // Leave invalid and unsupported destinations as plain text.
  }
  return "";
}

export function UpdateNotes({ notes }: { notes: string }) {
  return (
    <Markdown
      skipHtml
      disallowedElements={["img"]}
      urlTransform={httpsUrl}
      components={{
        a: ({ href, children }) =>
          href ? (
            <a
              href={href}
              onClick={(event) => {
                event.preventDefault();
                BrowserOpenURL(href);
              }}
              onAuxClick={(event) => {
                if (event.button !== 1) return;
                event.preventDefault();
                BrowserOpenURL(href);
              }}
            >
              {children}
            </a>
          ) : (
            <>{children}</>
          ),
      }}
    >
      {notes}
    </Markdown>
  );
}
