"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "./Logo";
import { ProductIcon } from "./ProductIcon";
import { PRODUCTS } from "@/data/products";
import { INDUSTRIES, INDUSTRY_GROUPS } from "@/data/industries";
import { NAV_SOLUTION_THEMES } from "@/data/site";

type MenuKey = "products" | "solutions" | "industries";

export function Nav() {
  const [open, setOpen] = useState<MenuKey | null>(null);
  const [mobile, setMobile] = useState(false);
  const [mobileSection, setMobileSection] = useState<MenuKey | null>(null);
  const pathname = usePathname();
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeAll = () => {
    setOpen(null);
    setMobile(false);
    setMobileSection(null);
  };

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const openMenu = (key: MenuKey) => {
    clearCloseTimer();
    setOpen(key);
  };

  // Small grace period so moving between the trigger and the panel does not flicker.
  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setOpen(null), 120);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      clearCloseTimer();
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  // Close any open menu after navigation, adjusted during render rather than in an effect.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
    setMobile(false);
    setMobileSection(null);
  }

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"));
  const linkCls = (href: string) =>
    `rounded-sm px-3 py-2 text-[0.9rem] transition-colors hover:text-ink ${active(href) ? "text-ink" : "text-ink2"}`;

  const menuBtn = (key: MenuKey, label: string, href: string) => {
    const isOpen = open === key;
    return (
      <div className="relative" onMouseEnter={() => openMenu(key)}>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`menu-${key}`}
          aria-haspopup="true"
          onClick={() => setOpen(isOpen ? null : key)}
          className={`relative flex items-center gap-1 ${linkCls(href)} ${
            isOpen ? "bg-panel/50 text-ink" : ""
          }`}
        >
          {label}
          <ChevronDown aria-hidden size={14} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
          <span
            aria-hidden
            className={`absolute inset-x-2 -bottom-[9px] h-px origin-left bg-amber transition-transform duration-200 ${
              isOpen ? "scale-x-100" : "scale-x-0"
            }`}
          />
        </button>
      </div>
    );
  };

  const panelCls = (key: MenuKey) =>
    `glass absolute left-5 right-5 top-full z-50 hidden rounded-sm p-5 transition-all duration-200 ease-out sm:left-8 sm:right-8 lg:block ${
      open === key ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-1 opacity-0"
    }`;

  return (
    <>
      {/* Blurred backdrop behind the active desktop menu only */}
      <div
        aria-hidden
        onClick={() => setOpen(null)}
        className={`fixed inset-x-0 bottom-0 top-16 z-40 hidden bg-obsidian/50 backdrop-blur-[6px] transition-opacity duration-200 lg:block ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <header className="sticky top-0 z-50 border-b border-line/80 bg-obsidian/80 backdrop-blur-md">
        <div
          ref={wrapRef}
          onMouseLeave={scheduleClose}
          onMouseEnter={clearCloseTimer}
          className="relative mx-auto max-w-[1280px] px-5 sm:px-8"
        >
          <nav aria-label="Primary" className="flex h-16 items-center justify-between gap-6">
            <Link href="/" onClick={closeAll} aria-label="UNIFIN home" className="shrink-0">
              <Logo />
            </Link>

            <div className="hidden items-center gap-0.5 lg:flex">
              <Link href="/platform" className={linkCls("/platform")} aria-current={active("/platform") ? "page" : undefined} onMouseEnter={() => setOpen(null)}>
                Platform
              </Link>
              {menuBtn("products", "Products", "/products")}
              {menuBtn("solutions", "Solutions", "/solutions")}
              {menuBtn("industries", "Industries", "/industries")}
              <Link href="/security" className={linkCls("/security")} aria-current={active("/security") ? "page" : undefined} onMouseEnter={() => setOpen(null)}>
                Security
              </Link>
              <Link href="/company" className={linkCls("/company")} aria-current={active("/company") ? "page" : undefined} onMouseEnter={() => setOpen(null)}>
                Company
              </Link>
            </div>

            <div className="hidden items-center gap-3 lg:flex">
              <Link href="/contact" onClick={closeAll} className="btn btn-primary !min-h-10 !px-4 !text-[0.875rem]">
                Discuss your requirements
              </Link>
            </div>

            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-sm border border-line text-ink lg:hidden"
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              aria-controls="mobile-menu"
              onClick={() => setMobile((v) => !v)}
            >
              {mobile ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </nav>

          {/* Products mega menu */}
          <div id="menu-products" aria-hidden={open !== "products"} inert={open !== "products"} className={panelCls("products")}>
            <div className="grid grid-cols-3 gap-2">
              {PRODUCTS.map((p) => {
                const current = pathname === `/products/${p.slug}`;
                return (
                  <Link
                    key={p.slug}
                    href={`/products/${p.slug}`}
                    onClick={closeAll}
                    aria-current={current ? "page" : undefined}
                    className={`group rounded-sm border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-line hover:bg-panel/60 ${
                      current ? "border-line bg-panel/40" : "border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 items-center justify-center border border-line bg-obsidian/50 transition-transform duration-200 group-hover:scale-105"
                        style={{ color: p.accent }}
                      >
                        <ProductIcon slug={p.slug} size={18} />
                      </span>
                      <span className="font-medium text-ink group-hover:text-amber">{p.name}</span>
                      {current && <span aria-hidden className="ml-auto h-1.5 w-1.5 rounded-full bg-amber" />}
                    </div>
                    <p className="num mt-3 text-[0.6875rem] uppercase tracking-wider text-muted">{p.category}</p>
                    <p className="mt-2 text-[0.875rem] leading-snug text-ink2">{p.summary}</p>
                  </Link>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
              <Link href="/products" onClick={closeAll} className="flex items-center gap-2 text-ink hover:text-amber">
                All six products <ArrowRight size={14} aria-hidden />
              </Link>
              <Link href="/#configurator" onClick={closeAll} className="text-ink2 hover:text-amber">
                Build your configuration — choose any combination
              </Link>
            </div>
          </div>

          {/* Solutions menu */}
          <div id="menu-solutions" aria-hidden={open !== "solutions"} inert={open !== "solutions"} className={panelCls("solutions")}>
            <div className="grid grid-cols-[1fr_2fr] gap-6">
              <div className="p-3">
                <p className="eyebrow">By workflow</p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink2">
                  Start from the financial workflow that matters most. Each theme maps to the specialist engine designed for it.
                </p>
                <Link href="/solutions" onClick={closeAll} className="mt-4 inline-flex items-center gap-2 text-sm text-ink hover:text-amber">
                  Solutions overview <ArrowRight size={14} aria-hidden />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {NAV_SOLUTION_THEMES.map((t) => (
                  <Link key={t.id} href={`/solutions#${t.id}`} onClick={closeAll} className="rounded-sm p-3 transition-colors hover:bg-panel/60">
                    <span className="block text-ink">{t.t}</span>
                    <span className="num text-[0.75rem] text-muted">{t.p}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Industries menu */}
          <div id="menu-industries" aria-hidden={open !== "industries"} inert={open !== "industries"} className={panelCls("industries")}>
            <div className="grid grid-cols-3 gap-6">
              {INDUSTRY_GROUPS.map((g) => (
                <div key={g}>
                  <p className="eyebrow mb-3 px-3">{g}</p>
                  <ul>
                    {INDUSTRIES.filter((i) => i.group === g).map((i) => (
                      <li key={i.slug}>
                        <Link href={`/solutions/${i.slug}`} onClick={closeAll} className="block rounded-sm px-3 py-2 text-[0.9rem] text-ink2 transition-colors hover:bg-panel/60 hover:text-ink">
                          {i.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-line pt-4 text-sm">
              <Link href="/industries" onClick={closeAll} className="inline-flex items-center gap-2 text-ink hover:text-amber">
                Industry explorer <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu — rendered outside the blurred header so fixed positioning is viewport-based */}
      {mobile && (
        <div id="mobile-menu" className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-obsidian/95 backdrop-blur-xl lg:hidden">
          <div className="mx-auto max-w-[1280px] px-5 pb-12 pt-4">
            <ul className="divide-y divide-line border-b border-line">
              <li>
                <Link href="/platform" onClick={closeAll} className="flex min-h-14 items-center text-lg text-ink">Platform</Link>
              </li>
              {(
                [
                  ["products", "Products"],
                  ["solutions", "Solutions"],
                  ["industries", "Industries"],
                ] as [MenuKey, string][]
              ).map(([k, label]) => (
                <li key={k}>
                  <button
                    type="button"
                    className="flex min-h-14 w-full items-center justify-between text-left text-lg text-ink"
                    aria-expanded={mobileSection === k}
                    onClick={() => setMobileSection(mobileSection === k ? null : k)}
                  >
                    {label}
                    <ChevronDown aria-hidden size={18} className={`transition-transform ${mobileSection === k ? "rotate-180" : ""}`} />
                  </button>
                  {mobileSection === k && (
                    <ul className="mb-3 space-y-1 pl-2">
                      {k === "products" &&
                        PRODUCTS.map((p) => (
                          <li key={p.slug}>
                            <Link href={`/products/${p.slug}`} onClick={closeAll} className="flex min-h-12 items-center gap-3 text-ink2 hover:text-ink">
                              <span style={{ color: p.accent }}><ProductIcon slug={p.slug} size={18} /></span>
                              <span>
                                {p.name}
                                <span className="num block text-[0.6875rem] uppercase tracking-wider text-muted">{p.category}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      {k === "solutions" &&
                        NAV_SOLUTION_THEMES.map((t) => (
                          <li key={t.id}>
                            <Link href={`/solutions#${t.id}`} onClick={closeAll} className="flex min-h-12 items-center text-ink2 hover:text-ink">{t.t}</Link>
                          </li>
                        ))}
                      {k === "industries" &&
                        INDUSTRIES.map((i) => (
                          <li key={i.slug}>
                            <Link href={`/solutions/${i.slug}`} onClick={closeAll} className="flex min-h-12 items-center text-ink2 hover:text-ink">{i.name}</Link>
                          </li>
                        ))}
                      <li>
                        <Link href={k === "products" ? "/products" : k === "solutions" ? "/solutions" : "/industries"} onClick={closeAll} className="flex min-h-12 items-center gap-2 text-amber">
                          View all <ArrowRight size={14} aria-hidden />
                        </Link>
                      </li>
                    </ul>
                  )}
                </li>
              ))}
              <li><Link href="/industries#integrated-demos" onClick={closeAll} className="flex min-h-14 items-center text-lg text-ink">Integrated industry demos</Link></li>
              <li><Link href="/demo" onClick={closeAll} className="flex min-h-14 items-center text-lg text-ink">Live demos</Link></li>
              <li><Link href="/security" onClick={closeAll} className="flex min-h-14 items-center text-lg text-ink">Security</Link></li>
              <li><Link href="/company" onClick={closeAll} className="flex min-h-14 items-center text-lg text-ink">Company</Link></li>
            </ul>
            <div className="mt-8 grid gap-3">
              <Link href="/contact" onClick={closeAll} className="btn btn-primary">Discuss your requirements</Link>
              <Link href="/platform" onClick={closeAll} className="btn btn-ghost">Explore the platform</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
