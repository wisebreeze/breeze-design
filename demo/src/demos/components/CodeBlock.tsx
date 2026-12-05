import { useState } from "react";
import { Button, CodeBlock, Switch } from "@breeze-design/react";

const sectionTitle: React.CSSProperties = {
  margin: "0 0 8px",
  fontSize: "15px",
  fontWeight: 600,
  color: "var(--breeze-text)",
};
const sectionDesc: React.CSSProperties = {
  margin: "0 0 12px",
  fontSize: "13px",
  color: "var(--breeze-text-2)",
};

const SAMPLE = `import { useCallback, useState } from "react";

export function useToggle(initial = false) {
  const [on, setOn] = useState(initial);

  const toggle = useCallback(() => setOn((value) => !value), []);

  return { on, toggle, setOn };
}
`;

const LONG_LINE = JSON.stringify(
  {
    id: "usr_8f3a2c",
    roles: ["owner", "billing", "support"],
    preferences: { theme: "dark", density: "compact", locale: "zh-CN" },
    lastSeenAt: "2026-12-05T23:24:44+08:00",
  },
  null,
  0,
);

export default function CodeBlockDemo() {
  const [source, setSource] = useState(SAMPLE);
  const [wrap, setWrap] = useState(false);
  const [lineNumbers, setLineNumbers] = useState(true);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>CodeBlock</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Source snippet frame with a file header, action slot, copy button, line numbers and an optional editor.
        </p>
      </header>

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "32px",
          background: "var(--breeze-surface)",
          border: "1px solid var(--breeze-stroke)",
          borderRadius: "12px",
          padding: "24px",
        }}
      >
        <div>
          <h3 style={sectionTitle}>Basic</h3>
          <p style={sectionDesc}>
            File name, language badge and the built-in copy button. Clicking the clipboard swaps it for a check mark
            for 1.5s.
          </p>
          <CodeBlock filename="useToggle.ts" language="tsx" code={SAMPLE} />
        </div>

        <div>
          <h3 style={sectionTitle}>Language only</h3>
          <p style={sectionDesc}>
            Omit `filename` to show the language on its own. Long lines scroll horizontally and the gutter stays
            pinned to the left edge.
          </p>
          <CodeBlock
            language="json"
            code={LONG_LINE}
            copyable={false}
            actions={
              <Button variant="text" size="sm" onClick={() => setSource(SAMPLE)}>
                Reset
              </Button>
            }
          />
        </div>

        <div>
          <h3 style={sectionTitle}>Editable</h3>
          <p style={sectionDesc}>
            `editable` swaps in a textarea with the same metrics as the static text. Tab inserts two spaces.
          </p>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", marginBottom: "12px", flexWrap: "wrap" }}>
            <Switch checked={lineNumbers} onChange={setLineNumbers} size="sm">
              Line numbers
            </Switch>
            <Switch checked={wrap} onChange={setWrap} size="sm">
              Soft wrap
            </Switch>
          </div>
          <CodeBlock
            filename="example.ts"
            language="ts"
            code={source}
            onChange={setSource}
            editable
            wrap={wrap}
            lineNumbers={lineNumbers}
            maxHeight={260}
          />
        </div>

        <div>
          <h3 style={sectionTitle}>Wrapped</h3>
          <p style={sectionDesc}>
            With `wrap` on, a logical line can span several visual rows — the line number stays on its first row and
            the height marker keeps the gutter in step.
          </p>
          <CodeBlock language="json" code={LONG_LINE} wrap maxHeight={220} />
        </div>

        <div>
          <h3 style={sectionTitle}>Bare</h3>
          <p style={sectionDesc}>
            No header, no gutter: `lineNumbers={false}` and `copyable={false}` leave just the framed source.
          </p>
          <CodeBlock code={'const answer = 42;\nconsole.log(answer);'} lineNumbers={false} copyable={false} />
        </div>
      </section>
    </div>
  );
}
