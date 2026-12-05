import { useState } from "react";
import { Switch } from "@breeze-design/react";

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
const hint: React.CSSProperties = {
  marginTop: "8px",
  fontSize: "12px",
  color: "var(--breeze-text-3)",
};

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        padding: "12px 0",
        borderBottom: "1px solid var(--breeze-stroke)",
      }}
    >
      <div>
        <div style={{ fontSize: "14px", color: "var(--breeze-text)" }}>{title}</div>
        <div style={{ marginTop: "2px", fontSize: "12px", color: "var(--breeze-text-3)" }}>{description}</div>
      </div>
      {control}
    </div>
  );
}

export default function SwitchDemo() {
  const [on, setOn] = useState(false);
  const [notify, setNotify] = useState(true);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [powerSave, setPowerSave] = useState(true);
  const [sm, setSm] = useState(true);
  const [md, setMd] = useState(true);
  const [lg, setLg] = useState(true);
  const [start, setStart] = useState(true);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Switch</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>
          Toggle for a single on/off setting. Click the track or the label, or press Space.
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
            Controlled via `checked` + `onChange`. The callback receives the next boolean, not an event.
          </p>
          <Switch checked={on} onChange={setOn} aria-label="Wi-Fi" />
          <div style={hint}>State: {on ? "on" : "off"}</div>
        </div>

        <div>
          <h3 style={sectionTitle}>With label</h3>
          <p style={sectionDesc}>
            Children render as the label and click through to the switch. Use `labelPlacement="start"` to put the
            text first.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
            <Switch checked={notify} onChange={setNotify}>
              Notifications
            </Switch>
            <Switch checked={start} onChange={setStart} labelPlacement="start">
              Beta channel
            </Switch>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Sizes</h3>
          <p style={sectionDesc}>`size` scales the track and thumb together.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
            <Switch checked={sm} onChange={setSm} size="sm">
              Small
            </Switch>
            <Switch checked={md} onChange={setMd} size="md">
              Medium
            </Switch>
            <Switch checked={lg} onChange={setLg} size="lg">
              Large
            </Switch>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Uncontrolled</h3>
          <p style={sectionDesc}>
            Pass `defaultChecked` and skip state entirely — useful for form fields that are read on submit.
          </p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <Switch defaultChecked>Remember me</Switch>
            <Switch>Subscribe</Switch>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Loading</h3>
          <p style={sectionDesc}>
            `loading` swaps the thumb for a spinner and pulses the outline. The switch keeps its current state and
            ignores clicks until the change settles.
          </p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <Switch checked loading onChange={() => {}} aria-label="Loading on" />
            <Switch checked={false} loading onChange={() => {}} aria-label="Loading off" />
            <Switch checked size="lg" loading onChange={() => {}} aria-label="Loading large" />
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Disabled</h3>
          <p style={sectionDesc}>
            Disabled switches dim out and ignore pointer and keyboard input, in both states.
          </p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <Switch checked disabled>
              Locked on
            </Switch>
            <Switch checked={false} disabled>
              Locked off
            </Switch>
          </div>
        </div>

        <div>
          <h3 style={sectionTitle}>Settings list</h3>
          <p style={sectionDesc}>The usual settings-row layout: title and description on the left, switch on the right.</p>
          <div style={{ maxWidth: "480px" }}>
            <SettingRow
              title="Notifications"
              description="Send a push when someone replies."
              control={<Switch checked={notify} onChange={setNotify} aria-label="Notifications" />}
            />
            <SettingRow
              title="Auto update"
              description="Install new versions in the background."
              control={<Switch checked={autoUpdate} onChange={setAutoUpdate} aria-label="Auto update" />}
            />
            <SettingRow
              title="Power saving"
              description="Limit background refresh to once an hour."
              control={<Switch checked={powerSave} onChange={setPowerSave} aria-label="Power saving" />}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
