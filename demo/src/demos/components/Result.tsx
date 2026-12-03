import { Result, Card, type ResultStatus } from "@breeze-design/react";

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

const statuses: ResultStatus[] = ["success", "error", "info", "warning", "404", "403", "500"];

const titleMap: Record<ResultStatus, string> = {
  success: "Payment successful",
  error: "Submission failed",
  info: "Operation notice",
  warning: "Heads up",
  "404": "Page not found",
  "403": "Access denied",
  "500": "Server error",
};

const subMap: Record<ResultStatus, string> = {
  success: "Your order #20241103 has been confirmed and is being processed.",
  error: "Please check the form fields marked in red and try again.",
  info: "The system will undergo maintenance tonight from 02:00 to 04:00.",
  warning: "Your storage is 92% full. Consider cleaning up old files.",
  "404": "Sorry, the page you visited does not exist or has been moved.",
  "403": "You don't have permission to access this resource. Contact your admin.",
  "500": "Something went wrong on our side. We're already looking into it.",
};

export default function ResultDemo() {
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
        Result
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Feedback outcome blocks for post-operation states and error pages.
        Each preset pairs a status icon with a matching colour.
      </p>

      <Section title="Presets" hint="Seven built-in statuses, each with its own icon and accent colour.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          {statuses.map((s) => (
            <Card key={s} bordered style={{ padding: "8px 0" }}>
              <Result
                status={s}
                title={titleMap[s]}
                subTitle={subMap[s]}
              />
            </Card>
          ))}
        </div>
      </Section>

      <Section title="With actions" hint="A primary + default button row is the most common footer.">
        <Card bordered style={{ padding: "40px 0" }}>
          <Result
            status="success"
            title="Import complete"
            subTitle="1,284 records were imported. 3 rows were skipped due to format errors."
            actions={[
              { label: "View report", type: "primary", onClick: () => {} },
              { label: "Import more", onClick: () => {} },
            ]}
          />
        </Card>
      </Section>

      <Section title="With extra content" hint="Drop any node below the actions — a detail list, steps, a log, etc.">
        <Card bordered style={{ padding: "40px 0" }}>
          <Result
            status="error"
            title="Build failed"
            subTitle="The release build could not be published. See the error log below."
            actions={[
              { label: "Retry", type: "primary", onClick: () => {} },
              { label: "Copy log", onClick: () => {} },
            ]}
            extra={
              <pre
                style={{
                  margin: "0 auto",
                  maxWidth: "520px",
                  padding: "16px",
                  background: "var(--breeze-surface-2)",
                  border: "1px solid var(--breeze-stroke)",
                  borderRadius: "8px",
                  fontFamily: "var(--breeze-font-mono, monospace)",
                  fontSize: "13px",
                  color: "var(--breeze-danger)",
                  textAlign: "left",
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                }}
              >
{`> breeze build --release
  ✓ compiling frontend
  ✓ bundling assets
  ✗ linking binary
    error: undefined symbol 'BreezeGetVersion'
    --> internal/version/version.go:42
build failed (exit code 1)`}
              </pre>
            }
          />
        </Card>
      </Section>

      <Section title="Custom icon" hint="Pass your own icon to override the preset glyph entirely.">
        <Card bordered style={{ padding: "40px 0" }}>
          <Result
            icon={<span style={{ fontSize: "64px", lineHeight: 1 }}>🎉</span>}
            title="You're all set!"
            subTitle="Your account is fully configured. Enjoy the launch."
            actions={[{ label: "Get started", type: "primary", onClick: () => {} }]}
          />
        </Card>
      </Section>
    </div>
  );
}
