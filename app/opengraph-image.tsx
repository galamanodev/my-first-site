import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The picture shown when the site is shared (LinkedIn Featured, WhatsApp...).
// Built once at build time, in the site's dark look.
export const alt =
  "Gal Amano · Computer Science Student and Full-Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const photo = await readFile(join(process.cwd(), "public", "me.jpg"));
const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#0d1224",
        color: "#e2e8f0",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          padding: "0 80px",
          gap: 64,
        }}
      >
        <div
          style={{
            display: "flex",
            padding: 8,
            borderRadius: 9999,
            background: "linear-gradient(135deg, #db2777, #7c3aed)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
          <img
            src={photoSrc}
            width={300}
            height={300}
            alt=""
            style={{ borderRadius: 9999, objectFit: "cover" }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1 }}>
            Gal Amano
          </div>
          <div style={{ fontSize: 38, color: "#f472b6", marginTop: 24 }}>
            Computer Science Student
          </div>
          <div style={{ fontSize: 38, color: "#f472b6" }}>
            Full-Stack Developer
          </div>
          <div style={{ fontSize: 30, color: "#94a3b8", marginTop: 24 }}>
            Builds with AI and thinks like a defender.
          </div>
          <div style={{ fontSize: 30, color: "#16f2b3", marginTop: 36 }}>
            gal-amano.com
          </div>
        </div>
      </div>
      <div
        style={{
          height: 14,
          background: "linear-gradient(90deg, #db2777, #7c3aed)",
        }}
      />
    </div>,
    { ...size },
  );
}
