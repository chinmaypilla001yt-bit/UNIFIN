import type { ProductSlug } from "@/data/types";

const T = { fontFamily: "var(--font-mono)" } as const;

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 380 240" className="h-auto w-full" role="img" aria-label={label}>
      <rect width="380" height="240" fill="#111317" />
      <rect x="0.5" y="0.5" width="379" height="239" fill="none" stroke="#30343B" />
      {children}
      <text x="12" y="231" fill="#858990" fontSize="8.5" style={T} letterSpacing="1">ILLUSTRATIVE · SAMPLE DATA</text>
    </svg>
  );
}

function DealMind() {
  const rows = [
    ["EV / EBITDA comps", 70, 200],
    ["Precedent deals", 95, 235],
    ["DCF (base case)", 85, 180],
    ["52-week range", 60, 150],
  ] as const;
  return (
    <Frame label="Illustrative valuation range chart for a fictional company">
      <text x="12" y="22" fill="#F0EFEA" fontSize="11" fontWeight="600">Meridian Freight (fictional) — valuation ranges</text>
      <line x1="12" y1="32" x2="368" y2="32" stroke="#30343B" />
      {rows.map(([l, a, b], i) => (
        <g key={l} transform={`translate(0 ${48 + i * 36})`}>
          <text x="12" y="12" fill="#B4B5B7" fontSize="9.5" style={T}>{l}</text>
          <rect x="130" y="2" width="230" height="14" fill="#181B20" />
          <rect x={130 + a} y="2" width={b - a} height="14" fill="#D2A653" fillOpacity={0.85 - i * 0.12} />
        </g>
      ))}
      <line x1="262" y1="40" x2="262" y2="196" stroke="#F0EFEA" strokeDasharray="3 3" strokeOpacity="0.6" />
      <text x="266" y="206" fill="#B4B5B7" fontSize="8.5" style={T}>reference price</text>
      <rect x="12" y="206" width="90" height="12" fill="#202329" />
      <text x="16" y="215.5" fill="#B4B5B7" fontSize="8" style={T}>assumptions: 6 listed</text>
    </Frame>
  );
}

function Quant() {
  const pts = Array.from({ length: 40 }, (_, i) => {
    const y = 150 - i * 2.1 - Math.sin(i * 0.9) * 9 - Math.sin(i * 0.31) * 7;
    return [24 + i * 8.6, y] as const;
  });
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <Frame label="Illustrative equity curve with drawdown panel">
      <text x="12" y="20" fill="#F0EFEA" fontSize="11" fontWeight="600">Hypothetical strategy — in-sample vs. out-of-sample</text>
      <rect x="220" y="28" width="148" height="122" fill="#C4C7CC" fillOpacity="0.07" />
      <text x="226" y="42" fill="#C4C7CC" fontSize="8.5" style={T}>OUT-OF-SAMPLE</text>
      <polyline points={line} fill="none" stroke="#C4C7CC" strokeWidth="1.6" />
      <line x1="24" y1="150" x2="368" y2="150" stroke="#30343B" />
      <polygon points="24,168 24,168 80,176 130,186 170,172 220,190 270,176 320,196 368,180 368,168" fill="#D86C68" fillOpacity="0.3" />
      <text x="12" y="166" fill="#858990" fontSize="8" style={T}>DRAWDOWN</text>
      <g style={T} fontSize="9" fill="#B4B5B7">
        <text x="12" y="212">trials logged: 148</text>
        <text x="130" y="212">cost model v3</text>
        <text x="236" y="212" fill="#D86C68">OOS &lt; IS ▲ flag</text>
      </g>
    </Frame>
  );
}

function Diligence() {
  return (
    <Frame label="Illustrative document review with an evidence-linked finding">
      <rect x="12" y="14" width="168" height="196" fill="#181B20" stroke="#30343B" />
      <text x="20" y="30" fill="#858990" fontSize="8.5" style={T}>facility_schedule.pdf · p.7</text>
      {[44, 54, 64, 74, 96, 106, 128, 138, 148, 158, 180].map((y, i) => (
        <rect key={y} x="20" y={y} width={i % 3 === 0 ? 148 : 130} height="4" fill="#30343B" />
      ))}
      <rect x="18" y="84" width="152" height="10" fill="#E3C98F" fillOpacity="0.3" stroke="#E3C98F" />
      <rect x="18" y="116" width="152" height="10" fill="#E3C98F" fillOpacity="0.18" />
      <path d="M180 89 C 205 89, 205 70, 226 70" stroke="#E3C98F" fill="none" />
      <rect x="226" y="14" width="142" height="116" fill="#202329" stroke="#30343B" />
      <text x="234" y="32" fill="#F0EFEA" fontSize="10" fontWeight="600">Finding F-014</text>
      <rect x="318" y="22" width="42" height="14" fill="#D86C68" fillOpacity="0.2" stroke="#D86C68" />
      <text x="323" y="32" fill="#D86C68" fontSize="8.5" style={T}>HIGH</text>
      <text x="234" y="52" fill="#B4B5B7" fontSize="9">Borrowings differ between</text>
      <text x="234" y="65" fill="#B4B5B7" fontSize="9">statement and schedule</text>
      <text x="234" y="86" fill="#858990" fontSize="8.5" style={T}>evidence: 2 passages</text>
      <text x="234" y="100" fill="#858990" fontSize="8.5" style={T}>status: OPEN</text>
      <text x="234" y="114" fill="#858990" fontSize="8.5" style={T}>reviewer: —</text>
      <rect x="226" y="140" width="142" height="70" fill="#181B20" stroke="#30343B" />
      <text x="234" y="157" fill="#B4B5B7" fontSize="9" style={T}>requested 24</text>
      <rect x="234" y="165" width="126" height="6" fill="#30343B" />
      <rect x="234" y="165" width="100" height="6" fill="#39A982" />
      <rect x="334" y="165" width="10" height="6" fill="#E3C98F" />
      <text x="234" y="190" fill="#858990" fontSize="8.5" style={T}>received 19 · partial 2 · missing 3</text>
    </Frame>
  );
}

function Signal() {
  const rows = [["Freight volumes", "M", "2016–", 80], ["Port throughput", "W", "2019–", 56], ["Sector news index", "D", "2018–", 68], ["Energy indicators", "M", "2010–", 92]] as const;
  return (
    <Frame label="Illustrative dataset catalogue with provenance">
      <text x="12" y="20" fill="#F0EFEA" fontSize="11" fontWeight="600">Dataset catalogue — approved sources</text>
      <g style={T} fontSize="8.5" fill="#858990">
        <text x="12" y="42">DATASET</text><text x="150" y="42">FREQ</text><text x="190" y="42">COVERAGE</text><text x="270" y="42">HISTORY</text>
      </g>
      <line x1="12" y1="48" x2="368" y2="48" stroke="#30343B" />
      {rows.map(([n, f, h, c], i) => (
        <g key={n} transform={`translate(0 ${64 + i * 30})`}>
          <text x="12" y="0" fill="#F0EFEA" fontSize="9.5">{n}</text>
          <text x="150" y="0" fill="#B4B5B7" fontSize="9" style={T}>{f}</text>
          <rect x="190" y="-7" width="64" height="6" fill="#30343B" />
          <rect x="190" y="-7" width={(64 * c) / 100} height="6" fill="#6FB59A" />
          <text x="270" y="0" fill="#B4B5B7" fontSize="9" style={T}>{h}</text>
          <polyline points={`330,2 ${338},-4 ${346},0 ${354},-8 ${362},-3`} fill="none" stroke="#6FB59A" />
        </g>
      ))}
      <rect x="12" y="186" width="356" height="30" fill="#181B20" stroke="#30343B" />
      <text x="20" y="199" fill="#6FB59A" fontSize="8.5" style={T}>PROVENANCE</text>
      <text x="92" y="199" fill="#B4B5B7" fontSize="8.5" style={T}>licensed · lag ~14d · approved (sample)</text>
      <text x="20" y="210" fill="#858990" fontSize="8.5" style={T}>limitation: 2 revisions logged</text>
    </Frame>
  );
}

function Audit() {
  const ev = [["09:14", "Output generated", "#B4B5B7"], ["09:31", "Evidence attached", "#B4B5B7"], ["10:02", "Review requested", "#E3C98F"], ["11:02", "Approved by reviewer", "#39A982"], ["11:03", "Registry updated", "#B4B5B7"]];
  return (
    <Frame label="Illustrative governance event history">
      <text x="12" y="20" fill="#F0EFEA" fontSize="11" fontWeight="600">Event history — workflow WF-07</text>
      <line x1="34" y1="40" x2="34" y2="196" stroke="#30343B" />
      {ev.map(([t, l, c], i) => (
        <g key={t} transform={`translate(0 ${50 + i * 32})`}>
          <circle cx="34" cy="0" r="4.5" fill="#111317" stroke={c} strokeWidth="1.5" />
          <text x="50" y="3" fill="#858990" fontSize="8.5" style={T}>{t}</text>
          <text x="92" y="3" fill="#F0EFEA" fontSize="9.5">{l}</text>
        </g>
      ))}
      <rect x="250" y="38" width="118" height="70" fill="#181B20" stroke="#30343B" />
      <text x="258" y="54" fill="#858990" fontSize="8.5" style={T}>REGISTRY</text>
      <text x="258" y="70" fill="#F0EFEA" fontSize="9.5">v1.3 · owner set</text>
      <text x="258" y="86" fill="#B4B5B7" fontSize="8.5" style={T}>controls 5 · open 1</text>
      <rect x="258" y="92" width="60" height="10" fill="#C27B77" fillOpacity="0.2" stroke="#C27B77" />
      <text x="262" y="100" fill="#C27B77" fontSize="7.5" style={T}>EXCEPTION</text>
      <rect x="250" y="120" width="118" height="60" fill="#181B20" stroke="#30343B" />
      <text x="258" y="136" fill="#858990" fontSize="8.5" style={T}>APPROVAL QUEUE</text>
      <text x="258" y="154" fill="#F0EFEA" fontSize="14" style={T}>3</text>
      <text x="276" y="154" fill="#B4B5B7" fontSize="8.5" style={T}>pending review</text>
    </Frame>
  );
}

function Portfolio() {
  const r = 52, c = 2 * Math.PI * r;
  const segs = [
    [0.38, "#A89F8D"],
    [0.26, "#D2A653"],
    [0.2, "#6C6F75"],
    [0.16, "#39A982"],
  ] as const;
  let off = 0;
  return (
    <Frame label="Illustrative portfolio allocation and exposure">
      <text x="12" y="20" fill="#F0EFEA" fontSize="11" fontWeight="600">Sample portfolio — allocation & exposure</text>
      <g transform="translate(96 124) rotate(-90)">
        {segs.map(([p, col]) => {
          const el = <circle key={col} r={r} fill="none" stroke={col} strokeWidth="22" strokeDasharray={`${p * c - 2} ${c}`} strokeDashoffset={-off * c} />;
          off += p;
          return el;
        })}
      </g>
      <text x="96" y="128" textAnchor="middle" fill="#F0EFEA" fontSize="12" style={T}>100%</text>
      <g style={T} fontSize="9" fill="#B4B5B7">
        {["Equities 38%", "Credit 26%", "Real assets 20%", "Cash 16%"].map((t, i) => (
          <g key={t} transform={`translate(190 ${54 + i * 18})`}>
            <rect width="8" height="8" y="-8" fill={segs[i][1]} />
            <text x="14">{t}</text>
          </g>
        ))}
      </g>
      <text x="190" y="140" fill="#858990" fontSize="8.5" style={T}>SECTOR vs BENCHMARK</text>
      {[[24, 18], [14, 16], [9, 12]].map(([a, b], i) => (
        <g key={i} transform={`translate(190 ${150 + i * 16})`}>
          <rect width="170" height="5" fill="#30343B" />
          <rect width={a * 6} height="5" fill="#A89F8D" />
          <rect x={b * 6} y="-2" width="1.5" height="9" fill="#F0EFEA" />
        </g>
      ))}
    </Frame>
  );
}

export function MiniPreview({ slug }: { slug: ProductSlug }) {
  switch (slug) {
    case "dealmind": return <DealMind />;
    case "quantpilot": return <Quant />;
    case "diligence": return <Diligence />;
    case "signalforge": return <Signal />;
    case "audittrail": return <Audit />;
    case "portfolio": return <Portfolio />;
  }
}
