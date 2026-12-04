import { useState } from "react";
import { Popconfirm, Button, Toast } from "@breeze-design/react";

export default function PopconfirmDemo() {
  const [msg, setMsg] = useState("");

  const fire = (text: string) => {
    setMsg(text);
    Toast.show({ content: text, duration: 2000 });
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Popconfirm</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Popover-style confirmation with title, description, icon, and action buttons.
        </p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Basic</h2>
        <Popconfirm title="Are you sure?" onConfirm={() => fire("Confirmed")} onCancel={() => fire("Cancelled")}>
          <Button>Open</Button>
        </Popconfirm>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>With description</h2>
        <Popconfirm
          title="Delete this file?"
          description="This action cannot be undone."
          okText="Delete"
          cancelText="No"
          okType="danger"
          onConfirm={() => fire("File deleted")}
          onCancel={() => fire("Delete cancelled")}
        >
          <Button variant="default" danger>Delete</Button>
        </Popconfirm>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Placements</h2>
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {(["top", "bottom", "left", "right"] as const).map((p) => (
            <Popconfirm key={p} title={`Placement: ${p}`} placement={p} onConfirm={() => fire(`${p} confirmed`)}>
              <Button variant="default">{p}</Button>
            </Popconfirm>
          ))}
        </div>
      </section>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <h2 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: 600 }}>Custom icon</h2>
        <Popconfirm
          title="Submit the form?"
          icon="✅"
          okText="Submit"
          okType="primary"
          onConfirm={() => fire("Form submitted")}
        >
          <Button variant="primary">Submit</Button>
        </Popconfirm>
      </section>

      {msg && (
        <div style={{ marginTop: "24px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
          Last action: <code>{msg}</code>
        </div>
      )}
    </div>
  );
}
