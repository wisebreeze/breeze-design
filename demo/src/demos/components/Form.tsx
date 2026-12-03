import { useState } from "react";
import {
  Form,
  FormItem,
  Input,
  Select,
  Checkbox,
  Radio,
  Button,
  Tag,
  useFormContext,
  type FormLayout,
  type FormVariant,
} from "@breeze-design/react";

function Section({ title, hint, children }: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--breeze-surface)",
        border: "1px solid var(--breeze-stroke)",
        borderRadius: "12px",
        padding: "24px",
        marginBottom: "24px",
      }}
    >
      <h2
        style={{
          margin: "0 0 4px",
          fontSize: "18px",
          fontWeight: 600,
          color: "var(--breeze-text)",
        }}
      >
        {title}
      </h2>
      {hint && (
        <p
          style={{
            margin: "0 0 20px",
            fontSize: "13px",
            color: "var(--breeze-text-2)",
          }}
        >
          {hint}
        </p>
      )}
      {children}
    </section>
  );
}

export default function FormDemo() {
  const [layout, setLayout] = useState<FormLayout>("horizontal");
  const [variant, setVariant] = useState<FormVariant>("filled");
  const [disabled, setDisabled] = useState(false);

  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        Form
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Data-entry form with validation, layout control, variant propagation,
        and built-in submit / reset.
      </p>

      <Section title="Controls" hint="Switch the layout, variant, and disabled state for the form below.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--breeze-text)" }}>
            Layout:
            <Select
              size="small"
              style={{ width: "140px" }}
              value={layout}
              onChange={(v) => setLayout(v as FormLayout)}
              options={[
                { value: "horizontal", label: "horizontal" },
                { value: "vertical", label: "vertical" },
                { value: "inline", label: "inline" },
              ]}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--breeze-text)" }}>
            Variant:
            <Select
              size="small"
              style={{ width: "140px" }}
              value={variant}
              onChange={(v) => setVariant(v as FormVariant)}
              options={[
                { value: "filled", label: "filled" },
                { value: "outline", label: "outline" },
                { value: "underline", label: "underline" },
              ]}
            />
          </div>
          <Checkbox checked={disabled} onChange={(e) => setDisabled(e.target.checked)}>
            Disabled
          </Checkbox>
        </div>
      </Section>

      <Section title="Registration form" hint="Required fields show a red asterisk. Submit triggers full validation; blur validates that field.">
        <Form
          layout={layout}
          variant={variant}
          disabled={disabled}
          labelWidth={100}
          initialValues={{ name: "", email: "", role: "dev", bio: "", agree: false }}
          onFinish={(v) => alert("Submitted:\n" + JSON.stringify(v, null, 2))}
          onFinishFailed={(errs) => console.log("failed", errs)}
        >
          <FormItem
            name="name"
            label="Name"
            rules={[{ required: true, message: "Please enter your name" }]}
          >
            <Input placeholder="Your full name" />
          </FormItem>

          <FormItem
            name="email"
            label="Email"
            rules={[
              { required: true, message: "Email is required" },
              { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Invalid email format", trigger: "blur" },
            ]}
          >
            <Input placeholder="you@example.com" />
          </FormItem>

          <FormItem
            name="role"
            label="Role"
            rules={[{ required: true, message: "Pick a role" }]}
          >
            <Select
              options={[
                { value: "dev", label: "Developer" },
                { value: "design", label: "Designer" },
                { value: "pm", label: "Product Manager" },
              ]}
            />
          </FormItem>

          <FormItem
            name="bio"
            label="Bio"
            rules={[{ max: 200, message: "Keep it under 200 characters", trigger: "blur" }]}
          >
            <Input multiline placeholder="Tell us about yourself" />
          </FormItem>

          <FormItem
            name="agree"
            label=" "
            noLabel
            rules={[
              {
                validator: (_v, all) => (all.agree ? undefined : "You must agree to continue"),
                trigger: "submit",
              },
            ]}
          >
            <Checkbox>I agree to the terms and privacy policy</Checkbox>
          </FormItem>

          <FormItem name="actions" label=" " noLabel>
            <div style={{ display: "flex", gap: "8px" }}>
              <Button type="submit" variant="primary">Register</Button>
              <Button type="reset" variant="default">Reset</Button>
            </div>
          </FormItem>
        </Form>
      </Section>

      <Section title="Inline login" hint="A compact inline form — label, control, and error on one row.">
        <Form
          layout="inline"
          variant="outline"
          initialValues={{ user: "", pass: "" }}
          onFinish={(v) => alert("Login:\n" + JSON.stringify(v, null, 2))}
        >
          <FormItem
            name="user"
            label="User"
            rules={[{ required: true, message: "Required" }]}
          >
            <Input placeholder="username" />
          </FormItem>
          <FormItem
            name="pass"
            label="Pass"
            rules={[{ required: true, message: "Required" }]}
          >
            <Input type="password" placeholder="password" />
          </FormItem>
          <FormItem name="login" label=" " noLabel>
            <Button type="submit" variant="primary">Log in</Button>
          </FormItem>
        </Form>
      </Section>

      <Section title="Grid layout" hint="Use the columns prop to arrange fields in a grid; fullSpan stretches a field across all columns.">
        <Form
          layout="vertical"
          variant="filled"
          columns={2}
          initialValues={{ first: "", last: "", city: "", zip: "", note: "" }}
          onFinish={(v) => alert("Saved:\n" + JSON.stringify(v, null, 2))}
        >
          <FormItem name="first" label="First name" rules={[{ required: true }]}>
            <Input />
          </FormItem>
          <FormItem name="last" label="Last name" rules={[{ required: true }]}>
            <Input />
          </FormItem>
          <FormItem name="city" label="City">
            <Input />
          </FormItem>
          <FormItem name="zip" label="ZIP" rules={[{ pattern: /^\d{5,6}$/, message: "Invalid ZIP", trigger: "blur" }]}>
            <Input />
          </FormItem>
          <FormItem name="note" label="Note" fullSpan>
            <Input multiline placeholder="Optional note spanning the full width" />
          </FormItem>
          <FormItem name="save" label=" " noLabel fullSpan>
            <div style={{ display: "flex", gap: "8px" }}>
              <Button type="submit" variant="primary">Save</Button>
              <Button type="reset" variant="default">Reset</Button>
            </div>
          </FormItem>
        </Form>
      </Section>

      <Section title="Label tooltip" hint="The tooltip prop adds a question-mark icon next to the label. Hover for a tooltip, click for a custom event.">
        <Form
          layout="horizontal"
          variant="filled"
          initialValues={{ username: "", port: 25565 }}
          onFinish={(v) => alert("Saved:\n" + JSON.stringify(v, null, 2))}
        >
          <FormItem
            name="username"
            label="Username"
            tooltip="3–16 characters, letters and numbers only."
            onTooltipClick={() => alert("Opening username help docs…")}
          >
            <Input placeholder="Player name" />
          </FormItem>
          <FormItem
            name="port"
            label="Port"
            tooltip="The port your server listens on. Default 25565."
          >
            <Input type="number" />
          </FormItem>
          <FormItem name="save" label=" " noLabel>
            <Button type="submit" variant="primary">Save</Button>
          </FormItem>
        </Form>
      </Section>

      <Section title="Dynamic fields" hint="Add and remove fields at runtime via useFormContext(). Each field is tracked by name.">
        <DynamicFieldsDemo />
      </Section>

      <Section title="Drag-and-drop reorder" hint="Each field is draggable (pointer-based: works with mouse, touch, and pen). Drag to reorder; the new order is reported via onReorder.">
        <DragReorderDemo />
      </Section>

      <Section title="Auto-scroll to error" hint="Set scrollToError so that after a failed submit the form scrolls the first invalid field into view.">
        <Form
          layout="vertical"
          variant="filled"
          scrollToError
          initialValues={{ f1: "", f2: "", f3: "", f4: "", f5: "" }}
          onFinish={(v) => alert("All valid:\n" + JSON.stringify(v, null, 2))}
        >
          <FormItem name="f1" label="Field 1" rules={[{ required: true }]}>
            <Input placeholder="Leave empty to trigger an error" />
          </FormItem>
          <FormItem name="f2" label="Field 2" rules={[{ required: true }]}>
            <Input placeholder="Leave empty to trigger an error" />
          </FormItem>
          <FormItem name="f3" label="Field 3" rules={[{ required: true }]}>
            <Input placeholder="Leave empty to trigger an error" />
          </FormItem>
          <FormItem name="f4" label="Field 4" rules={[{ required: true }]}>
            <Input placeholder="Leave empty to trigger an error" />
          </FormItem>
          <FormItem name="f5" label="Field 5" rules={[{ required: true }]}>
            <Input placeholder="Leave empty to trigger an error" />
          </FormItem>
          <FormItem name="submit" label=" " noLabel>
            <Button type="submit" variant="primary">Submit</Button>
          </FormItem>
        </Form>
      </Section>
    </div>
  );
}

// ── Dynamic fields demo ───────────────────────────────────────────────

function DynamicFieldsDemo() {
  const [fields, setFields] = useState<string[]>(["alias_1", "alias_2"]);
  const [counter, setCounter] = useState(3);

  const add = () => {
    const name = `alias_${counter}`;
    setFields((f) => [...f, name]);
    setCounter((c) => c + 1);
  };

  const remove = (name: string) => {
    setFields((f) => f.filter((n) => n !== name));
  };

  return (
    <Form
      layout="horizontal"
      variant="filled"
      initialValues={{ alias_1: "", alias_2: "" }}
      onFinish={(v) => alert("Aliases:\n" + JSON.stringify(v, null, 2))}
    >
      {fields.map((name) => (
        <FormItem
          key={name}
          name={name}
          label={`Alias ${name.split("_")[1]}`}
          rules={[{ required: true, message: "Required" }]}
          extra={
            <Button
              size="small"
              variant="default"
              onClick={() => remove(name)}
              style={{ marginLeft: "8px" }}
            >
              Remove
            </Button>
          }
        >
          <Input placeholder={`Value for ${name}`} />
        </FormItem>
      ))}
      <FormItem name="addBtn" label=" " noLabel>
        <div style={{ display: "flex", gap: "8px" }}>
          <Button type="button" variant="default" onClick={add}>+ Add alias</Button>
          <Button type="submit" variant="primary">Save</Button>
        </div>
      </FormItem>
    </Form>
  );
}

// ── Drag-and-drop reorder demo ────────────────────────────────────────

function DragReorderDemo() {
  const [order, setOrder] = useState<string[]>(["field_a", "field_b", "field_c", "field_d"]);

  return (
    <>
      <div style={{ marginBottom: "16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>
        Current order: <Tag>{order.join(" → ")}</Tag>
      </div>
      <Form
        layout="horizontal"
        variant="filled"
        initialValues={{
          field_a: "Alpha",
          field_b: "Beta",
          field_c: "Gamma",
          field_d: "Delta",
        }}
        onReorder={(newOrder) => {
          // Only keep the draggable field names; the static submit row
          // also carries data-form-field and must be excluded.
          const draggable = ["field_a", "field_b", "field_c", "field_d"];
          setOrder(newOrder.filter((n) => draggable.includes(n)));
        }}
        onFinish={(v) => alert("Values:\n" + JSON.stringify(v, null, 2))}
      >
        {order.map((name) => (
          <FormItem
            key={name}
            name={name}
            label={name.replace("field_", "Field ")}
            draggable
          >
            <Input />
          </FormItem>
        ))}
        <FormItem name="save" label=" " noLabel>
          <Button type="submit" variant="primary">Submit</Button>
        </FormItem>
      </Form>
    </>
  );
}
