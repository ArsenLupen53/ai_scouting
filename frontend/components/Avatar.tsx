"use client";

import { useState } from "react";
import { initials } from "@/lib/format";

export default function Avatar({ src, name, large = false }: { src?: string | null; name: string; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const cls = `avatar${large ? " lg" : ""}`;
  if (!src || failed) return <span className={cls} aria-hidden>{initials(name)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={cls} src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}
