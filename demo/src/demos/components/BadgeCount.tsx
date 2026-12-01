import { useState } from "react";
import { BadgeCount, Avatar, Button } from "@breeze-design/react";
import { PersonRegular } from "@breeze-design/react";

const { Ribbon } = BadgeCount;

export default function BadgeCountDemo() {
  const [count, setCount] = useState(5);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>BadgeCount</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Numeric badges, status dots, and ribbons.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic count</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <BadgeCount count={5}>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <BadgeCount count={0} showZero>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <BadgeCount count={100}>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <BadgeCount count={1000} overflowCount={999}>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Dot mode</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <BadgeCount dot>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <BadgeCount dot>
              <span style={{ fontSize: "20px" }}>🔔</span>
            </BadgeCount>
            <BadgeCount dot color="#52c41a">
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Status dots</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <BadgeCount status="success" />
            <BadgeCount status="error" />
            <BadgeCount status="default" />
            <BadgeCount status="processing" />
            <BadgeCount status="warning" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "16px" }}>
            <BadgeCount status="success" text="Success" />
            <BadgeCount status="error" text="Error" />
            <BadgeCount status="default" text="Default" />
            <BadgeCount status="processing" text="Processing" />
            <BadgeCount status="warning" text="Warning" />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Standalone (no wrapper)</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <BadgeCount count={25} />
            <BadgeCount count={109} style={{ backgroundColor: "#52c41a" }} />
            <BadgeCount count={5} size="small" />
            <BadgeCount dot color="#faad14" />
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Offset &amp; title</h3>
          <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
            <BadgeCount count={5} offset={[10, 10]} title="5 new notifications">
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <BadgeCount count={5} offset={[-10, -10]}>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Dynamic count</h3>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <BadgeCount count={count}>
              <Avatar shape="square" size="large" icon={<PersonRegular />} />
            </BadgeCount>
            <Button size="sm" onClick={() => setCount((c) => Math.max(0, c - 1))}>-1</Button>
            <Button size="sm" onClick={() => setCount((c) => c + 1)}>+1</Button>
            <span style={{ fontSize: "14px", color: "var(--breeze-text-2)" }}>count = {count}</span>
          </div>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Ribbon</h3>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <Ribbon text="New" color="red">
              <div style={{ width: "200px", padding: "16px", background: "var(--breeze-card)", border: "1px solid var(--breeze-stroke)", borderRadius: "8px" }}>
                <h4 style={{ margin: "0 0 8px", fontSize: "14px" }}>Card title</h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--breeze-text-2)" }}>Card content goes here.</p>
              </div>
            </Ribbon>
            <Ribbon text="Hot" color="volcano">
              <div style={{ width: "200px", padding: "16px", background: "var(--breeze-card)", border: "1px solid var(--breeze-stroke)", borderRadius: "8px" }}>
                <h4 style={{ margin: "0 0 8px", fontSize: "14px" }}>Card title</h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--breeze-text-2)" }}>Card content goes here.</p>
              </div>
            </Ribbon>
            <Ribbon text="Sale" color="green" placement="start">
              <div style={{ width: "200px", padding: "16px", background: "var(--breeze-card)", border: "1px solid var(--breeze-stroke)", borderRadius: "8px" }}>
                <h4 style={{ margin: "0 0 8px", fontSize: "14px" }}>Card title</h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--breeze-text-2)" }}>Card content goes here.</p>
              </div>
            </Ribbon>
            <Ribbon text="Custom" color="#722ed1">
              <div style={{ width: "200px", padding: "16px", background: "var(--breeze-card)", border: "1px solid var(--breeze-stroke)", borderRadius: "8px" }}>
                <h4 style={{ margin: "0 0 8px", fontSize: "14px" }}>Card title</h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--breeze-text-2)" }}>Card content goes here.</p>
              </div>
            </Ribbon>
          </div>
        </div>
      </section>
    </div>
  );
}
