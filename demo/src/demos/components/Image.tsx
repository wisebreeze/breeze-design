import { useState } from "react";
import { Image, PreviewOverlay, Card, Button } from "@breeze-design/react";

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

// Sample images from Lorem Picsum (https://picsum.photos).
// Source: Unsplash photos served via Lorem Picsum.
// License: Unsplash License — free for commercial and non-commercial use,
// no attribution required (https://unsplash.com/license).
const SAMPLE = [
  "https://picsum.photos/seed/breeze1/800/600",
  "https://picsum.photos/seed/breeze2/800/600",
  "https://picsum.photos/seed/breeze3/800/600",
  "https://picsum.photos/seed/breeze4/800/600",
];

export default function ImageDemo() {
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [aiProgress, setAiProgress] = useState(35);
  const [indeterminateReady, setIndeterminateReady] = useState(false);

  const simulateProgress = () => {
    setLoading(true);
    setProgress(0);
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(id);
          setLoading(false);
          return 100;
        }
        return p + 10;
      });
    }, 200);
  };

  const simulateAI = () => {
    setAiProgress(0);
    const id = setInterval(() => {
      setAiProgress((p) => {
        if (p >= 100) { clearInterval(id); return 100; }
        return p + 5;
      });
    }, 150);
  };

  const simulateIndeterminate = () => {
    setIndeterminateReady(false);
    // Simulate an unknown-duration task: after 3s the src arrives.
    window.setTimeout(() => setIndeterminateReady(true), 3000);
  };

  return (
    <div style={{ padding: "32px 24px", maxWidth: "900px", margin: "0 auto" }}>
      <PreviewOverlay />
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--breeze-text)",
        }}
      >
        Image
      </h1>
      <p
        style={{
          margin: "0 0 32px",
          fontSize: "15px",
          color: "var(--breeze-text-2)",
        }}
      >
        Click-to-zoom image preview with group navigation, drag / wheel zoom,
        rotate / flip toolbar, download, and loading progress.
      </p>

      <Section title="Single image" hint="Click the thumbnail to open the full-screen preview.">
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <Image
            src={SAMPLE[0]}
            alt="Sample 1"
            width={200}
            height={150}
            style={{ borderRadius: "8px" }}
          />
        </div>
      </Section>

      <Section title="Image group" hint="Images sharing the same group can be navigated with arrows in the preview.">
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {SAMPLE.map((src, i) => (
            <Image
              key={i}
              src={src}
              alt={`Sample ${i + 1}`}
              group="gallery"
              width={160}
              height={120}
              style={{ borderRadius: "8px" }}
            />
          ))}
        </div>
      </Section>

      <Section title="No download" hint="Set downloadable={false} to hide the download button in the toolbar.">
        <Image
          src={SAMPLE[1]}
          alt="No download"
          downloadable={false}
          width={200}
          height={150}
          style={{ borderRadius: "8px" }}
        />
      </Section>

      <Section title="Loading with progress" hint="Pass loading and progress to show a progress bar overlay.">
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <Image
            src={SAMPLE[2]}
            alt="Loading"
            progress={progress}
            width={200}
            height={150}
            style={{ borderRadius: "8px" }}
          />
          <Button size="sm" onClick={simulateProgress}>
            Simulate load
          </Button>
        </div>
      </Section>

      <Section title="AI generation placeholder" hint="The image URL isn't available until generation completes. With progress: determinate ring/bar/text. Without progress: indeterminate spinner.">
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <Image src={aiProgress >= 100 ? SAMPLE[0] : ""} alt="Circular" loading="circular" progress={aiProgress} width={200} height={200} style={{ borderRadius: "8px" }} />
          <Image src={aiProgress >= 100 ? SAMPLE[1] : ""} alt="Text" loading="text" progress={aiProgress} width={200} height={200} style={{ borderRadius: "8px" }} />
          <Image src={aiProgress >= 100 ? SAMPLE[2] : ""} alt="Skeleton" loading="skeleton" progress={aiProgress} width={200} height={200} style={{ borderRadius: "8px" }} />
          <Image src={aiProgress >= 100 ? SAMPLE[3] : ""} alt="Progress bar" loading="progress" progress={aiProgress} width={200} height={200} style={{ borderRadius: "8px" }} />
          <Image
            src={aiProgress >= 100 ? SAMPLE[0] : ""}
            alt="Custom placeholder"
            loading="circular"
            progress={aiProgress}
            placeholder={<span style={{ fontSize: "14px" }}>✨ Generating...</span>}
            width={200}
            height={200}
            style={{ borderRadius: "8px" }}
          />
          {/* Indeterminate: no progress, just spins until src arrives */}
          <Image src={indeterminateReady ? SAMPLE[1] : ""} alt="Indeterminate" loading="spinner" width={200} height={200} style={{ borderRadius: "8px" }} />
        </div>
        <div style={{ marginTop: "16px", display: "flex", gap: "12px" }}>
          <Button size="sm" onClick={simulateAI}>Simulate AI generation</Button>
          <Button size="sm" onClick={simulateIndeterminate}>Simulate indeterminate</Button>
        </div>
      </Section>

      <Section title="Error state" hint="A broken src shows a fallback icon.">
        <Image
          src="https://example.com/broken.jpg"
          alt="Broken"
          width={200}
          height={150}
          style={{ borderRadius: "8px" }}
        />
      </Section>
    </div>
  );
}
