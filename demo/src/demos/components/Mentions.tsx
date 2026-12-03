import { useState } from "react";
import { Mentions } from "@breeze-design/react";
import type { MentionsOption, MentionsProps } from "@breeze-design/react";
import { PersonRegular, TagRegular } from "@fluentui/react-icons";

const PEOPLE: MentionsOption[] = [
  { key: "alice", value: "alice", label: "Alice", icon: <PersonRegular /> },
  { key: "bob", value: "bob", label: "Bob", icon: <PersonRegular /> },
  { key: "charlie", value: "charlie", label: "Charlie", icon: <PersonRegular /> },
  { key: "diana", value: "diana", label: "Diana", icon: <PersonRegular /> },
  { key: "edward", value: "edward", label: "Edward", icon: <PersonRegular /> },
  { key: "fiona", value: "fiona", label: "Fiona", icon: <PersonRegular /> },
  { key: "george", value: "george", label: "George", icon: <PersonRegular /> },
  { key: "hannah", value: "hannah", label: "Hannah", icon: <PersonRegular /> },
];

const TAGS: MentionsOption[] = [
  { key: "bug", value: "bug", label: "bug", icon: <TagRegular /> },
  { key: "feature", value: "feature", label: "feature", icon: <TagRegular /> },
  { key: "urgent", value: "urgent", label: "urgent", icon: <TagRegular /> },
  { key: "wontfix", value: "wontfix", label: "wontfix", icon: <TagRegular /> },
];

export default function MentionsDemo() {
  const [value1, setValue1] = useState("");
  const [value2, setValue2] = useState("");
  const [value3, setValue3] = useState("");
  const [prefix, setPrefix] = useState<"@">("@");

  const onSearchMulti: MentionsProps["onSearch"] = (_, newPrefix) => {
    setPrefix(newPrefix as "@");
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Mentions</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Type @ to mention people. Built on Input + Menu.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic (multi-line)</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Default is a textarea. Type @ followed by a name to filter the list. Arrow keys to navigate, Enter to pick, Esc to close.
          </p>
          <Mentions
            options={PEOPLE}
            value={value1}
            onChange={setValue1}
            placeholder="Write a comment… use @ to mention someone"
            autoSize
            minRows={3}
            maxRows={6}
            style={{ width: "100%" }}
          />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {value1 || "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Multiple prefixes (@ and #)</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Use @ for people and # for tags. The option set switches based on the active prefix.
          </p>
          <Mentions
            options={prefix === "@" ? PEOPLE : TAGS}
            prefix={["@", "#"]}
            onSearch={onSearchMulti}
            value={value2}
            onChange={setValue2}
            placeholder="@ for people, # for tags"
            autoSize
            minRows={3}
            maxRows={6}
            style={{ width: "100%" }}
          />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {value2 || "(empty)"}</div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 8px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Single-line</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
            Set multiline=&#123;false&#125; to render an input instead of a textarea.
          </p>
          <Mentions
            options={PEOPLE}
            value={value3}
            onChange={setValue3}
            multiline={false}
            placeholder="Single-line mention…"
            style={{ width: "100%" }}
          />
          <div style={{ marginTop: "8px", fontSize: "12px", color: "var(--breeze-text-3)" }}>Value: {value3 || "(empty)"}</div>
        </div>
      </section>
    </div>
  );
}
