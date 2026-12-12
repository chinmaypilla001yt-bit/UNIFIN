import type { MetadataRoute } from "next";
import { SITE } from "@/data/site";
import { PRODUCTS } from "@/data/products";
import { INDUSTRIES } from "@/data/industries";
import { ECO_LIST } from "@/lib/ecosystem/demos";

export default function sitemap(): MetadataRoute.Sitemap {
  const core = ["", "/platform", "/products", "/solutions", "/industries", "/security", "/company", "/contact", "/demo", "/ecosystem"];
  const paths = [
    ...core,
    ...PRODUCTS.map((p) => `/products/${p.slug}`),
    ...PRODUCTS.map((p) => `/demo/${p.slug}`),
    ...ECO_LIST.map((d) => `/ecosystem/${d.slug}`),
    ...INDUSTRIES.map((i) => `/solutions/${i.slug}`),
  ];

  const now = new Date();
  return paths.map((p) => ({
    url: `${SITE.url}${p}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: p === "" ? 1 : p.split("/").length > 2 ? 0.7 : 0.8,
  }));
}
