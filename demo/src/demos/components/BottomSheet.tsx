import { useState } from "react";
import {
  BottomSheet,
  Button,
  Text,
  Segmented,
  Radio,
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

export default function BottomSheetDemo() {
  const [basicOpen, setBasicOpen] = useState(false);
  const [footerOpen, setFooterOpen] = useState(false);
  const [noCloseOpen, setNoCloseOpen] = useState(false);
  const [sort, setSort] = useState("recent");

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
        BottomSheet
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Bottom-anchored sheet with a drag handle for swipe-to-dismiss,
        optional close button, and an optional footer action bar.
      </p>

      <Section
        title="Basic"
        hint="Drag the handle down to dismiss (past 120px threshold), or use the × button."
      >
        <Button onClick={() => setBasicOpen(true)}>Open basic sheet</Button>
        <BottomSheet
          open={basicOpen}
          onOpenChange={setBasicOpen}
          title="Information"
        >
          <Text>
            Pull the grab bar at the top downward to dismiss this sheet.
            Release before the threshold to snap back open. The × button
            in the top-right also closes it.
          </Text>
        </BottomSheet>
      </Section>

      <Section
        title="With footer"
        hint="A footer action bar pins to the bottom of the sheet."
      >
        <Button onClick={() => setFooterOpen(true)}>Open sheet with footer</Button>
        <BottomSheet
          open={footerOpen}
          onOpenChange={setFooterOpen}
          title="Sort by"
          footer={
            <>
              <Button variant="text" onClick={() => setFooterOpen(false)} style={{ flex: 1 }}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => setFooterOpen(false)}
                style={{ flex: 1 }}
              >
                Apply
              </Button>
            </>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {[
              { value: "recent", label: "Most recent" },
              { value: "oldest", label: "Oldest first" },
              { value: "az", label: "A → Z" },
              { value: "za", label: "Z → A" },
            ].map((opt) => (
              <label
                key={opt.value}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                <Radio
                  name="sort"
                  value={opt.value}
                  checked={sort === opt.value}
                  onChange={() => setSort(opt.value)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </BottomSheet>
      </Section>

      <Section
        title="No close button"
        hint="closable={false} hides the × — dismiss via drag or backdrop click only."
      >
        <Button onClick={() => setNoCloseOpen(true)}>Open without close button</Button>
        <BottomSheet
          open={noCloseOpen}
          onOpenChange={setNoCloseOpen}
          title="No close button"
          closable={false}
        >
          <Text>
            This sheet has no × button. Drag the handle down or click the
            backdrop to dismiss.
          </Text>
        </BottomSheet>
      </Section>
    </div>
  );
}
