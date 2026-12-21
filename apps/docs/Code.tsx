import { useState } from "react";

export function Code({
  content,
  label = "Code",
}: {
  content: string;
  label?: string;
}) {
  const [result, setResult] = useState<{ code: string; copied: boolean }>();
  const current = result?.code === content ? result : undefined;
  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setResult({ code: content, copied: true });
    } catch {
      setResult({ code: content, copied: false });
    }
  }
  return (
    <div className="code-block">
      <div className="code-bar">
        <span>{label}</span>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={"Copy " + label}
        >
          {current?.copied ? "Copied" : "Copy"}
        </button>
      </div>
      {current?.copied && (
        <span className="copy-status" role="status">
          Copied to clipboard
        </span>
      )}
      <pre>
        <code>{content}</code>
      </pre>
      {current?.copied === false && (
        <textarea
          readOnly
          aria-label={label + " to copy"}
          rows={5}
          value={content}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </div>
  );
}

export function Inline({ text }: { text: string }) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((token, index) => {
    if (token.startsWith("`") && token.endsWith("`"))
      return <code key={index}>{token.slice(1, -1)}</code>;
    if (token.startsWith("**") && token.endsWith("**"))
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)]+|#[^)]+)\)$/.exec(token);
    return link ? (
      <a key={index} href={link[2]}>
        {link[1]}
      </a>
    ) : (
      token
    );
  });
}

export function Notes({ text }: { text: string }) {
  return (
    <article className="notes">
      {text
        .trim()
        .split(/(```[^\n]*\n[\s\S]*?\n```)/g)
        .flatMap((part) =>
          part.startsWith("```")
            ? [part]
            : part.trim().split(/\n\n+/).filter(Boolean),
        )
        .map((part, i) => {
          if (part.startsWith("#")) {
            const content = part.replace(/^#+ /, "");
            return part.startsWith("### ") ? (
              <h3 key={i}>{content}</h3>
            ) : (
              <h2 key={i}>{content}</h2>
            );
          }
          if (part.startsWith("- "))
            return (
              <ul key={i}>
                {part
                  .split("\n")
                  .filter((line) => line.startsWith("- "))
                  .map((line, n) => (
                    <li key={n}>
                      <Inline text={line.slice(2)} />
                    </li>
                  ))}
              </ul>
            );
          if (part.startsWith("```"))
            return (
              <Code
                key={i}
                label="Example"
                content={part.replace(/^```[^\n]*\n|\n```$/g, "")}
              />
            );
          return (
            <p key={i}>
              <Inline text={part} />
            </p>
          );
        })}
    </article>
  );
}
