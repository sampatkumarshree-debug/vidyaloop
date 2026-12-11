import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  CourseAttendance,
  CourseMarks,
  CurriculumSubject,
  SemesterGpaEntry,
  SessionMode,
  SpacedReviewItem,
  StudentWorkspace,
  StudyTask,
  TimetableSlot,
} from "../../shared/types";
import { api } from "../api";
import { cx } from "../util";

const TOOLKIT_KEY = "vidyaloop.toolkit.v3";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const DEFAULT_TIMETABLE: Record<string, TimetableSlot[]> = {
  Mon: [
    { id: "m1", time: "09:00–10:00", courseCode: "BCS501", kind: "Theory" },
    { id: "m2", time: "10:00–11:00", courseCode: "BCS502", kind: "Theory" },
    { id: "m3", time: "11:15–12:15", courseCode: "BCS503", kind: "Theory" },
    { id: "m4", time: "14:00–16:30", courseCode: "BAIL504", kind: "Lab" },
  ],
  Tue: [
    { id: "tu1", time: "09:00–10:00", courseCode: "BAI515A", kind: "Theory" },
    { id: "tu2", time: "10:00–11:00", courseCode: "BRMK557", kind: "Theory" },
    { id: "tu3", time: "11:15–12:15", courseCode: "BCS502", kind: "Theory" },
    { id: "tu4", time: "14:00–16:00", courseCode: "BAI586", kind: "Project" },
  ],
  Wed: [
    { id: "w1", time: "09:00–10:00", courseCode: "BCS503", kind: "Theory" },
    { id: "w2", time: "10:00–11:00", courseCode: "BCS501", kind: "Theory" },
    { id: "w3", time: "11:15–12:15", courseCode: "BAI515A", kind: "Theory" },
    { id: "w4", time: "14:00–16:30", courseCode: "BCS502", kind: "Lab" },
  ],
  Thu: [
    { id: "th1", time: "09:00–10:00", courseCode: "BRMK557", kind: "Theory" },
    { id: "th2", time: "10:00–11:00", courseCode: "BCS508", kind: "Theory" },
    { id: "th3", time: "11:15–12:15", courseCode: "BCS501", kind: "Theory" },
    { id: "th4", time: "14:00–16:00", courseCode: "BAI586", kind: "Project" },
  ],
  Fri: [
    { id: "f1", time: "09:00–10:00", courseCode: "BCS502", kind: "Theory" },
    { id: "f2", time: "10:00–11:00", courseCode: "BCS503", kind: "Theory" },
    { id: "f3", time: "11:15–12:15", courseCode: "BAI515A", kind: "Theory" },
    { id: "f4", time: "14:00–15:00", courseCode: "BRMK557", kind: "Theory" },
  ],
  Sat: [
    { id: "s1", time: "09:00–10:00", courseCode: "BCS508", kind: "Theory" },
    { id: "s2", time: "10:00–12:00", courseCode: "BAI586", kind: "Project" },
  ],
};

const DEFAULT_PREV_SEMPAS: SemesterGpaEntry[] = [
  { sem: 1, credits: 20, sgpa: 8.4 },
  { sem: 2, credits: 20, sgpa: 8.6 },
  { sem: 3, credits: 20, sgpa: 8.5 },
  { sem: 4, credits: 20, sgpa: 8.8 },
];

const VTU_FLASHCARDS: { id: string; code: string; front: string; back: string }[] = [
  {
    id: "fc1",
    code: "BCS501",
    front: "McCall's 3 Software Quality Factor Categories",
    back: "Product Operation (correctness, reliability, efficiency, integrity, usability), Product Revision (maintainability, flexibility, testability), Product Transition (portability, reusability, interoperability).",
  },
  {
    id: "fc2",
    code: "BCS501",
    front: "Why does Agile flatten the Cost-of-Change curve?",
    back: "Short iterations, automated TDD tests, and continuous refactoring catch defects early before dependent modules are built.",
  },
  {
    id: "fc3",
    code: "BCS502",
    front: "RIP vs OSPF vs BGP Routing Algorithms",
    back: "RIP = Distance Vector (Bellman-Ford, max 15 hops); OSPF = Link State (Dijkstra SPF within an AS); BGP = Path Vector (inter-AS routing).",
  },
  {
    id: "fc4",
    code: "BCS502",
    front: "What does a zero remainder in CRC mean?",
    back: "Using modulo-2 (bitwise XOR) division by G(x) at the receiver, a remainder of all zeros indicates no detectable transmission error.",
  },
  {
    id: "fc5",
    code: "BCS503",
    front: "What can the Pumping Lemma prove (and NOT prove)?",
    back: "It can ONLY prove a language is NOT regular (or NOT context-free) by contradiction. It can NEVER prove a language IS regular.",
  },
  {
    id: "fc6",
    code: "BCS503",
    front: "Allowed productions in Chomsky Normal Form (CNF)",
    back: "Every non-start production must be of the form A → BC (two non-terminals) or A → a (single terminal).",
  },
  {
    id: "fc7",
    code: "BAIL504",
    front: "Tableau: Dimensions vs Measures",
    back: "Dimensions are categorical/discrete fields (blue pills) used to slice views; Measures are quantitative fields (green pills) automatically aggregated (SUM, AVG).",
  },
  {
    id: "fc8",
    code: "BAIL504",
    front: "Power BI Filter Scopes",
    back: "Visual-level (one chart), Page-level (all visuals on one tab), and Report-level (every page in the report).",
  },
  {
    id: "fc9",
    code: "BAI515A",
    front: "Morphological Opening vs Closing",
    back: "Opening = Erosion then Dilation (removes small bright noise/speckles); Closing = Dilation then Erosion (fills tiny dark holes and gaps).",
  },
  {
    id: "fc10",
    code: "BAI515A",
    front: "Why use HSI instead of RGB for image enhancement?",
    back: "HSI decouples Intensity (I) from Hue (H) and Saturation (S), so brightness/contrast adjustment preserves true colors.",
  },
  {
    id: "fc11",
    code: "BAI586",
    front: "VTU BAI586 Mini Project CIE Split",
    back: "100% CIE (no SEE): Report 50% (uniform across batch), Presentation 25% (individual), and Viva Voce 25% (individual).",
  },
  {
    id: "fc12",
    code: "BRMK557",
    front: "What is FFP in Engineering Research Ethics?",
    back: "Fabrication (inventing data), Falsification (manipulating results), and Plagiarism (copying without attribution).",
  },
  {
    id: "fc13",
    code: "BRMK557",
    front: "3 Criteria for Patentability + Turmeric Case",
    back: "Novelty, Inventive Step (Non-obviousness), and Industrial Applicability. CSIR overturned the US Turmeric patent using documented Sanskrit prior art.",
  },
  {
    id: "fc14",
    code: "BCS508",
    front: "E-Waste Rules 2022: What is EPR & key toxic metals?",
    back: "Extended Producer Responsibility (EPR) mandates manufacturers collect/recycle e-waste safely to prevent Lead, Mercury, Cadmium, and PCB leaching.",
  },
];

function buildDefaultWorkspace(subjects: CurriculumSubject[]): StudentWorkspace {
  const attendance: Record<string, CourseAttendance> = {};
  const marks: Record<string, CourseMarks> = {};
  for (const s of subjects) {
    const code = s.code ?? s.id.toUpperCase();
    attendance[code] = { attended: 18, total: 20 };
    marks[code] =
      s.courseType === "PROJ"
        ? { cie1: 23, cie2: 24, assignment: 0, see: 0 }
        : { cie1: 20, cie2: 21, assignment: 8, see: 74 };
  }
  return {
    completedModules: [],
    tasks: [
      {
        id: "t1",
        courseCode: "BCS503",
        tag: "CIE Prep",
        text: "Practice Pumping Lemma & DFA minimization examples",
        done: false,
      },
      {
        id: "t2",
        courseCode: "BCS502",
        tag: "Revision",
        text: "Trace CRC XOR division and OSPF vs RIP routing",
        done: false,
      },
      {
        id: "t3",
        courseCode: "BAIL504",
        tag: "Lab Record",
        text: "Export Power BI HR attrition dashboard screenshots",
        done: false,
      },
      {
        id: "t4",
        courseCode: "BAI586",
        tag: "Mini Project",
        text: "Finalize SRS & Architecture DFD for Mr. Sandeep Telkar",
        done: false,
      },
    ],
    attendance,
    marks,
    pomodorosDone: 0,
    reviews: {},
    prevSempas: DEFAULT_PREV_SEMPAS,
    timetable: DEFAULT_TIMETABLE,
    updatedAt: 0,
  };
}

const VTU_CHEATSHEET: { code: string; title: string; highlights: string[]; vivaTip: string }[] = [
  {
    code: "BCS501",
    title: "SE & Project Management",
    highlights: [
      "Process Models: Waterfall (fixed scope), Incremental, Spiral (risk-driven)",
      "Agile/XP: Pair programming, TDD, refactoring, flat cost-of-change curve",
      "COCOMO Effort: E = a(KLOC)^b person-months · McCall: Operation / Revision / Transition",
    ],
    vivaTip: "Know how Function Points differ from LOC and why Agile still plans every sprint.",
  },
  {
    code: "BCS502",
    title: "Computer Networks",
    highlights: [
      "PDUs: Application (Message) → Transport (Segment) → Network (Datagram) → DLL (Frame)",
      "CRC uses modulo-2 XOR (no carries); CSMA/CD (wired) vs CSMA/CA (wireless)",
      "Routing: RIP (Distance Vector/Bellman-Ford), OSPF (Link State/Dijkstra), BGP (Path Vector)",
    ],
    vivaTip: "Be ready to draw the TCP 3-way handshake (SYN, SYN-ACK, ACK) and congestion slow-start.",
  },
  {
    code: "BCS503",
    title: "Theory of Computation",
    highlights: [
      "DFA ≡ NFA ≡ ε-NFA ≡ Regular Expressions (all recognize Regular Languages)",
      "Pumping Lemma proves a language is NOT regular (choose string w, show xy^i z ∉ L)",
      "CNF rules: A → BC or A → a · PDA uses LIFO stack · Halting Problem is undecidable",
    ],
    vivaTip: "Never claim Pumping Lemma proves regularity — it only proves non-regularity by contradiction.",
  },
  {
    code: "BAIL504",
    title: "Data Visualization Lab",
    highlights: [
      "Tableau: Dimensions (discrete/blue) vs Measures (aggregated/green), Inner/Left/Right/Full Joins",
      "Power BI: Power Query Editor (ETL cleaning) before building Visual/Page/Report filters",
      "Case Studies: HR Attrition KPIs (count, attrition %, active) & Amazon/GDP Geo-maps",
    ],
    vivaTip: "Explain the difference between Visual-level, Page-level, and Report-level filters + Slicers.",
  },
  {
    code: "BAI515A",
    title: "Computer Vision",
    highlights: [
      "Spatial convolution ↔ Fourier multiplication (Convolution Theorem)",
      "Periodic noise removal via frequency notch filter · HSI decouples Intensity from Hue",
      "Morphology: Opening = Erode→Dilate (noise removal); Closing = Dilate→Erode (fill holes)",
    ],
    vivaTip: "Know why histogram equalization is done on Intensity (I) in HSI rather than RGB channels.",
  },
  {
    code: "BAI586",
    title: "Mini Project (CIE Only)",
    highlights: [
      "Evaluation split: Report (50%), Presentation (25%), Individual Viva (25%)",
      "7-Chapter VTU Report: Intro, Lit Survey, SRS, Design (DFD/UML), Impl, Results, Conclusion",
      "Metrics: Accuracy, Precision, Recall, F1-score & Confusion Matrix",
    ],
    vivaTip: "Be prepared to walk through and modify your preprocessing/training script live.",
  },
  {
    code: "BRMK557",
    title: "Research Methodology & IPR",
    highlights: [
      "Misconduct = FFP (Fabrication, Falsification, Plagiarism) · IEEE/APA Citations",
      "Patent criteria: Novelty, Inventive Step, Industrial Applicability (20-year term)",
      "Landmarks: Basmati, Turmeric (CSIR prior-art win), Neem, Apple vs Samsung (Design)",
    ],
    vivaTip: "Remember: Patents protect technical inventions; Copyright protects expression (code/text).",
  },
  {
    code: "BCS508",
    title: "EVS & E-Waste Management",
    highlights: [
      "17 UN SDGs · Fluoride excess → Dental/Skeletal Fluorosis · Renewable Hydrogen/Solar/Wind",
      "Acts: Water Act (1974), Air Act (1981), Environment Protection Act (1986)",
      "E-Waste Rules 2022: Extended Producer Responsibility (EPR), hazards of Pb, Hg, Cd, PCBs",
    ],
    vivaTip: "Distinguish SWM Rules (2016) from E-Waste Rules (2022) and state EPR responsibilities.",
  },
];

function vtuGradePoint(total100: number): { letter: string; gp: number } {
  if (total100 >= 90) return { letter: "O", gp: 10 };
  if (total100 >= 80) return { letter: "A+", gp: 9 };
  if (total100 >= 70) return { letter: "A", gp: 8 };
  if (total100 >= 60) return { letter: "B+", gp: 7 };
  if (total100 >= 55) return { letter: "B", gp: 6 };
  if (total100 >= 50) return { letter: "C", gp: 5 };
  if (total100 >= 40) return { letter: "P", gp: 4 };
  return { letter: "F", gp: 0 };
}

function loadLocalWorkspace(subjects: CurriculumSubject[]): StudentWorkspace {
  const base = buildDefaultWorkspace(subjects);
  try {
    const raw = localStorage.getItem(TOOLKIT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudentWorkspace>;
      return {
        completedModules: Array.isArray(parsed.completedModules)
          ? parsed.completedModules
          : base.completedModules,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : base.tasks,
        attendance: parsed.attendance ?? base.attendance,
        marks: parsed.marks ?? base.marks,
        pomodorosDone: typeof parsed.pomodorosDone === "number" ? parsed.pomodorosDone : 0,
        reviews: parsed.reviews ?? {},
        prevSempas: parsed.prevSempas ?? base.prevSempas,
        timetable: parsed.timetable ?? base.timetable,
        updatedAt: parsed.updatedAt ?? Date.now(),
      };
    }
  } catch {
    /* ignore */
  }
  return base;
}

function attendanceAdvice(
  attended: number,
  total: number,
): { pct: number; note: string; status: "safe" | "warn" | "risk" } {
  if (total === 0) return { pct: 100, note: "No classes logged yet", status: "safe" };
  const pct = Math.round((attended / total) * 100);
  if (pct >= 85) {
    const canMiss = Math.floor(attended / 0.85 - total);
    return {
      pct,
      note: canMiss > 0 ? `Safe: can miss ${canMiss} class(es) and stay ≥85%` : "Right on 85% threshold",
      status: "safe",
    };
  }
  const need85 = Math.max(0, Math.ceil((0.85 * total - attended) / 0.15));
  if (pct >= 75) {
    return { pct, note: `Attend next ${need85} class(es) to restore 85%`, status: "warn" };
  }
  const need75 = Math.max(0, Math.ceil((0.75 * total - attended) / 0.25));
  return { pct, note: `Below 75% condonation! Need ${need75} consecutive`, status: "risk" };
}

function todayDayKey(): string {
  const map = ["Mon", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return map[new Date().getDay()] ?? "Mon";
}

type ToolSubTab = "planner" | "timetable" | "attendance" | "flashcards" | "syllabus" | "sgpa" | "cheatsheet";

export default function EngineeringToolkit({
  subjects,
  hasAccount,
  onPracticeModule,
}: {
  subjects: CurriculumSubject[];
  hasAccount: boolean;
  onPracticeModule: (
    subject: CurriculumSubject,
    categoryId: string,
    categoryName: string,
    mode: SessionMode,
  ) => void;
}) {
  const [store, setRawStore] = useState<StudentWorkspace>(() => loadLocalWorkspace(subjects));
  const shouldSyncRef = useRef(false);
  const setStore: typeof setRawStore = useCallback((action) => {
    shouldSyncRef.current = true;
    setRawStore((prev) => {
      const next = typeof action === "function" ? action(prev) : action;
      return { ...next, updatedAt: Date.now() };
    });
  }, []);
  const [subTab, setSubTab] = useState<ToolSubTab>("planner");
  const [dueReviews, setDueReviews] = useState<SpacedReviewItem[]>([]);
  const [synced, setSynced] = useState(false);

  // Task form state
  const [taskText, setTaskText] = useState("");
  const [taskCourse, setTaskCourse] = useState(subjects[0]?.code ?? "BCS501");
  const [taskTag, setTaskTag] = useState<StudyTask["tag"]>("CIE Prep");

  // Timetable state
  const [selectedDay, setSelectedDay] = useState<string>(() => todayDayKey());
  const [slotTime, setSlotTime] = useState("15:00–16:00");
  const [slotCourse, setSlotCourse] = useState(subjects[0]?.code ?? "BCS501");
  const [slotKind, setSlotKind] = useState<TimetableSlot["kind"]>("Theory");

  // Flashcards state
  const [cardCourse, setCardCourse] = useState("ALL");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCards, setKnownCards] = useState<string[]>([]);

  // Pomodoro timer state
  const [focusMins, setFocusMins] = useState<25 | 50>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!hasAccount) return;
    api
      .getWorkspace()
      .then((r) => {
        setRawStore((prev) => {
          if ((prev.updatedAt ?? 0) > (r.workspace.updatedAt ?? 0)) {
            // Preserve newer local edit and push it to server
            shouldSyncRef.current = true;
            return prev;
          }
          return {
            ...prev,
            ...r.workspace,
            prevSempas: r.workspace.prevSempas ?? prev.prevSempas ?? DEFAULT_PREV_SEMPAS,
            timetable: r.workspace.timetable ?? prev.timetable ?? DEFAULT_TIMETABLE,
          };
        });
        setSynced(true);
      })
      .catch(() => undefined);
    api
      .getDueReviews()
      .then((r) => setDueReviews(r.due))
      .catch(() => undefined);
  }, [hasAccount]);

  useEffect(() => {
    try {
      localStorage.setItem(TOOLKIT_KEY, JSON.stringify(store));
    } catch {
      /* ignore */
    }
    if (!hasAccount || !shouldSyncRef.current) return;
    shouldSyncRef.current = false;
    const t = window.setTimeout(() => {
      api
        .saveWorkspace(store)
        .then(() => setSynced(true))
        .catch(() => undefined);
    }, 150);
    return () => window.clearTimeout(t);
  }, [store, hasAccount]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setStore((s) => ({ ...s, pomodorosDone: s.pomodorosDone + 1 }));
          return focusMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusMins, setStore]);

  const allModulesCount = useMemo(
    () => subjects.reduce((sum, s) => sum + s.categories.length, 0),
    [subjects],
  );
  const completedCount = store.completedModules.length;
  const readinessPct = allModulesCount ? Math.round((completedCount / allModulesCount) * 100) : 0;

  const sgpaStats = useMemo(() => {
    let totalCredits = 0;
    let weightedPoints = 0;
    const rows = subjects.map((s) => {
      const code = s.code ?? s.id.toUpperCase();
      const credits = s.credits ?? 3;
      const m = store.marks[code] ?? { cie1: 20, cie2: 20, assignment: 8, see: 70 };
      const isCieOnly = s.courseType === "PROJ";
      const cieTotal = Math.min(50, Math.round(((m.cie1 + m.cie2) / 50) * 40 + m.assignment));
      const total = isCieOnly ? Math.min(100, cieTotal * 2) : Math.min(100, cieTotal + Math.round(m.see / 2));
      const { letter, gp } = vtuGradePoint(total);
      const passed = isCieOnly ? cieTotal >= 20 : cieTotal >= 20 && m.see >= 35 && total >= 40;
      totalCredits += credits;
      weightedPoints += credits * (passed ? gp : 0);
      return {
        code,
        name: s.name,
        credits,
        m,
        cieTotal,
        total,
        letter,
        gp: passed ? gp : 0,
        passed,
        isCieOnly,
      };
    });
    const sgpa = totalCredits > 0 ? weightedPoints / totalCredits : 0;
    const vtuPct = Math.max(0, (sgpa - 0.75) * 10);

    const prev = store.prevSempas ?? DEFAULT_PREV_SEMPAS;
    const cumCredits = totalCredits + prev.reduce((s, e) => s + e.credits, 0);
    const cumPoints = weightedPoints + prev.reduce((s, e) => s + e.credits * e.sgpa, 0);
    const cgpa = cumCredits > 0 ? cumPoints / cumCredits : 0;
    const cgpaPct = Math.max(0, (cgpa - 0.75) * 10);

    return { rows, totalCredits, sgpa, vtuPct, cgpa, cgpaPct, prev };
  }, [subjects, store.marks, store.prevSempas]);

  const filteredCards = useMemo(
    () => (cardCourse === "ALL" ? VTU_FLASHCARDS : VTU_FLASHCARDS.filter((c) => c.code === cardCourse)),
    [cardCourse],
  );
  const currentCard = filteredCards[cardIdx % Math.max(1, filteredCards.length)] ?? VTU_FLASHCARDS[0];

  const toggleModule = (key: string) => {
    setStore((s) => ({
      ...s,
      completedModules: s.completedModules.includes(key)
        ? s.completedModules.filter((k) => k !== key)
        : [...s.completedModules, key],
    }));
  };

  const addTask = () => {
    const clean = taskText.trim();
    if (!clean) return;
    setStore((s) => ({
      ...s,
      tasks: [
        { id: `${Date.now()}`, courseCode: taskCourse, tag: taskTag, text: clean, done: false },
        ...s.tasks,
      ],
    }));
    setTaskText("");
  };

  const toggleTask = (id: string) => {
    setStore((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));
  };

  const removeTask = (id: string) => {
    setStore((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  };

  const bumpAttendance = (code: string, present: boolean) => {
    setStore((s) => {
      const cur = s.attendance[code] ?? { attended: 0, total: 0 };
      return {
        ...s,
        attendance: {
          ...s.attendance,
          [code]: { attended: cur.attended + (present ? 1 : 0), total: cur.total + 1 },
        },
      };
    });
  };

  const updateMark = (code: string, field: keyof CourseMarks, val: number) => {
    const max = field === "see" ? 100 : 25;
    const clamped = Math.max(0, Math.min(max, Number.isFinite(val) ? val : 0));
    setStore((s) => ({
      ...s,
      marks: {
        ...s.marks,
        [code]: { ...(s.marks[code] ?? { cie1: 20, cie2: 20, assignment: 8, see: 70 }), [field]: clamped },
      },
    }));
  };

  const updatePrevSem = (sem: number, field: "sgpa" | "credits", val: number) => {
    const clamped = field === "sgpa" ? Math.max(0, Math.min(10, val)) : Math.max(1, Math.min(40, val));
    setStore((s) => ({
      ...s,
      prevSempas: (s.prevSempas ?? DEFAULT_PREV_SEMPAS).map((e) =>
        e.sem === sem ? { ...e, [field]: Number.isFinite(clamped) ? clamped : e[field] } : e,
      ),
    }));
  };

  const addTimetableSlot = () => {
    if (!slotTime.trim()) return;
    setStore((s) => {
      const tt = { ...(s.timetable ?? DEFAULT_TIMETABLE) };
      const list = tt[selectedDay] ?? [];
      tt[selectedDay] = [
        ...list,
        { id: `${Date.now()}`, time: slotTime.trim(), courseCode: slotCourse, kind: slotKind },
      ];
      return { ...s, timetable: tt };
    });
  };

  const removeTimetableSlot = (day: string, id: string) => {
    setStore((s) => {
      const tt = { ...(s.timetable ?? DEFAULT_TIMETABLE) };
      tt[day] = (tt[day] ?? []).filter((slot) => slot.id !== id);
      return { ...s, timetable: tt };
    });
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const timetable = store.timetable ?? DEFAULT_TIMETABLE;
  const daySlots = timetable[selectedDay] ?? [];
  const instructorByCode = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of subjects) {
      if (s.code && s.instructor) map[s.code] = s.instructor;
    }
    return map;
  }, [subjects]);

  return (
    <div className="space-y-5">
      {dueReviews.length > 0 && (
        <div className="panel panel-pad border-assessor/30 bg-assessor/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="label !text-assessor">SM-2 Spaced Repetition · Due Today</div>
              <p className="mt-0.5 text-xs text-slate-700">
                {dueReviews.length} module(s) scheduled for revision before CIEs to prevent memory decay.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {dueReviews.slice(0, 3).map((d) => (
                <span
                  key={d.moduleKey}
                  className="chip border border-assessor/40 bg-white text-xs font-semibold text-slate-800"
                >
                  {d.courseCode} · {Math.round(d.mastery * 100)}% mastery
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              ["planner", "Daily Planner & Focus"],
              ["timetable", "Timetable & Today"],
              ["attendance", "Attendance (85% Rule)"],
              ["flashcards", "Rapid Flashcards"],
              ["syllabus", `Syllabus (${readinessPct}%)`],
              ["sgpa", `SGPA ${sgpaStats.sgpa.toFixed(2)} · CGPA ${sgpaStats.cgpa.toFixed(2)}`],
              ["cheatsheet", "CIE / Viva Cheat Sheet"],
            ] as [ToolSubTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSubTab(id)}
              className={cx(
                "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition",
                subTab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {hasAccount && (
          <span className="chip border border-slate-200 bg-white text-[11px] text-slate-500">
            <span className={cx("h-1.5 w-1.5 rounded-full", synced ? "bg-tutor" : "bg-assessor")} />
            {synced ? "Synced to VTU Account" : "Syncing…"}
          </span>
        )}
      </div>

      {subTab === "planner" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="panel panel-pad lg:col-span-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label">Study Focus Timer</span>
              <span className="chip bg-brand-50 text-[10px] text-brand-700">
                {store.pomodorosDone} sessions done
              </span>
            </div>

            <div className="my-4 rounded-xl border border-slate-200 bg-slate-50 py-6 text-center">
              <div className="font-mono text-4xl font-extrabold tracking-tight text-slate-900">
                {mm}:{ss}
              </div>
              <div className="mt-1 text-xs text-slate-500">Studying: {taskCourse}</div>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2">
              {([25, 50] as const).map((m) => (
                <button
                  key={m}
                  disabled={timerRunning}
                  onClick={() => {
                    setFocusMins(m);
                    setSecondsLeft(m * 60);
                  }}
                  className={cx(
                    "rounded-lg border py-1.5 text-xs font-semibold transition",
                    focusMins === m
                      ? "border-brand-400 bg-brand-50 text-brand-700"
                      : "border-slate-200 text-slate-600",
                  )}
                >
                  {m} min {m === 25 ? "Sprint" : "Deep Work"}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button className="btn-primary flex-1" onClick={() => setTimerRunning((r) => !r)}>
                {timerRunning ? "Pause" : "Start Focus"}
              </button>
              <button
                className="btn-ghost !px-3"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(focusMins * 60);
                }}
              >
                Reset
              </button>
            </div>
          </div>

          <div className="panel panel-pad lg:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <span className="label">Daily Academic Tasks</span>
              <span className="text-xs text-slate-400">
                {store.tasks.filter((t) => t.done).length}/{store.tasks.length} completed
              </span>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={taskCourse}
                onChange={(e) => setTaskCourse(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.code ?? s.id}>
                    {s.code ?? s.id}
                  </option>
                ))}
              </select>
              <select
                value={taskTag}
                onChange={(e) => setTaskTag(e.target.value as StudyTask["tag"])}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
              >
                {(["CIE Prep", "Lab Record", "Assignment", "Mini Project", "Revision"] as const).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="Add study task, lab work, or CIE target…"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button className="btn-primary !px-4" onClick={addTask} disabled={!taskText.trim()}>
                Add
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {store.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => toggleTask(t.id)}
                      className="h-4 w-4 rounded accent-brand-600"
                    />
                    <span className="chip shrink-0 bg-slate-100 !py-0.5 font-mono text-[10px] text-slate-700">
                      {t.courseCode}
                    </span>
                    <span className="chip shrink-0 bg-brand-50 !py-0.5 text-[10px] text-brand-700">
                      {t.tag}
                    </span>
                    <span
                      className={cx(
                        "truncate text-sm",
                        t.done ? "text-slate-400 line-through" : "text-slate-800",
                      )}
                    >
                      {t.text}
                    </span>
                  </label>
                  <button
                    onClick={() => removeTask(t.id)}
                    className="text-xs text-slate-400 hover:text-diagnostician"
                    title="Delete task"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === "timetable" && (
        <div className="panel panel-pad space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="label">VTU 5th Sem AIML Schedule</div>
              <h3 className="text-lg font-bold text-slate-900">Weekly Timetable &amp; Quick Attendance</h3>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {DAYS.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={cx(
                    "rounded-lg px-3 py-1 text-xs font-semibold transition",
                    selectedDay === d
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  {d}
                  {d === todayDayKey() ? " •" : ""}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {daySlots.map((slot) => {
              const att = store.attendance[slot.courseCode] ?? { attended: 0, total: 0 };
              const pct = att.total ? Math.round((att.attended / att.total) * 100) : 100;
              return (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs font-bold text-slate-500">{slot.time}</span>
                    <span className="chip bg-slate-900 font-mono text-[11px] font-bold text-white">
                      {slot.courseCode}
                    </span>
                    <span className="chip bg-brand-50 text-[10px] font-semibold text-brand-700">
                      {slot.kind}
                    </span>
                    <span className="text-xs text-slate-600">
                      {instructorByCode[slot.courseCode] ?? "VTU Faculty"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={cx(
                        "chip text-[11px] font-bold",
                        pct >= 85 ? "bg-tutor/10 text-tutor" : "bg-assessor/10 text-assessor",
                      )}
                    >
                      {pct}% ({att.attended}/{att.total})
                    </span>
                    <button
                      onClick={() => bumpAttendance(slot.courseCode, true)}
                      className="rounded-lg border border-tutor/40 bg-tutor/5 px-2.5 py-1 text-xs font-semibold text-tutor hover:bg-tutor/10"
                    >
                      + Present
                    </button>
                    <button
                      onClick={() => bumpAttendance(slot.courseCode, false)}
                      className="rounded-lg border border-diagnostician/40 bg-diagnostician/5 px-2.5 py-1 text-xs font-semibold text-diagnostician hover:bg-diagnostician/10"
                    >
                      + Absent
                    </button>
                    <button
                      onClick={() => removeTimetableSlot(selectedDay, slot.id)}
                      className="px-1 text-xs text-slate-400 hover:text-diagnostician"
                      title="Remove class slot"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
            {daySlots.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-400">
                No classes scheduled for {selectedDay}. Add one below!
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            <input
              value={slotTime}
              onChange={(e) => setSlotTime(e.target.value)}
              placeholder="09:00–10:00"
              className="w-32 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
            />
            <select
              value={slotCourse}
              onChange={(e) => setSlotCourse(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.code ?? s.id}>
                  {s.code ?? s.id}
                </option>
              ))}
            </select>
            <select
              value={slotKind}
              onChange={(e) => setSlotKind(e.target.value as TimetableSlot["kind"])}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="Theory">Theory</option>
              <option value="Lab">Lab</option>
              <option value="Project">Project</option>
            </select>
            <button onClick={addTimetableSlot} className="btn-primary !px-4 !py-2 text-xs">
              + Add Class to {selectedDay}
            </button>
          </div>
        </div>
      )}

      {subTab === "attendance" && (
        <div className="grid gap-3 md:grid-cols-2">
          {subjects.map((s) => {
            const code = s.code ?? s.id.toUpperCase();
            const att = store.attendance[code] ?? { attended: 0, total: 0 };
            const adv = attendanceAdvice(att.attended, att.total);
            return (
              <div
                key={s.id}
                className="panel panel-pad space-y-3"
                style={{ borderTopColor: s.color, borderTopWidth: 3 }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="chip bg-slate-900 !py-0.5 font-mono text-[10px] text-white">
                        {code}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{s.name}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Attended <b>{att.attended}</b> / <b>{att.total}</b> classes
                    </div>
                  </div>
                  <span
                    className={cx(
                      "chip font-extrabold",
                      adv.status === "safe"
                        ? "bg-tutor/10 text-tutor"
                        : adv.status === "warn"
                          ? "bg-assessor/10 text-assessor"
                          : "bg-diagnostician/10 text-diagnostician",
                    )}
                  >
                    {adv.pct}%
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cx(
                      "h-full rounded-full transition-all",
                      adv.status === "safe"
                        ? "bg-tutor"
                        : adv.status === "warn"
                          ? "bg-assessor"
                          : "bg-diagnostician",
                    )}
                    style={{ width: `${Math.min(100, adv.pct)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-600">{adv.note}</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => bumpAttendance(code, true)}
                      className="rounded-lg border border-tutor/40 bg-tutor/5 px-2.5 py-1 text-xs font-semibold text-tutor hover:bg-tutor/10"
                    >
                      + Present
                    </button>
                    <button
                      onClick={() => bumpAttendance(code, false)}
                      className="rounded-lg border border-diagnostician/40 bg-diagnostician/5 px-2.5 py-1 text-xs font-semibold text-diagnostician hover:bg-diagnostician/10"
                    >
                      + Absent
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === "flashcards" && (
        <div className="panel panel-pad mx-auto max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="label">Rapid CIE &amp; Bus-Ride Revision</div>
              <h3 className="text-lg font-bold text-slate-900">
                VTU Rapid Flashcards ({knownCards.length}/{VTU_FLASHCARDS.length} mastered)
              </h3>
            </div>
            <select
              value={cardCourse}
              onChange={(e) => {
                setCardCourse(e.target.value);
                setCardIdx(0);
                setFlipped(false);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="ALL">All 8 VTU Courses</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.code ?? s.id}>
                  {s.code ?? s.id}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={cx(
              "flex min-h-[190px] w-full flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition",
              flipped
                ? "border-tutor/50 bg-tutor/5"
                : "border-brand-200 bg-gradient-to-br from-white to-brand-50/40 hover:border-brand-400",
            )}
          >
            <span className="chip mb-3 bg-slate-900 font-mono text-[10px] font-bold text-white">
              {currentCard.code} · {flipped ? "ANSWER" : "QUESTION (CLICK TO FLIP)"}
            </span>
            <p
              className={cx(
                "max-w-lg leading-relaxed",
                flipped ? "text-sm text-slate-700" : "text-lg font-bold text-slate-900",
              )}
            >
              {flipped ? currentCard.back : currentCard.front}
            </p>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              className="btn-ghost !px-3 !py-2 text-xs"
              onClick={() => {
                setCardIdx((i) => (i - 1 + filteredCards.length) % filteredCards.length);
                setFlipped(false);
              }}
            >
              ← Prev
            </button>
            <div className="flex gap-2">
              <button
                className="btn-ghost !border-tutor/40 !text-tutor !px-4 !py-2 text-xs"
                onClick={() => {
                  if (!knownCards.includes(currentCard.id)) setKnownCards((k) => [...k, currentCard.id]);
                  setCardIdx((i) => (i + 1) % filteredCards.length);
                  setFlipped(false);
                }}
              >
                Got it ✓
              </button>
              <button
                className="btn-primary !px-4 !py-2 text-xs"
                onClick={() => {
                  setCardIdx((i) => (i + 1) % filteredCards.length);
                  setFlipped(false);
                }}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === "syllabus" && (
        <div className="space-y-4">
          <div className="panel panel-pad">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="label">VTU 5th Sem AIML Syllabus Readiness</div>
                <p className="mt-1 text-sm text-slate-600">
                  {completedCount} of {allModulesCount} modules &amp; lab phases revised ({readinessPct}%)
                </p>
              </div>
              <span className="text-2xl font-extrabold text-brand-600">{readinessPct}%</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-tutor transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {subjects.map((s) => {
              const doneInCourse = s.categories.filter((c) =>
                store.completedModules.includes(`${s.id}:${c.id}`),
              ).length;
              return (
                <div
                  key={s.id}
                  className="panel panel-pad"
                  style={{ borderTopColor: s.color, borderTopWidth: 3 }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        {s.code && (
                          <span className="chip bg-slate-900 !py-0.5 font-mono text-[10px] text-white">
                            {s.code}
                          </span>
                        )}
                        {s.courseType && (
                          <span className="chip bg-slate-100 !py-0.5 text-[10px] text-slate-600">
                            {s.courseType}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-900">{s.name}</h3>
                      {s.instructor && <div className="text-[11px] text-slate-400">{s.instructor}</div>}
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      {doneInCourse}/{s.categories.length}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {s.categories.map((c) => {
                      const key = `${s.id}:${c.id}`;
                      const checked = store.completedModules.includes(key);
                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                        >
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleModule(key)}
                              className="h-3.5 w-3.5 rounded accent-tutor"
                            />
                            <span
                              className={cx(
                                "truncate text-xs",
                                checked ? "text-slate-400 line-through" : "text-slate-700",
                              )}
                            >
                              {c.name}
                            </span>
                          </label>
                          <button
                            onClick={() => onPracticeModule(s, c.id, c.name, "interactive")}
                            className="shrink-0 text-[11px] font-semibold text-brand-600 hover:underline"
                          >
                            Practice →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === "sgpa" && (
        <div className="space-y-4">
          <div className="panel panel-pad space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="label">VTU 2022 Scheme · CIE-1, CIE-2, Assignment &amp; SEE Estimator</div>
                <p className="mt-1 text-xs text-slate-500">
                  CIE-1 (25) + CIE-2 (25) scaled to 40 + Assignment/Lab (10) = CIE (50). Pass: CIE ≥ 20, SEE ≥
                  35, Total ≥ 40.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-center">
                  <div className="text-xl font-extrabold text-brand-700">{sgpaStats.sgpa.toFixed(2)}</div>
                  <div className="label !text-[9px]">Sem 5 SGPA</div>
                </div>
                <div className="rounded-xl border border-tutor/30 bg-tutor/5 px-3 py-2 text-center">
                  <div className="text-xl font-extrabold text-tutor">{sgpaStats.cgpa.toFixed(2)}</div>
                  <div className="label !text-[9px]">Sem 1–5 CGPA</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
                  <div className="text-xl font-extrabold text-slate-800">{sgpaStats.cgpaPct.toFixed(1)}%</div>
                  <div className="label !text-[9px]">VTU % Eq.</div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400">
                    <th className="py-2 pr-2">Code</th>
                    <th className="py-2 pr-2">Cr</th>
                    <th className="py-2 pr-2">CIE-1 (/25)</th>
                    <th className="py-2 pr-2">CIE-2 (/25)</th>
                    <th className="py-2 pr-2">Asgn/Lab</th>
                    <th className="py-2 pr-2">CIE (/50)</th>
                    <th className="py-2 pr-2">SEE (/100)</th>
                    <th className="py-2 pr-2">Total</th>
                    <th className="py-2">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sgpaStats.rows.map((r) => (
                    <tr key={r.code}>
                      <td className="py-2 pr-2 font-mono font-bold text-slate-800" title={r.name}>
                        {r.code}
                      </td>
                      <td className="py-2 pr-2 text-slate-500">{r.credits}</td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={25}
                          value={r.m.cie1}
                          onChange={(e) => updateMark(r.code, "cie1", Number(e.target.value))}
                          className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={25}
                          value={r.m.cie2}
                          onChange={(e) => updateMark(r.code, "cie2", Number(e.target.value))}
                          className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={25}
                          value={r.m.assignment}
                          onChange={(e) => updateMark(r.code, "assignment", Number(e.target.value))}
                          className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2 pr-2 font-semibold text-slate-700">{r.cieTotal}</td>
                      <td className="py-2 pr-2">
                        {r.isCieOnly ? (
                          <span className="text-[11px] text-slate-400">CIE only</span>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={r.m.see}
                            onChange={(e) => updateMark(r.code, "see", Number(e.target.value))}
                            className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs"
                          />
                        )}
                      </td>
                      <td className="py-2 pr-2 font-bold text-slate-800">{r.total}</td>
                      <td className="py-2">
                        <span
                          className={cx(
                            "chip !py-0.5 text-[10px] font-bold",
                            r.passed ? "bg-tutor/10 text-tutor" : "bg-diagnostician/10 text-diagnostician",
                          )}
                        >
                          {r.passed ? `${r.letter} (${r.gp})` : "F (0)"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sem 1-4 Cumulative CGPA Bar */}
          <div className="panel panel-pad">
            <div className="label mb-2">Previous Semesters (For Placement &amp; Scholarship CGPA)</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {sgpaStats.prev.map((p) => (
                <div key={p.sem} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <div className="text-xs font-bold text-slate-800">Semester {p.sem}</div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">SGPA</span>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      max={10}
                      value={p.sgpa}
                      onChange={(e) => updatePrevSem(p.sem, "sgpa", Number(e.target.value))}
                      className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-semibold"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">Credits</span>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={p.credits}
                      onChange={(e) => updatePrevSem(p.sem, "credits", Number(e.target.value))}
                      className="w-14 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === "cheatsheet" && (
        <div className="grid gap-3 md:grid-cols-2">
          {VTU_CHEATSHEET.map((item) => (
            <div key={item.code} className="panel panel-pad space-y-2">
              <div className="flex items-center gap-2">
                <span className="chip bg-slate-900 !py-0.5 font-mono text-[10px] text-white">
                  {item.code}
                </span>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              </div>
              <ul className="space-y-1">
                {item.highlights.map((h, i) => (
                  <li key={i} className="flex gap-2 text-xs text-slate-600">
                    <span className="text-brand-600">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900">
                <span className="font-semibold">Viva / Exam Tip:</span> {item.vivaTip}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
