import type { ProductSlug } from "@/data/types";
import type { SampleDoc } from "@/lib/demo/models";
import { buildDocs } from "./docs";
import { DATASETS, HELIOS, HELIOS_FINANCE, financeView } from "./datasets";
import { dueDiligence, governance, governanceDocs, marketIntel, modelMonitoring, portfolioImpact, quantResearch, valuation } from "./steps";
import type { EcoContext, EcoDemo, EcoSlug, EcoStep, StepOutput } from "./types";

function payloadNumber(ctx: EcoContext, stepId: string, field: string): number {
  const raw = ctx.upstream[stepId]?.payload.find((r) => r.field === field)?.value ?? "";
  const v = Number(raw.replace(/[^\d.-]/g, ""));
  return Number.isFinite(v) ? v : 0;
}

/** A single document can serve two products; the package lists it once. */
const dedupe = (docs: SampleDoc[]): SampleDoc[] => docs.filter((d, i, all) => all.findIndex((x) => x.id === d.id) === i);

function step(o: {
  id: string;
  product: ProductSlug;
  title: string;
  responsibility: string;
  receives: string[];
  agents: string[];
  activities: string[];
  produces: string[];
  downstream?: string;
  handoff?: string[];
  run: (ctx: EcoContext) => StepOutput;
}): EcoStep {
  return o;
}

const PRODUCT_NAMES: Record<ProductSlug, string> = {
  dealmind: "DealMind AI",
  quantpilot: "QuantPilot AI",
  diligence: "DiligenceOS",
  signalforge: "SignalForge",
  audittrail: "AuditTrail AI",
  portfolio: "PortfolioOS",
};

function activityFor(steps: EcoStep[], upstream: Record<string, StepOutput>) {
  return steps
    .filter((s) => upstream[s.id])
    .map((s) => ({ step: s.title, product: PRODUCT_NAMES[s.product], action: upstream[s.id].headline, records: upstream[s.id].payload.length + upstream[s.id].metrics.length }));
}

/* ------------------------------ 1 · Investment banking ------------------ */

const ibDs = DATASETS["investment-banking"];
const ibFinance = financeView(
  ibDs.company,
  [52840, 45610, 39120],
  [18.6, 17.2, 15.9],
  12400,
  5120,
  [
    ["Sundaram Process Engineering Ltd", 61400, 17.9, 14.1, 11.6, 2.1],
    ["Meridian Engineering Works Ltd", 51700, 15.7, 11.4, 12.6, 2.0],
    ["Apex Industrial Systems Ltd", 38900, 16.4, 9.6, 10.4, 1.7],
    ["Trident Mobility Systems Ltd", 74600, 18.0, 16.8, 13.9, 2.5],
    ["Kalyani Systems Ltd", 29300, 13.8, 7.2, 9.1, 1.3],
  ],
);

const investmentBanking: EcoDemo = {
  slug: "investment-banking",
  title: "Investment Banking & M&A Intelligence",
  navTitle: "Investment Banking & M&A",
  industry: "Industrial manufacturing",
  scenario:
    "An investment bank is evaluating a potential acquisition of Asterion Industrial Systems, an Indian manufacturing company, on behalf of a client.",
  problem:
    "The deal team needs industry context, verified financials, contractual risk, a valuation range and a view of portfolio impact — currently produced across disconnected files and teams.",
  outcome: "Investment Banking & M&A Intelligence Report",
  products: ["signalforge", "diligence", "dealmind", "portfolio", "audittrail"],
  docs: dedupe([
    ...buildDocs("market", ibDs),
    ...buildDocs("finance", ibDs, ibFinance),
    ...buildDocs("diligence", ibDs, ibFinance),
    ...buildDocs("portfolio", ibDs),
    ...buildDocs("audit", ibDs),
  ]),
  steps: [
    step({
      id: "sf-industry",
      product: "signalforge",
      title: "Industry intelligence",
      responsibility: "Analyse the target's industry, growth signals and competitor activity before diligence begins.",
      receives: ["Industry volume dataset", "Alternative indicators", "Collected news items"],
      agents: ["Sector data assembler", "Growth-signal detector", "News and announcement classifier", "Competitor comparison agent"],
      activities: ["Align 24 monthly observations", "Compute year-on-year and segment growth", "Correlate volumes with alternative indicators", "Classify market developments"],
      produces: ["Industry context", "Volume growth", "Leading segment", "Peer growth benchmark"],
      downstream: "dil-docs",
      handoff: ["Industry", "Year-on-year volume growth", "Leading segment", "Peer growth average"],
      run: () => marketIntel(ibDs),
    }),
    step({
      id: "dil-docs",
      product: "diligence",
      title: "Document and financial due diligence",
      responsibility: "Verify the financials against contractual documents, assess the data room and flag inconsistencies.",
      receives: ["Industry context from SignalForge", "Financial statements", "Contractual extracts", "Data room register"],
      agents: ["Document classifier", "Financial extraction agent", "Contract reviewer", "Consistency checker", "Data-room completeness agent"],
      activities: ["Classify and parse three document sets", "Extract revenue, EBITDA and net worth", "Compare represented revenue with statements", "Assess data-room completeness"],
      produces: ["Verified revenue and EBITDA", "Documentation gaps", "Contract risk findings", "Covenant headroom"],
      downstream: "dm-valuation",
      handoff: ["Verified revenue", "Verified EBITDA", "Net debt", "Documentation gaps", "Revenue representation gap"],
      run: () => dueDiligence(ibDs),
    }),
    step({
      id: "dm-valuation",
      product: "dealmind",
      title: "Financial analysis and valuation",
      responsibility: "Build the financial profile, benchmark peers and derive a valuation range for the acquisition.",
      receives: ["Industry growth context", "Due-diligence findings", "Verified financial statements", "Peer benchmarking dataset"],
      agents: ["Financial spreading agent", "Ratio analysis agent", "Comparable-company agent", "DCF agent", "Acquisition-analysis agent"],
      activities: ["Spread three years of statements", "Compute margins, returns and leverage", "Apply peer trading multiples", "Discount a five-year free-cash-flow forecast"],
      produces: ["Financial ratios", "Enterprise value range", "Equity value", "Acquisition considerations"],
      downstream: "pf-impact",
      handoff: ["Verified EBITDA", "Enterprise value (central)", "Equity value", "Net debt", "EV / EBITDA"],
      run: () => valuation(ibFinance),
    }),
    step({
      id: "pf-impact",
      product: "portfolio",
      title: "Investment impact analysis",
      responsibility: "Evaluate a hypothetical position in the target against portfolio concentration and stress limits.",
      receives: ["Equity value and EBITDA from DealMind AI", "Portfolio holdings", "Historical returns", "Risk configuration"],
      agents: ["Holdings analyser", "Exposure agent", "Performance attribution agent", "Stress-testing agent"],
      activities: ["Value positions and compute weights", "Compute performance and drawdown", "Derive a position from the analysed equity value", "Run equity, credit and sector stress"],
      produces: ["Portfolio exposure", "Pro-forma concentration", "Stress impact", "Risk metrics"],
      downstream: "at-governance",
      handoff: ["Portfolio value", "Largest sector", "Combined stress impact", "Hypothetical target weight"],
      run: (ctx) => {
        const equityValue = payloadNumber(ctx, "dm-valuation", "Equity value");
        return portfolioImpact(ibDs, { name: ibDs.company.name, sector: "Industrials", equityValue, stakePct: 3 });
      },
    }),
    step({
      id: "at-governance",
      product: "audittrail",
      title: "AI governance and monitoring",
      responsibility: "Audit the AI-assisted workflow, evaluate policy rules and record the activities of every product.",
      receives: ["Workflow activity from all upstream products", "AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent", "Audit-record agent"],
      activities: ["Evaluate six policy rules over logged requests", "Record workflow activity from every upstream step", "Carry forward high-severity findings", "Generate the governance record"],
      produces: ["Policy exceptions", "Workflow audit record", "Governance summary"],
      run: (ctx) => governance(ibDs, { activity: activityFor(investmentBanking.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Investment Banking & M&A Intelligence Report",
  summary: [
    "SignalForge established the industry growth picture and peer benchmark before any diligence work began.",
    "DiligenceOS verified the financial figures, reported data-room gaps and quantified contractual risk.",
    "DealMind AI converted verified financials into a valuation range using comparable companies and a DCF.",
    "PortfolioOS tested a hypothetical stake in the target against concentration and stress limits.",
    "AuditTrail AI recorded the whole workflow and evaluated it against the configured policy.",
  ],
  limitations: [
    "All companies, documents and figures are fictional and generated for this demonstration.",
    "Valuation, diligence and portfolio outputs are illustrative and require professional review; they are not investment advice.",
    "No external data feed, production AI model or enterprise system is connected.",
  ],
};

/* ------------------------------ 2 · Private equity ---------------------- */

const peDs = DATASETS["private-equity"];
const peFinance = financeView(
  peDs.company,
  [18640, 15980, 13720],
  [14.2, 12.8, 11.5],
  2450,
  2180,
  [
    ["Sundara Foods Ltd", 41200, 13.1, 18.4, 22.4, 2.9],
    ["Veda Personal Care Ltd", 22800, 16.8, 15.2, 25.6, 4.1],
    ["Nirmal Home Products Ltd", 15700, 11.9, 9.8, 18.2, 2.2],
    ["Aarohi Nutrition Ltd", 9800, 12.6, 21.6, 26.8, 3.4],
    ["Meera Beauty Ltd", 31500, 18.9, 12.7, 28.1, 5.2],
  ],
);

const privateEquity: EcoDemo = {
  slug: "private-equity",
  title: "Private Equity & Acquisition Intelligence",
  navTitle: "Private Equity & Acquisition",
  industry: "Consumer goods",
  scenario:
    "A private equity firm is evaluating a growth investment in Kaveri Consumer Brands, an emerging Indian consumer-goods company.",
  problem:
    "The investment team must judge market attractiveness, financial health, documentation quality and valuation before an investment committee, with limited time and fragmented information.",
  outcome: "Private Equity Investment Evaluation Report",
  products: ["signalforge", "diligence", "dealmind", "portfolio", "audittrail"],
  docs: dedupe([
    ...buildDocs("market", peDs),
    ...buildDocs("finance", peDs, peFinance),
    ...buildDocs("diligence", peDs, peFinance),
    ...buildDocs("portfolio", peDs),
    ...buildDocs("audit", peDs),
  ]),
  steps: [
    step({
      id: "sf-market",
      product: "signalforge",
      title: "Market attractiveness",
      responsibility: "Assess consumer-goods demand, channel shifts and competitor momentum.",
      receives: ["Category volume dataset", "Channel and cost indicators", "News items"],
      agents: ["Category data assembler", "Channel-shift detector", "Competitor comparison agent"],
      activities: ["Compute category growth by segment", "Correlate volumes with channel indicators", "Classify market developments"],
      produces: ["Category growth", "Leading segment", "Peer growth benchmark"],
      downstream: "dil-docs",
      handoff: ["Industry", "Year-on-year volume growth", "Leading segment"],
      run: () => marketIntel(peDs),
    }),
    step({
      id: "dil-docs",
      product: "diligence",
      title: "Commercial and financial due diligence",
      responsibility: "Check the target's documents for inconsistencies, concentration and missing information.",
      receives: ["Market context from SignalForge", "Financial statements", "Contractual extracts", "Data room register"],
      agents: ["Document classifier", "Financial extraction agent", "Contract reviewer", "Consistency checker"],
      activities: ["Parse financial and contractual documents", "Compare represented revenue with statements", "Assess data-room completeness"],
      produces: ["Verified financials", "Documentation gaps", "Contract findings"],
      downstream: "dm-valuation",
      handoff: ["Verified revenue", "Verified EBITDA", "Documentation gaps", "Change-of-control terms"],
      run: () => dueDiligence(peDs),
    }),
    step({
      id: "dm-valuation",
      product: "dealmind",
      title: "Financial health and valuation",
      responsibility: "Benchmark the target and estimate an entry valuation range.",
      receives: ["Category growth context", "Due-diligence findings", "Verified financials", "Peer multiples"],
      agents: ["Financial spreading agent", "Ratio analysis agent", "Comparable-company agent", "DCF agent"],
      activities: ["Compute margins and returns", "Apply consumer peer multiples", "Discount a five-year forecast"],
      produces: ["Financial ratios", "Valuation range", "Equity value"],
      downstream: "pf-impact",
      handoff: ["Enterprise value (central)", "Equity value", "EV / EBITDA"],
      run: () => valuation(peFinance),
    }),
    step({
      id: "pf-impact",
      product: "portfolio",
      title: "Portfolio implications",
      responsibility: "Evaluate a hypothetical stake against the fund's illustrative portfolio and concentration limits.",
      receives: ["Equity value from DealMind AI", "Portfolio holdings", "Historical returns", "Risk configuration"],
      agents: ["Holdings analyser", "Exposure agent", "Stress-testing agent"],
      activities: ["Compute weights and sector exposure", "Derive a hypothetical position from the equity value", "Run stress scenarios"],
      produces: ["Pro-forma exposure", "Stress impact"],
      downstream: "at-governance",
      handoff: ["Portfolio value", "Hypothetical target weight", "Largest sector"],
      run: (ctx) => {
        const equityValue = payloadNumber(ctx, "dm-valuation", "Equity value");
        return portfolioImpact(peDs, { name: peDs.company.name, sector: "Consumer staples", equityValue, stakePct: 8 });
      },
    }),
    step({
      id: "at-governance",
      product: "audittrail",
      title: "Governance records",
      responsibility: "Monitor the AI-assisted investment workflow and produce a governance record.",
      receives: ["Workflow activity", "AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent"],
      activities: ["Evaluate policy rules", "Record workflow activity", "Generate the governance summary"],
      produces: ["Policy exceptions", "Workflow audit record"],
      run: (ctx) => governance(peDs, { activity: activityFor(privateEquity.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Private Equity Investment Evaluation Report",
  summary: [
    "SignalForge quantified category growth and the channel shift before diligence.",
    "DiligenceOS tested the documents for consistency, concentration and completeness.",
    "DealMind AI produced the financial profile and an entry valuation range.",
    "PortfolioOS assessed the hypothetical position against concentration limits and stress scenarios.",
    "AuditTrail AI recorded and evaluated the AI-assisted workflow.",
  ],
  limitations: [
    "Kaveri Consumer Brands and all figures are fictional.",
    "Diligence findings reflect only the supplied documents; real diligence would require executed agreements and management access.",
    "Valuation and portfolio outputs are illustrative and not investment advice.",
  ],
};

/* ------------------------------ 3 · Hedge fund -------------------------- */

const hfDs = DATASETS["hedge-fund"];

const hedgeFund: EcoDemo = {
  slug: "hedge-fund",
  title: "Hedge Fund & Quantitative Research",
  navTitle: "Hedge Fund & Quant Research",
  industry: "Metals and commodities",
  scenario:
    "A quantitative hedge fund is researching whether metals-sector returns mean-revert after input-cost shocks, using supplied market and price data.",
  problem:
    "Research signals, backtesting, portfolio exposure and governance are usually separate processes, which makes it hard to see whether a hypothesis survives costs and risk limits.",
  outcome: "Quantitative Investment Research Report",
  products: ["signalforge", "quantpilot", "portfolio", "audittrail"],
  docs: dedupe([...buildDocs("market", hfDs), ...buildDocs("quant", hfDs), ...buildDocs("portfolio", hfDs), ...buildDocs("audit", hfDs)]),
  steps: [
    step({
      id: "sf-signals",
      product: "signalforge",
      title: "Market research signals",
      responsibility: "Assemble the industry signal that motivates the trading hypothesis.",
      receives: ["Metals volume dataset", "Freight and input-cost indicators", "News items"],
      agents: ["Sector data assembler", "Signal detector", "News classifier"],
      activities: ["Compute monthly volume growth", "Correlate volumes with cost and freight indices", "Extract candidate signals"],
      produces: ["Market signal set", "Input-cost context"],
      downstream: "qp-backtest",
      handoff: ["Industry", "Year-on-year volume growth", "Input cost index change"],
      run: () => marketIntel(hfDs),
    }),
    step({
      id: "qp-backtest",
      product: "quantpilot",
      title: "Hypothesis backtest and validation",
      responsibility: "Test the natural-language hypothesis on historical prices with costs and an out-of-sample split.",
      receives: ["Market signals from SignalForge", "260 daily closing prices", "Strategy specification", "Backtest configuration"],
      agents: ["Hypothesis parser", "Dataset preparation agent", "Backtest engine", "Validation agent", "Risk-metrics agent"],
      activities: ["Apply the moving-average rule to 260 sessions", "Charge commission and slippage on every change", "Compute Sharpe, volatility and drawdown", "Split in-sample and out-of-sample"],
      produces: ["Strategy return", "Risk metrics", "Out-of-sample result"],
      downstream: "pf-exposure",
      handoff: ["Strategy return (net)", "Annualised volatility", "Maximum drawdown", "Round trips"],
      run: () => quantResearch(hfDs),
    }),
    step({
      id: "pf-exposure",
      product: "portfolio",
      title: "Portfolio exposure and stress",
      responsibility: "Assess how the strategy's sector exposure would sit inside the fund's portfolio.",
      receives: ["Strategy risk metrics from QuantPilot AI", "Holdings", "Historical returns", "Risk configuration"],
      agents: ["Holdings analyser", "Diversification agent", "Stress-testing agent"],
      activities: ["Compute portfolio weights and diversification", "Run equity, credit and sector stress", "Compare with strategy volatility"],
      produces: ["Portfolio risk metrics", "Stress results"],
      downstream: "at-research",
      handoff: ["Portfolio value", "Largest sector", "Combined stress impact"],
      run: () => portfolioImpact(hfDs),
    }),
    step({
      id: "at-research",
      product: "audittrail",
      title: "Research governance",
      responsibility: "Monitor the research workflow and record how model outputs were used.",
      receives: ["Workflow activity", "AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent"],
      activities: ["Evaluate policy rules over research-system activity", "Record the research workflow", "Generate the governance record"],
      produces: ["Policy exceptions", "Research governance record"],
      run: (ctx) => governance(hfDs, { activity: activityFor(hedgeFund.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Quantitative Investment Research Report",
  summary: [
    "SignalForge assembled the market signal and input-cost context that motivated the hypothesis.",
    "QuantPilot AI ran the historical simulation with commission and slippage, and reported in-sample and out-of-sample behaviour honestly.",
    "PortfolioOS placed the strategy in a portfolio context and applied stress scenarios.",
    "AuditTrail AI recorded the research workflow and policy evaluation.",
  ],
  limitations: [
    "The backtest is a historical simulation on fictional prices. It is not live trading and nothing is executed.",
    "Out-of-sample results are not a clean test because parameters were chosen with knowledge of the full series.",
    "No market-data feed, broker or order-management system is connected.",
  ],
};

/* ------------------------------ 4 · Asset manager ----------------------- */

const amDs = DATASETS["institutional-portfolio"];

const institutionalPortfolio: EcoDemo = {
  slug: "institutional-portfolio",
  title: "Institutional Asset & Portfolio Management",
  navTitle: "Institutional Portfolio",
  industry: "Diversified Indian equity and credit",
  scenario:
    "An asset manager wants to review an institutional portfolio, interpret market developments and test whether a quantitative overlay would improve drawdown behaviour.",
  problem:
    "Portfolio composition, market intelligence, quantitative validation and governance are reviewed in separate cycles, delaying decisions when markets move.",
  outcome: "Institutional Portfolio Intelligence Report",
  products: ["signalforge", "portfolio", "quantpilot", "audittrail"],
  docs: dedupe([...buildDocs("market", amDs), ...buildDocs("portfolio", amDs), ...buildDocs("quant", amDs), ...buildDocs("audit", amDs)]),
  steps: [
    step({
      id: "sf-flows",
      product: "signalforge",
      title: "Market intelligence",
      responsibility: "Interpret flows, volatility and credit conditions relevant to the allocation review.",
      receives: ["Flow and market dataset", "Market indicators", "News items"],
      agents: ["Flow data assembler", "Indicator correlation agent", "News classifier"],
      activities: ["Compute size-segment flow growth", "Correlate flows with volatility and credit spreads", "Classify market developments"],
      produces: ["Market context", "Flow growth", "Indicator relationships"],
      downstream: "pf-review",
      handoff: ["Industry", "Year-on-year volume growth", "Peer growth average"],
      run: () => marketIntel(amDs),
    }),
    step({
      id: "pf-review",
      product: "portfolio",
      title: "Portfolio composition and risk",
      responsibility: "Measure allocation, attribution, concentration and stress exposure of the current portfolio.",
      receives: ["Market context from SignalForge", "Holdings", "Historical returns", "Risk configuration"],
      agents: ["Holdings analyser", "Attribution agent", "Concentration agent", "Stress-testing agent"],
      activities: ["Compute weights and sector exposure", "Calculate return, volatility and drawdown", "Run stress scenarios", "Check concentration limits"],
      produces: ["Allocation", "Performance attribution", "Risk metrics", "Stress results"],
      downstream: "qp-overlay",
      handoff: ["Portfolio value", "Largest sector", "Annualised volatility", "Combined stress impact"],
      run: () => portfolioImpact(amDs),
    }),
    step({
      id: "qp-overlay",
      product: "quantpilot",
      title: "Quantitative overlay evaluation",
      responsibility: "Test the illustrative trend overlay on historical data with transaction costs.",
      receives: ["Portfolio risk metrics from PortfolioOS", "Daily price history", "Strategy specification", "Backtest configuration"],
      agents: ["Hypothesis parser", "Backtest engine", "Validation agent"],
      activities: ["Run the moving-average overlay over 260 sessions", "Charge commission and slippage", "Compare with buy-and-hold"],
      produces: ["Overlay return", "Drawdown comparison"],
      downstream: "at-portfolio",
      handoff: ["Strategy return (net)", "Maximum drawdown", "Round trips"],
      run: () => quantResearch(amDs),
    }),
    step({
      id: "at-portfolio",
      product: "audittrail",
      title: "Portfolio governance",
      responsibility: "Record the AI-assisted allocation review and evaluate policy compliance.",
      receives: ["Workflow activity", "AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent"],
      activities: ["Evaluate policy rules", "Record the allocation review", "Generate the governance record"],
      produces: ["Policy exceptions", "Portfolio governance record"],
      run: (ctx) => governance(amDs, { activity: activityFor(institutionalPortfolio.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Institutional Portfolio Intelligence Report",
  summary: [
    "SignalForge interpreted flows, volatility and credit conditions for the review.",
    "PortfolioOS measured allocation, performance, drawdown and stress exposure.",
    "QuantPilot AI tested the illustrative overlay against a buy-and-hold alternative.",
    "AuditTrail AI recorded the review and its policy evaluation.",
  ],
  limitations: [
    "Arjun Asset Management and the portfolio are fictional.",
    "Returns are generated observations, not market data; performance is illustrative.",
    "The overlay is a historical simulation and does not predict future performance.",
  ],
};

/* ------------------------------ 5 · Corporate banking ------------------- */

const cbDs = DATASETS["corporate-banking"];
const cbFinance = financeView(
  cbDs.company,
  [12480, 10940, 9680],
  [15.8, 14.1, 12.9],
  4920,
  1120,
  [
    ["Sundara Agro Ltd", 22400, 13.2, 12.1, 9.8, 1.4],
    ["Veda Foods Ltd", 13800, 12.4, 9.8, 8.9, 1.1],
    ["Nirmal Oils Ltd", 8600, 10.8, 6.4, 7.6, 0.8],
    ["Aarohi Agri Ltd", 6100, 14.6, 14.8, 10.4, 1.5],
    ["Meera Staples Ltd", 17900, 16.2, 11.2, 11.8, 1.9],
  ],
);

const corporateBanking: EcoDemo = {
  slug: "corporate-banking",
  title: "Banking & Financial Institution Intelligence",
  navTitle: "Banking & Financial Institution",
  industry: "Agro-processing and packaged staples",
  scenario:
    "A financial institution is assessing a corporate lending opportunity with Deccan Agro Processing while keeping visibility into how AI assisted the decision.",
  problem:
    "Credit teams assemble industry views, diligence findings, financial ratios, exposure analysis and audit evidence across disconnected systems and spreadsheets.",
  outcome: "Corporate Financial Intelligence & Risk Assessment Report",
  products: ["signalforge", "diligence", "dealmind", "portfolio", "audittrail"],
  docs: dedupe([
    ...buildDocs("market", cbDs),
    ...buildDocs("finance", cbDs, cbFinance),
    ...buildDocs("diligence", cbDs, cbFinance),
    ...buildDocs("portfolio", cbDs),
    ...buildDocs("audit", cbDs),
  ]),
  steps: [
    step({
      id: "sf-borrower",
      product: "signalforge",
      title: "Borrower industry analysis",
      responsibility: "Establish the industry backdrop and input-cost pressure relevant to the borrower.",
      receives: ["Agro-processing volumes", "Input-cost and rainfall indicators", "News items"],
      agents: ["Sector data assembler", "Input-cost agent", "News classifier"],
      activities: ["Compute monthly volume growth", "Correlate with input costs and institutional offtake", "Classify developments"],
      produces: ["Industry context", "Input-cost pressure", "Peer growth"],
      downstream: "dil-borrower",
      handoff: ["Industry", "Year-on-year volume growth", "Input cost index change"],
      run: () => marketIntel(cbDs),
    }),
    step({
      id: "dil-borrower",
      product: "diligence",
      title: "Borrower document review",
      responsibility: "Verify statements, review contractual obligations and identify missing records.",
      receives: ["Industry context", "Financial statements", "Facility and contract extracts", "Data room register"],
      agents: ["Document classifier", "Financial extraction agent", "Contract reviewer"],
      activities: ["Extract revenue, EBITDA and net worth", "Compare represented revenue with statements", "Assess documentation gaps"],
      produces: ["Verified financials", "Documentation gaps", "Contract findings"],
      downstream: "dm-credit",
      handoff: ["Verified revenue", "Verified EBITDA", "Net debt", "Covenant headroom"],
      run: () => dueDiligence(cbDs),
    }),
    step({
      id: "dm-credit",
      product: "dealmind",
      title: "Financial health assessment",
      responsibility: "Analyse leverage, coverage, profitability and cash generation for the credit view.",
      receives: ["Industry context", "Diligence findings", "Verified financials", "Peer benchmarking"],
      agents: ["Financial spreading agent", "Ratio analysis agent", "Comparable-company agent"],
      activities: ["Spread statements", "Compute leverage and interest cover", "Benchmark against peers"],
      produces: ["Financial ratios", "Leverage and coverage", "Indicative value range"],
      downstream: "pf-exposure",
      handoff: ["Verified EBITDA", "Equity value", "EV / EBITDA", "Net debt"],
      run: () => valuation(cbFinance),
    }),
    step({
      id: "pf-exposure",
      product: "portfolio",
      title: "Exposure and stress analysis",
      responsibility: "Assess hypothetical exposure to the borrower, sector concentration and stress impact.",
      receives: ["Financial profile and equity value from DealMind AI", "Holdings", "Returns", "Risk configuration"],
      agents: ["Holdings analyser", "Exposure agent", "Stress-testing agent"],
      activities: ["Compute sector concentration", "Derive a hypothetical exposure", "Run stress scenarios"],
      produces: ["Exposure analysis", "Stress results"],
      downstream: "at-credit",
      handoff: ["Largest sector", "Combined stress impact", "Hypothetical target weight"],
      run: (ctx) => {
        const equityValue = payloadNumber(ctx, "dm-credit", "Equity value");
        return portfolioImpact(cbDs, { name: cbDs.company.name, sector: "Consumer staples", equityValue, stakePct: 5 });
      },
    }),
    step({
      id: "at-credit",
      product: "audittrail",
      title: "Governance and monitoring",
      responsibility: "Record the AI-assisted credit workflow and evaluate access and approval policy.",
      receives: ["Workflow activity", "AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent"],
      activities: ["Evaluate policy rules", "Record credit workflow activity", "Generate the governance summary"],
      produces: ["Policy exceptions", "Credit workflow audit record"],
      run: (ctx) => governance(cbDs, { activity: activityFor(corporateBanking.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Corporate Financial Intelligence & Risk Assessment Report",
  summary: [
    "SignalForge set the industry and input-cost context for the borrower.",
    "DiligenceOS verified the financials and quantified documentation and contract gaps.",
    "DealMind AI analysed leverage, coverage and profitability.",
    "PortfolioOS quantified hypothetical exposure, concentration and stress.",
    "AuditTrail AI recorded the workflow and policy evaluation.",
  ],
  limitations: [
    "This is financial analysis support, not an autonomous lending decision or approval.",
    "Deccan Agro Processing and all figures are fictional.",
    "Credit decisions require human review, policy checks and regulatory compliance outside this demonstration.",
  ],
};

/* ------------------------------ 6 · AI governance ----------------------- */

const agDs = DATASETS["ai-governance"];
const heliosFinance = financeView(HELIOS, HELIOS_FINANCE.revenue, HELIOS_FINANCE.ebitdaMargin, HELIOS_FINANCE.borrowings, HELIOS_FINANCE.cash, HELIOS_FINANCE.peers);

const aiGovernance: EcoDemo = {
  slug: "ai-governance",
  title: "AI Governance & Regulatory Oversight",
  navTitle: "AI Governance & Oversight",
  industry: "Financial services and AI infrastructure",
  scenario:
    "A large financial institution operates several internal AI systems and is also evaluating an investment in an AI-infrastructure provider. It needs visibility, documentation evidence and model-performance monitoring in one place.",
  problem:
    "AI inventories, policy documentation, model performance and investment analysis sit in different teams, so governance evidence is assembled manually after the fact.",
  outcome: "Financial Institution AI Governance & Intelligence Report",
  products: ["audittrail", "diligence", "quantpilot", "dealmind"],
  docs: dedupe([
    ...buildDocs("audit", agDs),
    ...buildDocs("governance", agDs),
    ...buildDocs("finance", agDs, heliosFinance),
    ...buildDocs("diligence", agDs, heliosFinance),
  ]),
  steps: [
    step({
      id: "at-inventory",
      product: "audittrail",
      title: "AI system inventory and monitoring",
      responsibility: "Register the AI systems in scope and evaluate activity against policy.",
      receives: ["AI system registry", "Activity log", "Governance policy"],
      agents: ["Registry agent", "Activity monitoring agent", "Policy evaluation agent"],
      activities: ["Load the registry and activity log", "Evaluate six policy rules", "Flag unregistered and unapproved activity"],
      produces: ["System inventory", "Policy exceptions"],
      downstream: "dil-docs",
      handoff: ["Systems monitored", "Requests evaluated", "Policy exceptions"],
      run: () => governance(agDs, { activity: [], upstream: {} }),
    }),
    step({
      id: "dil-docs",
      product: "diligence",
      title: "Policy documentation analysis",
      responsibility: "Assess governance documentation against internal obligations and identify gaps.",
      receives: ["Inventory context from AuditTrail AI", "Governance documentation pack", "Data room register"],
      agents: ["Document classifier", "Obligation extraction agent", "Completeness checker"],
      activities: ["Map evidence to eight governance requirements", "Identify missing documentation", "Highlight partial evidence"],
      produces: ["Documentation status", "Governance gaps"],
      downstream: "qp-monitor",
      handoff: ["Requirements fully met", "Requirements not met", "Documentation gaps"],
      run: () => governanceDocs(agDs),
    }),
    step({
      id: "qp-monitor",
      product: "quantpilot",
      title: "Model performance observations",
      responsibility: "Detect statistical deviations in the supplied model-performance observations.",
      receives: ["Documentation findings", "Quarterly accuracy, drift and latency observations"],
      agents: ["Dataset preparation agent", "Deviation detector", "Risk-metrics agent"],
      activities: ["Compute drift mean and standard deviation", "Identify observations above 1.5 sd", "Correlate drift with accuracy"],
      produces: ["Model performance observations", "Review-threshold breaches"],
      downstream: "dm-infra",
      handoff: ["Latest accuracy", "Accuracy change", "Drift breaches"],
      run: () => modelMonitoring(agDs),
    }),
    step({
      id: "dm-infra",
      product: "dealmind",
      title: "AI infrastructure investment analysis",
      responsibility: "Analyse the fictional AI-infrastructure investment opportunity using supplied financials.",
      receives: ["Model-risk context", "Target financial statements", "Company profile", "Peer multiples"],
      agents: ["Financial spreading agent", "Ratio analysis agent", "Comparable-company agent", "DCF agent"],
      activities: ["Spread three years of statements", "Benchmark data-centre peers", "Derive a valuation range"],
      produces: ["Financial profile", "Valuation range"],
      downstream: "at-summary",
      handoff: ["Enterprise value (central)", "Equity value", "EV / EBITDA"],
      run: () => valuation(heliosFinance),
    }),
    step({
      id: "at-summary",
      product: "audittrail",
      title: "Consolidated audit record",
      responsibility: "Bring together monitoring, documentation, model-performance and investment findings into one governance record.",
      receives: ["Workflow activity from all steps", "Inventory and policy exceptions", "Documentation and model findings"],
      agents: ["Registry agent", "Activity monitoring agent", "Audit-record agent"],
      activities: ["Record all workflow activity", "Re-evaluate the policy log", "Consolidate high-severity findings"],
      produces: ["Consolidated governance record"],
      run: (ctx) => governance(agDs, { activity: activityFor(aiGovernance.steps, ctx.upstream), upstream: ctx.upstream }),
    }),
  ],
  reportTitle: "Financial Institution AI Governance & Intelligence Report",
  summary: [
    "AuditTrail AI registered the systems in scope and evaluated activity against six policy rules.",
    "DiligenceOS assessed governance documentation against eight internal obligations.",
    "QuantPilot AI identified statistical deviations in the supplied model-performance observations.",
    "DealMind AI produced a valuation range for the fictional AI-infrastructure investment.",
    "AuditTrail AI consolidated the workflow activity and findings into one audit record.",
  ],
  limitations: [
    "QuantPilot AI does not certify AI models; it reports statistics on supplied observations.",
    "Nothing in this workflow constitutes legal or regulatory certification or an audit opinion.",
    "Northstar Financial Group, Helios AI Infrastructure and all figures are fictional.",
  ],
};

export const ECO_DEMOS: Record<EcoSlug, EcoDemo> = {
  "investment-banking": investmentBanking,
  "private-equity": privateEquity,
  "hedge-fund": hedgeFund,
  "institutional-portfolio": institutionalPortfolio,
  "corporate-banking": corporateBanking,
  "ai-governance": aiGovernance,
};

export const ECO_LIST: EcoDemo[] = Object.values(ECO_DEMOS);

export function getEcoDemo(slug: string): EcoDemo | undefined {
  return ECO_LIST.find((d) => d.slug === slug);
}

export function isEcoSlug(slug: string): slug is EcoSlug {
  return slug in ECO_DEMOS;
}

export { PRODUCT_NAMES };
