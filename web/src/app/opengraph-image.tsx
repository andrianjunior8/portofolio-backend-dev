import { ImageResponse } from "next/og";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { profile } from "@/content/profile";

export const alt = `${profile.firstName} ${profile.lastName}, ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The photo doesn't depend on the request, so read it once at module scope.
const photoData = await readFile(join(process.cwd(), "public", profile.photo), "base64");
const photoSrc = `data:image/png;base64,${photoData}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0a",
          color: "#f2f2f2",
          padding: 64,
          position: "relative",
        }}
      >
        {/* Photo (900×862) stands on the bottom edge, right side. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoSrc}
          alt=""
          width={376}
          height={360}
          style={{ position: "absolute", right: 24, bottom: 0 }}
        />
        <div style={{ display: "flex", fontSize: 24, color: "#9a9a9a", letterSpacing: 4 }}>
          {"// "}
          {profile.role.toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 150, fontWeight: 900, lineHeight: 0.85, letterSpacing: -8 }}>
          <span>{profile.firstName.toUpperCase()}</span>
          <span style={{ color: "#c6ff00" }}>{profile.lastName.toUpperCase()}.</span>
        </div>
        <div style={{ display: "flex", fontSize: 34, color: "#f2f2f2", maxWidth: 760 }}>{profile.tagline}</div>
      </div>
    ),
    size,
  );
}
