"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrCode({ value, size = 180 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, { type: "svg", margin: 1, color: { dark: "#f4f2ff", light: "#0000" } }).then(
      (s) => {
        if (!cancelled) setSvg(s);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [value]);

  if (!svg) {
    return <div className="rounded-2xl bg-surface-2" style={{ width: size, height: size }} />;
  }

  return (
    <div
      className="rounded-2xl bg-surface-2 p-3"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
