"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Görget a legutolsó üzenethez, és 15 másodpercenként frissít. */
export function AutoScroll({ count }: { count: number }) {
  const router = useRouter();
  useEffect(() => {
    const el = document.getElementById("thread");
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 15000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
