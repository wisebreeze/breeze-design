import { useState } from "react";
import { Input } from "@breeze-design/react";

export default function InputAIDemo() {
  const [value, setValue] = useState("");
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>InputAI</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>AI chat input with auto-resize and submit.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <Input.AI
          value={value}
          onChange={setValue}
          onSubmit={(v: string) => alert(`Submitted: ${v}`)}
          placeholder="Ask anything..."
          style={{ width: "100%" }}
        />
      </section>
    </div>
  );
}
