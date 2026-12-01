import { useState } from "react";
import { Upload } from "@breeze-design/react";
import type { UploadFile, UploadProps } from "@breeze-design/react";
import { Button } from "@breeze-design/react";

const { Dragger } = Upload;

export default function UploadDemo() {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [cardList, setCardList] = useState<UploadFile[]>([
    {
      uid: "-1",
      name: "demo1.png",
      status: "done",
      url: "https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png",
    },
  ]);
  const [circleList, setCircleList] = useState<UploadFile[]>([]);

  const handleChange: UploadProps["onChange"] = ({ fileList: newFileList }) => {
    setFileList(newFileList);
  };

  const handleCardChange: UploadProps["onChange"] = ({ fileList: newFileList }) => {
    setCardList(newFileList);
  };

  const handleCircleChange: UploadProps["onChange"] = ({ fileList: newFileList }) => {
    setCircleList(newFileList);
  };

  const beforeUploadPng: UploadProps["beforeUpload"] = (file) => {
    const isPng = file.type === "image/png";
    if (!isPng) {
      alert(`${file.name} is not a PNG file`);
    }
    return isPng || Upload.LIST_IGNORE;
  };

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Upload</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>File upload with list, picture wall, drag, paste, folder, and avatar modes.</p>
      </header>

      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "40px" }}>
        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Basic (text list)</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Click to select files. Shows a text list with name, size, and status.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            multiple
            fileList={fileList}
            onChange={handleChange}
          >
            <Button>Click to Upload</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Picture list</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>listType="picture" — small thumbnail next to each file name.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            listType="picture"
            multiple
          >
            <Button>Upload Pictures</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Picture wall (picture-card)</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Grid of square cards with thumbnail. Hover to preview / remove. maxCount=8.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            listType="picture-card"
            fileList={cardList}
            onChange={handleCardChange}
            maxCount={8}
            multiple
            accept="image/*"
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Avatar (picture-circle)</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Circular avatar upload. maxCount=1, no list shown.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            listType="picture-circle"
            fileList={circleList}
            onChange={handleCircleChange}
            maxCount={1}
            showUploadList={false}
            accept="image/*"
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Drag &amp; drop</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>Drag files into the zone or click to browse. Supports multiple files.</p>
          <Dragger
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            multiple
          />
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Paste to upload</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>pastable=true — paste files from clipboard with Ctrl+V.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            pastable
            multiple
          >
            <Button>Paste or click to upload</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Folder upload</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>directory=true — select an entire folder to upload.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            directory
            multiple
          >
            <Button>Upload Directory</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>PNG only (format limit)</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>beforeUpload rejects non-PNG files. accept="image/png" filters the file picker.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            accept="image/png"
            beforeUpload={beforeUploadPng}
            multiple
          >
            <Button>Upload PNG only</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Max count (3)</h3>
          <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--breeze-text-2)" }}>maxCount=3 — additional files are rejected after the limit is reached.</p>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            listType="picture"
            maxCount={3}
            multiple
          >
            <Button>Upload (Max: 3)</Button>
          </Upload>
        </div>

        <div>
          <h3 style={{ margin: "0 0 12px", fontSize: "15px", fontWeight: 600, color: "var(--breeze-text)" }}>Disabled</h3>
          <Upload
            action="https://660d2bd96ddfa2943b33731c.mockapi.io/api/upload"
            disabled
            defaultFileList={[
              { uid: "1", name: "disabled.png", status: "done", url: "https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png" },
            ]}
          >
            <Button disabled>Disabled</Button>
          </Upload>
        </div>
      </section>
    </div>
  );
}
