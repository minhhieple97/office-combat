import { ImageResponse } from "next/og";
import { toDataURL } from "qrcode";

const size = { width: 1200, height: 630 };
const color = { paper: "#fbf7ee", ink: "#121215", card: "#ffffff", yellow: "#ffe600", stamp: "#af2620" };

export async function ogCard({ title, description, label, footer, challenge }: {
  title: string;
  description: string;
  label: string;
  footer: string;
  challenge?: { stamp: string; url: string };
}) {
  const qr = challenge ? await toDataURL(challenge.url, { width: 168, margin: 2 }) : null;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: color.paper, color: color.ink, padding: 48 }}>
      <div style={{ display: "flex", flexDirection: "column", width: "100%", border: `5px solid ${color.ink}`,
        borderTop: `18px solid ${color.yellow}`, background: color.card, borderRadius: 22,
        boxShadow: `12px 12px 0 ${color.ink}`, padding: 44 }}>
        <p style={{ display: "flex", alignSelf: "flex-start", margin: 0, border: `3px solid ${color.ink}`, borderRadius: 12,
          padding: "9px 15px", fontSize: 26, background: color.yellow }}>{label}</p>
        <h1 style={{ fontSize: 57, lineHeight: 1.12, margin: "24px 0 14px" }}>{title}</h1>
        {challenge && qr ? (
          <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 25 }}>
              <p style={{ fontSize: 34, padding: "12px 19px", margin: 0, border: `5px solid ${color.stamp}`,
                color: color.stamp, borderRadius: 8, transform: "rotate(-5deg)" }}>{challenge.stamp}</p>
              <p style={{ fontSize: 24, margin: 0 }}>{footer}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="" width={168} height={168} style={{ border: `3px solid ${color.ink}`, borderRadius: 12 }} />
          </div>
        ) : <>
          <p style={{ fontSize: 30, lineHeight: 1.3, margin: 0 }}>{description}</p>
          <p style={{ display: "flex", marginTop: "auto", fontSize: 24 }}>{footer}</p>
        </>}
      </div>
    </div>,
    size,
  );
}
