import { Avatar } from "@breeze-design/react";
import { PersonRegular } from "@breeze-design/react";

const { Group } = Avatar;

// Inline SVG data-URI avatars — no external image dependency.
// Each is a simple colored circle with a letter, generated at build time.
function svgAvatar(color: string, letter: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="${color}"/><text x="32" y="42" font-size="28" font-family="sans-serif" font-weight="bold" fill="white" text-anchor="middle">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const avatars = [
  svgAvatar("#f56a00", "A"),
  svgAvatar("#87d068", "B"),
  svgAvatar("#1677ff", "C"),
  svgAvatar("#722ed1", "D"),
  svgAvatar("#13c2c2", "E"),
  svgAvatar("#eb2f96", "F"),
];

export default function AvatarDemo() {
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Avatar</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>User avatars with image, icon, text, sizes, shapes, fallback, and groups with overflow.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Sizes &amp; shapes</h3>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <Avatar size={64} icon={<PersonRegular />} />
            <Avatar size="large" icon={<PersonRegular />} />
            <Avatar icon={<PersonRegular />} />
            <Avatar size="small" icon={<PersonRegular />} />
            <Avatar size={14} icon={<PersonRegular />} />
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", marginTop: "12px" }}>
            <Avatar shape="square" size={64} icon={<PersonRegular />} />
            <Avatar shape="square" size="large" icon={<PersonRegular />} />
            <Avatar shape="square" icon={<PersonRegular />} />
            <Avatar shape="square" size="small" icon={<PersonRegular />} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Content types</h3>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <Avatar icon={<PersonRegular />} />
            <Avatar>U</Avatar>
            <Avatar size={40}>USER</Avatar>
            <Avatar src={avatars[0]} />
            <Avatar style={{ backgroundColor: "#fde3cf", color: "#f56a00" }}>U</Avatar>
            <Avatar style={{ backgroundColor: "#87d068" }} icon={<PersonRegular />} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Fallback</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>When the image fails to load, falls back to children or default icon.</p>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
            <Avatar src="data:image/svg+xml,%3Csvg/%3E">A</Avatar>
            <Avatar src="data:image/svg+xml,%3Csvg/%3E">ABC</Avatar>
            <Avatar src="data:image/svg+xml,%3Csvg/%3E" icon={<PersonRegular />} />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Group — basic</h3>
          <Group>
            <Avatar src={avatars[0]} />
            <Avatar style={{ backgroundColor: "#f56a00" }}>K</Avatar>
            <Avatar style={{ backgroundColor: "#87d068" }} icon={<PersonRegular />} />
            <Avatar style={{ backgroundColor: "#1677ff" }}>A</Avatar>
          </Group>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Group — max count with overflow</h3>
          <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Hover the "+N" avatar to see hidden avatars in a popover.</p>
          <Group
            max={{
              count: 2,
              style: { color: "#f56a00", backgroundColor: "#fde3cf" },
            }}
          >
            <Avatar src={avatars[1]} />
            <Avatar style={{ backgroundColor: "#f56a00" }}>K</Avatar>
            <Avatar style={{ backgroundColor: "#87d068" }} icon={<PersonRegular />} />
            <Avatar style={{ backgroundColor: "#1677ff" }}>A</Avatar>
            <Avatar style={{ backgroundColor: "#722ed1" }}>J</Avatar>
          </Group>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Group — click popover</h3>
          <Group
            max={{
              count: 3,
              popover: { trigger: "click", placement: "bottom" },
            }}
          >
            <Avatar src={avatars[2]} />
            <Avatar style={{ backgroundColor: "#f56a00" }}>K</Avatar>
            <Avatar style={{ backgroundColor: "#87d068" }} icon={<PersonRegular />} />
            <Avatar style={{ backgroundColor: "#1677ff" }}>A</Avatar>
            <Avatar style={{ backgroundColor: "#722ed1" }}>J</Avatar>
            <Avatar style={{ backgroundColor: "#13c2c2" }}>L</Avatar>
          </Group>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Group — square shape &amp; large size</h3>
          <Group shape="square" size="large">
            <Avatar style={{ backgroundColor: "#fde3cf" }}>A</Avatar>
            <Avatar style={{ backgroundColor: "#f56a00" }}>K</Avatar>
            <Avatar style={{ backgroundColor: "#87d068" }} icon={<PersonRegular />} />
            <Avatar style={{ backgroundColor: "#1677ff" }}>A</Avatar>
          </Group>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Group — no overflow (all visible)</h3>
          <Group size="small">
            <Avatar src={avatars[3]} />
            <Avatar src={avatars[4]} />
          </Group>
        </div>
      </section>
    </div>
  );
}
