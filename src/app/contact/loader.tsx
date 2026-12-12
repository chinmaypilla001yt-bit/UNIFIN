"use client";

import { useSearchParams } from "next/navigation";
import { ContactForm } from "@/components/ContactForm";
import { isProductSlug } from "@/data/products";
import type { ProductSlug } from "@/data/types";

export function ContactLoader() {
  const sp = useSearchParams();
  const raw = sp.get("products") ?? sp.get("product") ?? "";
  const initial = Array.from(new Set(raw.split(",").map((s) => s.trim()).filter(isProductSlug))) as ProductSlug[];
  return <ContactForm key={raw} initialProducts={initial} />;
}
