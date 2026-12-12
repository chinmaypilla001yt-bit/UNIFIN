import type { Product, ProductSlug } from "../types";
import { dealmind } from "./dealmind";
import { quantpilot } from "./quantpilot";
import { diligence } from "./diligence";
import { signalforge } from "./signalforge";
import { audittrail } from "./audittrail";
import { portfolio } from "./portfolio";

export const PRODUCTS: Product[] = [dealmind, quantpilot, diligence, signalforge, audittrail, portfolio];

export const PRODUCT_MAP: Record<ProductSlug, Product> = {
  dealmind,
  quantpilot,
  diligence,
  signalforge,
  audittrail,
  portfolio,
};

export const PRODUCT_SLUGS = PRODUCTS.map((p) => p.slug);

export function getProduct(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function isProductSlug(s: string): s is ProductSlug {
  return PRODUCT_SLUGS.includes(s as ProductSlug);
}
