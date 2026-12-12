import type { SampleDoc } from "../models";
import type { Block } from "../pdfwrite";
import { toCsv } from "../files";
import { ALT_DATA, AUTO_MANUFACTURERS, AUTO_SALES, NEWS_ITEMS, csvSample, pdfSample } from "./data";

const n = (v: number) => v.toLocaleString("en-US");

function industryDataset(): SampleDoc {
  return pdfSample({
    id: "sf-industry",
    title: "Indian Automobile Industry Dataset",
    filename: "automobile-industry-dataset.pdf",
    description: "24 months of segment-wise vehicle sales and manufacturer comparison.",
    subtitle: "Demo dataset - automobile industry",
    meta: [
      ["Market", "India (fictional data)"],
      ["Period", "April 2024 to March 2026"],
      ["Frequency", "Monthly"],
      ["Units", "Vehicles"],
    ],
    blocks: () => [
      { t: "p", text: "Monthly wholesale volumes by segment for the fictional Indian automobile market used in this demonstration. Segment columns are passenger vehicles (PV), two-wheelers (2W) and commercial vehicles (CV)." },
      { t: "h2", text: "Monthly volumes by segment" },
      {
        t: "table",
        head: ["Month", "PV", "2W", "CV", "Total"],
        rows: AUTO_SALES.map((r) => [r.month, n(r.pv), n(r.twoW), n(r.cv), n(r.pv + r.twoW + r.cv)]),
        align: ["l", "r", "r", "r", "r"],
        weights: [1.2, 1, 1.2, 1, 1.2],
      },
      { t: "h2", text: "Manufacturer comparison" },
      {
        t: "table",
        head: ["Manufacturer", "Segment", "FY2025 volumes", "Share (%)"],
        rows: AUTO_MANUFACTURERS.map(([name, seg, vol, share]) => [name, seg, n(vol), share.toFixed(1)]),
        align: ["l", "l", "r", "r"],
        weights: [2.4, 2.2, 1.2, 0.9],
      },
      { t: "note", text: "Fictional dataset compiled for demonstration. It does not represent actual industry statistics." },
    ],
  });
}

function newsFeed(): SampleDoc {
  return pdfSample({
    id: "sf-news",
    title: "Industry News and Corporate Announcements",
    filename: "industry-news-announcements.pdf",
    description: "Eight fictional news items and corporate announcements with dates and sources.",
    subtitle: "Demo dataset - news and announcements",
    meta: [
      ["Items", String(NEWS_ITEMS.length)],
      ["Sources", "Industry wire, corporate announcements, regulatory filings (fictional)"],
      ["Period", "October 2025 to March 2026"],
    ],
    blocks: () => [
      { t: "p", text: "Collected news items for the fictional automobile and auto-components market. Each item records its date and source so the demo can separate observed text from analytical interpretation." },
      ...NEWS_ITEMS.flatMap((item): Block[] => [
        { t: "h2", text: `${item.date} - ${item.source}` },
        { t: "h3", text: item.headline },
        { t: "p", text: item.body },
      ]),
      { t: "note", text: "Fictional news. No live news feed is connected to this demo." },
    ],
  });
}

function altData(): SampleDoc {
  return pdfSample({
    id: "sf-alt",
    title: "Alternative Data and Economic Indicators",
    filename: "alternative-data-indicators.pdf",
    description: "Port throughput, steel prices, component exports and diesel consumption indices.",
    subtitle: "Demo dataset - alternative data",
    meta: [
      ["Period", "April 2024 to March 2026"],
      ["Frequency", "Monthly"],
      ["Indices", "Rebased to 100 at April 2024 unless stated"],
    ],
    blocks: () => [
      { t: "p", text: "Monthly alternative indicators used to corroborate the vehicle sales series. Port throughput and diesel consumption are indices rebased to 100. Steel is a price index. Component exports are in INR million." },
      { t: "h2", text: "Monthly indicators" },
      {
        t: "table",
        head: ["Month", "Port throughput", "Steel price index", "Component exports", "Diesel index"],
        rows: ALT_DATA.map((r) => [r.month, r.throughput.toFixed(1), r.steel.toFixed(1), n(r.exports), r.diesel.toFixed(1)]),
        align: ["l", "r", "r", "r", "r"],
        weights: [1.1, 1.3, 1.3, 1.3, 1.1],
      },
      { t: "note", text: "Fictional indicators created for this demonstration. No live data feed is connected." },
    ],
  });
}

export const SIGNALFORGE_DOCS: SampleDoc[] = [
  industryDataset(),
  newsFeed(),
  altData(),
  csvSample({
    id: "sf-industry-csv",
    title: "Vehicle sales dataset (CSV)",
    filename: "automobile-monthly-sales.csv",
    description: "Monthly segment volumes in CSV form.",
    build: () =>
      toCsv([
        ["Month", "PV", "2W", "CV"],
        ...AUTO_SALES.map((r) => [r.month, r.pv, r.twoW, r.cv]),
      ]),
  }),
  csvSample({
    id: "sf-alt-csv",
    title: "Alternative indicators (CSV)",
    filename: "alternative-data-indicators.csv",
    description: "Monthly alternative indicators in CSV form.",
    build: () =>
      toCsv([
        ["Month", "Port throughput", "Steel price index", "Component exports", "Diesel index"],
        ...ALT_DATA.map((r) => [r.month, r.throughput, r.steel, r.exports, r.diesel]),
      ]),
  }),
];
