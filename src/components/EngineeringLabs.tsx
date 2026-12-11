import { useMemo, useState } from "react";
import { cx } from "../util";

type LabKind = "bcs503" | "bcs502" | "bai515a" | "bail504";

// ---------------- BCS503: DFA Presets ----------------
interface DfaPreset {
  id: string;
  name: string;
  description: string;
  start: string;
  accept: string[];
  states: string[];
  transitions: Record<string, Record<"0" | "1", string>>;
}

const DFA_PRESETS: DfaPreset[] = [
  {
    id: "ends-01",
    name: "Strings ending in 01",
    description: "Accepts any binary string whose last two symbols are 01.",
    start: "q0",
    accept: ["q2"],
    states: ["q0", "q1", "q2"],
    transitions: {
      q0: { "0": "q1", "1": "q0" },
      q1: { "0": "q1", "1": "q2" },
      q2: { "0": "q1", "1": "q0" },
    },
  },
  {
    id: "even-01",
    name: "Even 0s and Even 1s",
    description: "Accepts strings with an even count of 0s and even count of 1s.",
    start: "EE",
    accept: ["EE"],
    states: ["EE", "OE", "EO", "OO"],
    transitions: {
      EE: { "0": "OE", "1": "EO" },
      OE: { "0": "EE", "1": "OO" },
      EO: { "0": "OO", "1": "EE" },
      OO: { "0": "EO", "1": "OE" },
    },
  },
  {
    id: "div-3",
    name: "Binary divisible by 3",
    description: "Accepts binary representations whose decimal value mod 3 == 0.",
    start: "r0",
    accept: ["r0"],
    states: ["r0", "r1", "r2"],
    transitions: {
      r0: { "0": "r0", "1": "r1" },
      r1: { "0": "r2", "1": "r0" },
      r2: { "0": "r1", "1": "r2" },
    },
  },
];

// ---------------- BCS502: CRC & IPv4 Subnet Helpers ----------------
function xorStrings(a: string, b: string): string {
  let res = "";
  for (let i = 1; i < b.length; i++) {
    res += a[i] === b[i] ? "0" : "1";
  }
  return res;
}

function computeCrc(
  data: string,
  gen: string,
): {
  valid: boolean;
  padded: string;
  remainder: string;
  codeword: string;
  steps: string[];
} {
  if (!/^[01]+$/.test(data) || !/^1[01]+$/.test(gen) || gen.length < 2) {
    return { valid: false, padded: "", remainder: "", codeword: "", steps: [] };
  }
  const r = gen.length - 1;
  const padded = data + "0".repeat(r);
  let pick = gen.length;
  let tmp = padded.slice(0, pick);
  const steps: string[] = [];

  while (pick < padded.length) {
    if (tmp[0] === "1") {
      const next = xorStrings(tmp, gen) + padded[pick];
      steps.push(`${tmp} ⊕ ${gen} → ${next.slice(0, -1)} (bring down ${padded[pick]})`);
      tmp = next;
    } else {
      const zeros = "0".repeat(pick);
      const next = xorStrings(tmp, zeros) + padded[pick];
      steps.push(`${tmp} ⊕ ${zeros} → ${next.slice(0, -1)} (bring down ${padded[pick]})`);
      tmp = next;
    }
    pick += 1;
  }
  if (tmp[0] === "1") {
    const rem = xorStrings(tmp, gen);
    steps.push(`${tmp} ⊕ ${gen} → remainder ${rem}`);
    tmp = rem;
  } else {
    const rem = xorStrings(tmp, "0".repeat(gen.length));
    steps.push(`${tmp} ⊕ ${"0".repeat(gen.length)} → remainder ${rem}`);
    tmp = rem;
  }
  return { valid: true, padded, remainder: tmp, codeword: data + tmp, steps };
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

function computeSubnet(cidr: string): {
  valid: boolean;
  network?: string;
  broadcast?: string;
  mask?: string;
  firstHost?: string;
  lastHost?: string;
  hosts?: number;
} {
  const m = cidr.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  if (!m) return { valid: false };
  const octets = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  const prefix = Number(m[5]);
  if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) return { valid: false };

  const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const netInt = (ipInt & maskInt) >>> 0;
  const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
  const hosts = prefix >= 31 ? 0 : Math.pow(2, 32 - prefix) - 2;

  return {
    valid: true,
    network: intToIp(netInt),
    broadcast: intToIp(bcastInt),
    mask: intToIp(maskInt),
    firstHost: prefix >= 31 ? intToIp(netInt) : intToIp((netInt + 1) >>> 0),
    lastHost: prefix >= 31 ? intToIp(bcastInt) : intToIp((bcastInt - 1) >>> 0),
    hosts,
  };
}

// ---------------- BAI515A: 6x6 Morphology Helpers ----------------
const CV_PRESETS: Record<string, number[][]> = {
  squareWithNoise: [
    [1, 0, 0, 0, 0, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 1, 1, 0, 1, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 1],
  ],
  brokenBridge: [
    [0, 0, 0, 0, 0, 0],
    [0, 1, 1, 0, 1, 1],
    [0, 1, 1, 0, 1, 1],
    [0, 1, 1, 0, 1, 1],
    [0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0],
  ],
};

function erode(grid: number[][]): number[][] {
  const n = grid.length;
  return grid.map((row, r) =>
    row.map((_, c) => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n || grid[rr][cc] === 0) return 0;
        }
      }
      return 1;
    }),
  );
}

function dilate(grid: number[][]): number[][] {
  const n = grid.length;
  return grid.map((row, r) =>
    row.map((_, c) => {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc] === 1) return 1;
        }
      }
      return 0;
    }),
  );
}

const DV_EXPERIMENTS = [
  "Exp 1: Tableau Workspace, Dimensions, Measures & Marks Card",
  "Exp 2: Connecting Data Sources & Inner/Left/Right/Full Outer Joins",
  "Exp 3: Calculated Fields, Filters & Dynamic Parameters",
  "Exp 4: Dashboard Layout Containers, Storytelling & Action Filters",
  "Exp 5: Power BI Desktop Interface (Ribbon, Canvas, Data & Visuals)",
  "Exp 6: Power Query Editor ETL — Cleaning CSV/Excel Datasets",
  "Exp 7: Building Bar, Line, Pie & KPI Cards in Power BI",
  "Exp 8: Visual, Page & Report-Level Filters + Slicers",
  "Exp 9: Interactive Multi-Page Dashboards",
  "Exp 10: Case Study — HR Employee Attrition Analytics",
  "Exp 11: Case Study — Amazon Prime / Sales / GDP Geo-Maps",
];

export default function EngineeringLabs() {
  const [lab, setLab] = useState<LabKind>("bcs503");

  // BCS503 state
  const [dfaId, setDfaId] = useState(DFA_PRESETS[0].id);
  const [dfaInput, setDfaInput] = useState("10101");

  // BCS502 state
  const [crcData, setCrcData] = useState("1101011011");
  const [crcGen, setCrcGen] = useState("10011");
  const [cidr, setCidr] = useState("192.168.10.42/26");

  // BAI515A state
  const [grid, setGrid] = useState<number[][]>(() => CV_PRESETS.squareWithNoise.map((r) => [...r]));
  const [morphOp, setMorphOp] = useState<"erode" | "dilate" | "open" | "close" | "boundary">("open");

  // BAIL504 state
  const [dvDone, setDvDone] = useState<number[]>([]);

  const dfa = DFA_PRESETS.find((d) => d.id === dfaId) ?? DFA_PRESETS[0];
  const dfaTrace = useMemo(() => {
    const clean = dfaInput.replace(/[^01]/g, "");
    let curr = dfa.start;
    const steps: { idx: number; sym: "0" | "1"; from: string; to: string }[] = [];
    for (let i = 0; i < clean.length; i++) {
      const sym = clean[i] as "0" | "1";
      const next = dfa.transitions[curr][sym];
      steps.push({ idx: i, sym, from: curr, to: next });
      curr = next;
    }
    return { clean, finalState: curr, accepted: dfa.accept.includes(curr), steps };
  }, [dfa, dfaInput]);

  const crcResult = useMemo(() => computeCrc(crcData.trim(), crcGen.trim()), [crcData, crcGen]);
  const subnetResult = useMemo(() => computeSubnet(cidr), [cidr]);

  const cvOutput = useMemo(() => {
    if (morphOp === "erode") return erode(grid);
    if (morphOp === "dilate") return dilate(grid);
    if (morphOp === "open") return dilate(erode(grid));
    if (morphOp === "close") return erode(dilate(grid));
    const er = erode(grid);
    return grid.map((row, r) => row.map((v, c) => (v === 1 && er[r][c] === 0 ? 1 : 0)));
  }, [grid, morphOp]);

  const togglePixel = (r: number, c: number) => {
    setGrid((g) => g.map((row, rr) => (rr === r ? row.map((v, cc) => (cc === c ? (v ? 0 : 1) : v)) : row)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {(
          [
            ["bcs503", "BCS503 · DFA Tracer"],
            ["bcs502", "BCS502 · CRC & Subnetting"],
            ["bai515a", "BAI515A · CV Morphology"],
            ["bail504", "BAIL504 · DV Lab Guide"],
          ] as [LabKind, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setLab(id)}
            className={cx(
              "flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition",
              lab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {lab === "bcs503" && (
        <div className="panel panel-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="label">BCS503 Theory of Computation</div>
              <h3 className="text-lg font-bold text-slate-900">
                Deterministic Finite Automaton (DFA) Simulator
              </h3>
            </div>
            <span
              className={cx(
                "chip font-bold",
                dfaTrace.accepted ? "bg-tutor/10 text-tutor" : "bg-diagnostician/10 text-diagnostician",
              )}
            >
              {dfaTrace.accepted
                ? `ACCEPTED (ended in ${dfaTrace.finalState})`
                : `REJECTED (ended in ${dfaTrace.finalState})`}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Choose Automaton</label>
              <select
                value={dfaId}
                onChange={(e) => setDfaId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                {DFA_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">{dfa.description}</p>
            </div>

            <div>
              <label className="label">Binary Input String (Σ = &#123;0, 1&#125;)</label>
              <input
                value={dfaInput}
                onChange={(e) => setDfaInput(e.target.value.replace(/[^01]/g, ""))}
                placeholder="e.g. 10101"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-brand-500"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                <span>
                  Start: <b>{dfa.start}</b>
                </span>
                <span>·</span>
                <span>
                  Accept: <b>{dfa.accept.join(", ")}</b>
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="label mb-2">Live Transition Trace</div>
            {dfaTrace.steps.length === 0 ? (
              <div className="text-xs text-slate-500">Empty string ε → stays in start state {dfa.start}.</div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip border border-slate-300 bg-white font-mono text-xs font-bold">
                  {dfa.start}
                </span>
                {dfaTrace.steps.map((s) => (
                  <div key={s.idx} className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-brand-600">--{s.sym}→</span>
                    <span
                      className={cx(
                        "chip border font-mono text-xs font-bold",
                        s.idx === dfaTrace.steps.length - 1
                          ? dfaTrace.accepted
                            ? "border-tutor bg-tutor/10 text-tutor"
                            : "border-diagnostician bg-diagnostician/10 text-diagnostician"
                          : "border-slate-300 bg-white text-slate-700",
                      )}
                    >
                      {s.to}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {lab === "bcs502" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* CRC Modulo-2 XOR Lab */}
          <div className="panel panel-pad space-y-3">
            <div>
              <div className="label">BCS502 Module 2</div>
              <h3 className="text-base font-bold text-slate-900">CRC Modulo-2 XOR Calculator</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">Data Bits</label>
                <input
                  value={crcData}
                  onChange={(e) => setCrcData(e.target.value.replace(/[^01]/g, ""))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="label">Generator G(x)</label>
                <input
                  value={crcGen}
                  onChange={(e) => setCrcGen(e.target.value.replace(/[^01]/g, ""))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            {crcResult.valid ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
                <div>
                  Padded Dataword: <b>{crcResult.padded}</b>
                </div>
                <div>
                  CRC Remainder: <b className="text-brand-600">{crcResult.remainder}</b>
                </div>
                <div>
                  Transmitted Codeword: <b className="text-tutor">{crcResult.codeword}</b>
                </div>
                <div className="mt-2 max-h-36 space-y-1 overflow-y-auto border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                  {crcResult.steps.map((st, i) => (
                    <div key={i}>{st}</div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs text-diagnostician">
                Enter binary data and a generator starting with 1 (len ≥ 2).
              </div>
            )}
          </div>

          {/* IPv4 CIDR Subnetter */}
          <div className="panel panel-pad space-y-3">
            <div>
              <div className="label">BCS502 Module 3</div>
              <h3 className="text-base font-bold text-slate-900">IPv4 CIDR Subnet Calculator</h3>
            </div>
            <div>
              <label className="label">IPv4 / Prefix (CIDR)</label>
              <input
                value={cidr}
                onChange={(e) => setCidr(e.target.value)}
                placeholder="192.168.10.42/26"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            {subnetResult.valid ? (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
                <div>
                  <span className="text-slate-400">Network:</span> <b>{subnetResult.network}</b>
                </div>
                <div>
                  <span className="text-slate-400">Broadcast:</span> <b>{subnetResult.broadcast}</b>
                </div>
                <div>
                  <span className="text-slate-400">Mask:</span> <b>{subnetResult.mask}</b>
                </div>
                <div>
                  <span className="text-slate-400">Usable Hosts:</span>{" "}
                  <b className="text-brand-600">{subnetResult.hosts}</b>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Host Range:</span>{" "}
                  <b>
                    {subnetResult.firstHost} – {subnetResult.lastHost}
                  </b>
                </div>
              </div>
            ) : (
              <div className="text-xs text-diagnostician">
                Enter valid IPv4 CIDR notation (e.g. 10.0.5.12/24).
              </div>
            )}
          </div>
        </div>
      )}

      {lab === "bai515a" && (
        <div className="panel panel-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="label">BAI515A Module 5</div>
              <h3 className="text-lg font-bold text-slate-900">
                Interactive Morphological Processing Sandbox (3×3 Structuring Element)
              </h3>
            </div>
            <div className="flex gap-2">
              <button
                className="btn-ghost !px-3 !py-1.5 text-xs"
                onClick={() => setGrid(CV_PRESETS.squareWithNoise.map((r) => [...r]))}
              >
                Preset: Noisy Square
              </button>
              <button
                className="btn-ghost !px-3 !py-1.5 text-xs"
                onClick={() => setGrid(CV_PRESETS.brokenBridge.map((r) => [...r]))}
              >
                Preset: Broken Bridge
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["erode", "Erosion (A ⊖ B)"],
                ["dilate", "Dilation (A ⊕ B)"],
                ["open", "Opening (Erode → Dilate)"],
                ["close", "Closing (Dilate → Erode)"],
                ["boundary", "Boundary (A − (A ⊖ B))"],
              ] as const
            ).map(([op, label]) => (
              <button
                key={op}
                onClick={() => setMorphOp(op)}
                className={cx(
                  "chip border text-xs transition",
                  morphOp === op
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-slate-200 bg-white text-slate-600",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <div className="label mb-2">Input Binary Image (click cells to toggle)</div>
              <div className="inline-grid grid-cols-6 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-2">
                {grid.map((row, r) =>
                  row.map((val, c) => (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => togglePixel(r, c)}
                      className={cx(
                        "h-9 w-9 rounded font-mono text-xs font-bold transition",
                        val ? "bg-brand-600 text-white" : "bg-white text-slate-400",
                      )}
                    >
                      {val}
                    </button>
                  )),
                )}
              </div>
            </div>

            <div>
              <div className="label mb-2">Transformed Output</div>
              <div className="inline-grid grid-cols-6 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-2">
                {cvOutput.map((row, r) =>
                  row.map((val, c) => (
                    <div
                      key={`${r}-${c}`}
                      className={cx(
                        "grid h-9 w-9 place-items-center rounded font-mono text-xs font-bold",
                        val ? "bg-tutor text-white" : "bg-white text-slate-300",
                      )}
                    >
                      {val}
                    </div>
                  )),
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {lab === "bail504" && (
        <div className="panel panel-pad space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="label">BAIL504 · Mrs. Akhila C V</div>
              <h3 className="text-lg font-bold text-slate-900">
                Data Visualization Lab Record Tracker (11 Experiments)
              </h3>
            </div>
            <span className="chip bg-tutor/10 font-bold text-tutor">
              {dvDone.length}/{DV_EXPERIMENTS.length} Ready
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {DV_EXPERIMENTS.map((exp, i) => {
              const checked = dvDone.includes(i);
              return (
                <label
                  key={i}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setDvDone((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))
                    }
                    className="h-4 w-4 accent-tutor"
                  />
                  <span className={checked ? "text-slate-400 line-through" : "text-slate-700"}>{exp}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
