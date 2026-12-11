import type { CurriculumSubject } from "../../shared/types";
import type { KBConcept, KBTopic } from "./curriculum";

// ---------------------------------------------------------------------------
// Official VTU 2022 Scheme — 5th Semester B.E. AIML curriculum & verified KB.
// Courses, course codes, types, and instructors match the department schedule:
//   BCS501  PCC   Software Engineering & Project Management (SE&PM) — Mrs. Tayyaba Nousheen
//   BCS502  IPCC  Computer Networks (CN)                          — Mrs. Swetha B S
//   BCS503  PCC   Theory of Computation (TC)                      — Mrs. Perana C Rao
//   BAIL504 PCCL  Data Visualization Lab (DV Lab)                 — Mrs. Akhila C V
//   BAI515A PEC   Computer Vision (CV)                            — Dr. Likewin Thomas
//   BAI586  PROJ  Mini Project                                    — Mr. Sandeep Telkar
//   BRMK557 AEC   Research Methodology and IPR (RM&IPR)           — Mrs. Tayyaba Nousheen
//   BCS508  MC    Environmental Studies & E-Waste Management
// ---------------------------------------------------------------------------

export const VTU_AIML_5_SUBJECTS: CurriculumSubject[] = [
  {
    id: "bcs501",
    code: "BCS501",
    courseType: "PCC",
    name: "Software Engineering & Project Management (SE&PM)",
    instructor: "Mrs. Tayyaba Nousheen",
    credits: 4,
    color: "#4f46e5",
    categories: [
      {
        id: "mod1-process-models",
        name: "Module 1: Software Engineering & Process Models",
        topics: [
          "Nature of Software & WebApps, Software Myths",
          "Generic Process Model, Process Assessment & Improvement",
          "Waterfall, Incremental, Evolutionary & Concurrent Models",
          "Unified Process, Personal & Team Process Models",
        ],
      },
      {
        id: "mod2-requirements",
        name: "Module 2: Understanding Requirements & Modeling",
        topics: [
          "Requirements Engineering: Elicitation, Negotiation & Validation",
          "Use Cases & Scenario-Based Modeling",
          "UML Class, Data, Flow-Oriented & Behavioral Modeling",
        ],
      },
      {
        id: "mod3-agile",
        name: "Module 3: Agile Development & Practice Principles",
        topics: [
          "Agility & Cost of Change",
          "Extreme Programming (XP) & Scrum / Agile Frameworks",
          "Core Software Engineering Practice Principles",
        ],
      },
      {
        id: "mod4-project-mgmt",
        name: "Module 4: Project Management & Estimation",
        topics: [
          "Contract Management, Stakeholders & Business Case",
          "Project Life Cycle & Categorizing Software Projects",
          "Software Estimation: Decomposition & Empirical Models",
        ],
      },
      {
        id: "mod5-quality-risk",
        name: "Module 5: Software Quality & Risk Management",
        topics: [
          "Defining Software Quality & Quality Planning",
          "McCall's, Boehm's & Dromey's Quality Models",
          "Product vs Process Quality, Risk & Change Management",
        ],
      },
    ],
  },
  {
    id: "bcs502",
    code: "BCS502",
    courseType: "IPCC",
    name: "Computer Networks (CN)",
    instructor: "Mrs. Swetha B S",
    credits: 4,
    color: "#0284c7",
    categories: [
      {
        id: "mod1-models-physical",
        name: "Module 1: Network Models & Physical Layer",
        topics: [
          "Data Communications, LAN/WAN, Internet Access",
          "Protocol Layering, TCP/IP Suite & OSI Model",
          "Guided (Twisted-Pair, Coax, Fiber) & Unguided Media",
          "Packet Switching: Datagram vs Virtual-Circuit Networks",
        ],
      },
      {
        id: "mod2-dll-mac",
        name: "Module 2: Data Link Layer & MAC",
        topics: [
          "Error Detection & Correction: Block Coding, CRC & Checksum",
          "Framing, Flow & Error Control, HDLC & PPP",
          "MAC Protocols: Random Access (CSMA/CD, CSMA/CA) & Controlled Access",
        ],
      },
      {
        id: "mod3-network-routing",
        name: "Module 3: Network Layer & Routing Protocols",
        topics: [
          "IPv4 Addressing, Subnetting, IPv4 & IPv6 Datagrams",
          "Unicast Routing: Distance Vector (RIP), Link State (OSPF), Path Vector (BGP)",
          "Multicast Routing: MOSPF",
        ],
      },
      {
        id: "mod4-transport",
        name: "Module 4: Transport Layer (UDP & TCP)",
        topics: [
          "Process-to-Process Delivery & UDP Segment Format",
          "TCP Features, 3-Way Handshake & Connection Teardown",
          "TCP Flow Control, Error Control & Congestion Control",
        ],
      },
      {
        id: "mod5-application",
        name: "Module 5: Application Layer Protocols",
        topics: [
          "Client-Server Architecture & Socket Concepts",
          "WWW & HTTP, File Transfer Protocol (FTP)",
          "Email (SMTP/POP3/IMAP), DNS, TELNET & SSH",
        ],
      },
    ],
  },
  {
    id: "bcs503",
    code: "BCS503",
    courseType: "PCC",
    name: "Theory of Computation (TC)",
    instructor: "Mrs. Perana C Rao",
    credits: 4,
    color: "#7c3aed",
    categories: [
      {
        id: "mod1-finite-automata",
        name: "Module 1: Introduction to Finite Automata",
        topics: [
          "Alphabets, Strings, Languages & Structural Representations",
          "Deterministic Finite Automata (DFA)",
          "Nondeterministic Finite Automata (NFA) & Text Search",
          "Finite Automata with Epsilon-Transitions (ε-NFA)",
        ],
      },
      {
        id: "mod2-regex-pumping",
        name: "Module 2: Regular Expressions & Languages",
        topics: [
          "Regular Expressions (RE) & Equivalence with FA",
          "Pumping Lemma for Regular Languages",
          "Closure Properties & DFA Minimization (Table-Filling)",
        ],
      },
      {
        id: "mod3-cfg-pda",
        name: "Module 3: Context-Free Grammars & PDA",
        topics: [
          "Context-Free Grammars (CFG), Derivations & Parse Trees",
          "Ambiguity in Grammars and Languages",
          "Pushdown Automata (PDA), Equivalence of PDA & CFG, DPDA",
        ],
      },
      {
        id: "mod4-cfl-properties",
        name: "Module 4: Properties of Context-Free Languages",
        topics: [
          "Simplification of CFGs, Chomsky Normal Form (CNF) & GNF",
          "Pumping Lemma for Context-Free Languages",
          "Closure & Decision Properties of CFLs",
        ],
      },
      {
        id: "mod5-turing-undecidability",
        name: "Module 5: Turing Machines & Undecidability",
        topics: [
          "Turing Machine Formal Model & Programming Techniques",
          "Multi-Tape & Nondeterministic Turing Machines",
          "Recursive vs Recursively Enumerable Languages & Undecidability",
        ],
      },
    ],
  },
  {
    id: "bail504",
    code: "BAIL504",
    courseType: "PCCL",
    name: "Data Visualization Lab (DV Lab)",
    instructor: "Mrs. Akhila C V",
    credits: 1,
    color: "#059669",
    categories: [
      {
        id: "exp1-4-tableau",
        name: "Experiments 1–4: Tableau Workspace, Joins & Dashboards",
        topics: [
          "Exp 1: Tableau Workspace, Dimensions, Measures & Marks Card",
          "Exp 2: Connecting Data Sources & Joins (Inner, Left, Right, Full)",
          "Exp 3: Creating Views, Filters, Calculated Fields & Parameters",
          "Exp 4: Dashboard Design, Containers, Storytelling & Action Filters",
        ],
      },
      {
        id: "exp5-9-powerbi",
        name: "Experiments 5–9: Power BI ETL, Reports & Slicers",
        topics: [
          "Exp 5: Power BI Desktop Interface (Ribbon, Canvas, Data, Visuals)",
          "Exp 6: Querying & Cleaning CSV/Excel Data in Power Query Editor",
          "Exp 7: Bar, Line, Pie & KPI Reports in Power BI",
          "Exp 8–9: Page/Report Filters, Slicers & Interactive Dashboards",
        ],
      },
      {
        id: "exp10-11-casestudies",
        name: "Experiments 10–11: HR, Sales & Geo-Map Case Studies",
        topics: [
          "Exp 10: HR Attrition Dashboard (KPIs, Lollipop & Dept Breakdowns)",
          "Exp 11: Amazon Prime / Sales / GDP Geo-Map & Scatter Analytics",
        ],
      },
    ],
  },
  {
    id: "bai515a",
    code: "BAI515A",
    courseType: "PEC",
    name: "Computer Vision (CV)",
    instructor: "Dr. Likewin Thomas",
    credits: 3,
    color: "#d97706",
    categories: [
      {
        id: "mod1-image-formation",
        name: "Module 1: Image Formation & Point/Linear Filtering",
        topics: [
          "Introduction & History of Computer Vision",
          "Photometric Image Formation & The Digital Camera",
          "Point Operators (Contrast/Gamma) & Linear Convolution Filtering",
        ],
      },
      {
        id: "mod2-transforms",
        name: "Module 2: Neighborhood Ops, Fourier & Pyramids",
        topics: [
          "Neighborhood Operators (Median, Sobel, Bilateral)",
          "2D Fourier Transforms & Frequency Filtering",
          "Gaussian/Laplacian Pyramids, Wavelets & 2D Geometric Transforms",
        ],
      },
      {
        id: "mod3-restoration-seg",
        name: "Module 3: Restoration & Image Segmentation",
        topics: [
          "Degradation/Restoration Model & Periodic Noise Reduction",
          "Point, Line & Edge Detection (Canny/Gradient)",
          "Thresholding, Region Growing & Region Splitting/Merging",
        ],
      },
      {
        id: "mod4-color-processing",
        name: "Module 4: Color Image Processing",
        topics: [
          "Color Fundamentals & Color Models (RGB, CMYK, HSI)",
          "Pseudocolor & Full-Color Transformations",
          "Color Smoothing, Sharpening, Segmentation & Noise",
        ],
      },
      {
        id: "mod5-morphology-features",
        name: "Module 5: Morphology, Features & Classification",
        topics: [
          "Erosion, Dilation, Opening, Closing & Hit-or-Miss Transform",
          "Boundary Following & Chain Codes",
          "Pattern Classification via Prototype Matching (Minimum Distance)",
        ],
      },
    ],
  },
  {
    id: "bai586",
    code: "BAI586",
    courseType: "PROJ",
    name: "Mini Project",
    instructor: "Mr. Sandeep Telkar",
    credits: 2,
    color: "#e11d48",
    categories: [
      {
        id: "phase1-ideation-survey",
        name: "Phase 1: Problem Statement & Literature Survey",
        topics: [
          "Selecting AIML / CV / NLP / Predictive Analytics Domains",
          "IEEE / Springer Base Paper Survey & Gap Analysis",
          "Team Formation (Max 4) & Synopsis Approval",
        ],
      },
      {
        id: "phase2-design-impl",
        name: "Phase 2: SRS, Architecture & Model Implementation",
        topics: [
          "System Requirements Specification (Hardware/Software/Dataset)",
          "Architecture Diagrams, DFD & UML Sequence Diagrams",
          "Model Training, Validation & Metric Evaluation (Accuracy/F1)",
        ],
      },
      {
        id: "phase3-report-viva",
        name: "Phase 3: VTU Report Structure & CIE Viva Defense",
        topics: [
          "7-Chapter VTU Report Formatting & Plagiarism Compliance",
          "10–12 Slide Technical Presentation & Live Demo Recording",
          "CIE Evaluation Split: Report (50%), Presentation (25%), Viva (25%)",
        ],
      },
    ],
  },
  {
    id: "brmk557",
    code: "BRMK557",
    courseType: "AEC",
    name: "Research Methodology and IPR (RM&IPR)",
    instructor: "Mrs. Tayyaba Nousheen",
    credits: 3,
    color: "#0891b2",
    categories: [
      {
        id: "mod1-research-ethics",
        name: "Module 1: Research Fundamentals & Ethics",
        topics: [
          "Meaning, Objectives & Motivation in Engineering Research",
          "Types of Research & Finding a Worthwhile Problem",
          "Research Misconduct (FFP) & Ethical Authorship Issues",
        ],
      },
      {
        id: "mod2-lit-citations",
        name: "Module 2: Literature Review, Citations & Plagiarism",
        topics: [
          "Analysis & Synthesis of Prior Art",
          "Web of Science, Google Scholar & Bibliographic Databases",
          "Technical Paper Reading Tactics, IEEE/APA Citations & Plagiarism",
        ],
      },
      {
        id: "mod3-ip-patents",
        name: "Module 3: Intellectual Property & Patents",
        topics: [
          "Role & Governance of IP, History & Indian IP Law Amendments",
          "Patentability Criteria (Novelty, Non-obviousness, Utility)",
          "Patent Rights, Non-Patentable Matters & Infringement",
        ],
      },
      {
        id: "mod4-copyrights",
        name: "Module 4: Copyrights & Related Rights",
        topics: [
          "Classes, Ownership & Author Rights under Copyright",
          "Copyright Infringement & Cognizable Offences",
          "Fair Use Doctrine, Digital Media & Registration Procedure",
        ],
      },
      {
        id: "mod5-designs-gi-cases",
        name: "Module 5: Industrial Designs, GI & Patent Case Studies",
        topics: [
          "Industrial Designs: Eligibility, Term & Registration in India",
          "Geographical Indications (GI): Rights & Registration",
          "Case Studies: Basmati, Turmeric (Curcuma), Neem & Apple vs Samsung",
        ],
      },
    ],
  },
  {
    id: "bcs508",
    code: "BCS508",
    courseType: "MC",
    name: "Environmental Studies & E-Waste Management",
    instructor: "Department Faculty",
    credits: 1,
    color: "#16a34a",
    categories: [
      {
        id: "mod1-ecosystem-sdg",
        name: "Module 1: Ecosystems & 17 SDGs",
        topics: [
          "Ecosystem Structure & Types (Forest, Desert, Wetland, Riverine, Ocean)",
          "17 UN Sustainable Development Goals (SDGs) & Action Targets",
        ],
      },
      {
        id: "mod2-resources-energy",
        name: "Module 2: Natural Resources & Energy",
        topics: [
          "Water Availability, Water-Borne Diseases & Fluoride Issue",
          "Conventional vs Renewable Energy (Solar, Wind, Hydrogen)",
        ],
      },
      {
        id: "mod3-pollution",
        name: "Module 3: Air, Water & Noise Pollution",
        topics: [
          "Sources, Public Health Impacts & Preventive Measures",
          "Major Air Pollution Episodes & Control Standards",
        ],
      },
      {
        id: "mod4-solid-waste",
        name: "Module 4: Solid Waste Management",
        topics: ["Types & Sources of Solid Waste", "Functional Elements of SWM & Municipal Disposal Methods"],
      },
      {
        id: "mod5-ewaste-legislation",
        name: "Module 5: Environmental Acts & E-Waste Rules",
        topics: [
          "Water Act (1974), Air Act (1981) & Environment Protection Act (1986)",
          "SWM Rules 2016, Biomedical Waste Rules 2016 & E-Waste Rules 2022",
          "E-Waste Toxic Hazards (Lead, Mercury, Cadmium, PCBs) & Case Studies",
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Verified Pedagogical Knowledge Base for VTU 5th Sem AIML subjects & modules.
// Used both directly by deterministic simulation AND as verified ground truth
// for live LLMs so answers never drift from the VTU syllabus.
// ---------------------------------------------------------------------------

function concept(
  key: string,
  title: string,
  difficulty: "intro" | "core" | "advanced",
  summary: string,
  analogy: string,
  keyPoints: string[],
  deeperBody: string,
  q1: { prompt: string; choices: string[]; correctIndex: number; targetsMisconception?: string },
  q2?: { prompt: string; choices: string[]; correctIndex: number },
  trap?: {
    misconception: string;
    prerequisiteGap: string;
    remTitle: string;
    remSummary: string;
    remAnalogy: string;
    remQuestion: { prompt: string; choices: string[]; correctIndex: number };
  },
): KBConcept {
  const questions: KBConcept["questions"] = [
    { type: "mcq", difficulty, ...q1 },
    { type: "mcq", difficulty, ...(q2 ?? q1) },
  ];
  return {
    key,
    title,
    difficulty,
    summary,
    analogy,
    keyPoints,
    deeperBody,
    questions,
    ...(trap
      ? {
          misconception: trap.misconception,
          prerequisiteGap: trap.prerequisiteGap,
          remediation: {
            title: trap.remTitle,
            summary: trap.remSummary,
            analogy: trap.remAnalogy,
            keyPoints: [trap.remSummary],
            question: { type: "mcq", difficulty: "intro", ...trap.remQuestion },
          },
        }
      : {}),
  };
}

export const VTU_TOPICS: KBTopic[] = [
  {
    id: "bcs501",
    match: ["bcs501", "se&pm", "software engineering", "project management", "agile", "cocomo", "mccall"],
    goalTitle: "BCS501 — Software Engineering & Project Management",
    rationale:
      "Follows VTU BCS501 modules: Process Models → Requirements & UML → Agile & XP → Project Estimation → Quality Models & Risk.",
    concepts: [
      concept(
        "se-process-models",
        "Prescriptive & Evolutionary Process Models",
        "intro",
        "Waterfall fits fixed, well-understood requirements, whereas Incremental and Evolutionary (Spiral) models deliver working slices early and manage evolving risk.",
        "Waterfall is like building a bridge whose blueprint never changes; Spiral is like test-flying prototypes in rounds.",
        [
          "Waterfall flows sequentially from communication to deployment.",
          "Incremental models deliver core functionality in early increments.",
          "Spiral combines iterative prototyping with explicit risk analysis.",
        ],
        "In VTU BCS501 Module 1, prescriptive models bring order to chaos, while evolutionary models accept that requirements change mid-project and mitigate risk every iteration.",
        {
          prompt:
            "Which process model explicitly pairs iterative prototyping with risk analysis in every cycle?",
          choices: ["Classic Waterfall", "Spiral Model", "Code-and-Fix", "Linear Sequential"],
          correctIndex: 1,
        },
        {
          prompt: "When requirements are stable and well-understood upfront, which model fits best?",
          choices: ["Waterfall Model", "Throwaway Prototyping", "Extreme Chaos", "Ad-hoc"],
          correctIndex: 0,
        },
      ),
      concept(
        "se-agile-xp",
        "Agile Principles & Extreme Programming (XP)",
        "core",
        "Agile embraces changing requirements through short iterations, continuous feedback, and XP practices like pair programming, TDD, and refactoring.",
        "Instead of aiming one giant arrow blindfolded, Agile lets you adjust aim after every short throw.",
        [
          "Cost of change stays flatter when teams deliver small increments frequently.",
          "XP uses user stories, test-first development, pair programming, and continuous integration.",
          "Working software and customer collaboration outweigh heavy upfront documentation.",
        ],
        "A classic mistake in BCS501 Module 3 is assuming Agile means 'no planning or design'. Agile continuously plans at release and sprint horizons while keeping design clean via refactoring.",
        {
          prompt: "Which statement accurately describes Extreme Programming (XP) in Agile?",
          choices: [
            "It eliminates all testing until final release",
            "It relies on pair programming, test-first development, and continuous refactoring",
            "It freezes requirements before writing any code",
            "It avoids customer interaction during sprints",
          ],
          correctIndex: 1,
          targetsMisconception: "Assuming Agile/XP skips planning and testing",
        },
        {
          prompt: "Why does Agile flatten the cost-of-change curve?",
          choices: [
            "Short feedback loops and automated tests catch defects early",
            "Developers skip design reviews",
            "Requirements are forbidden from changing",
            "Projects have no deadlines",
          ],
          correctIndex: 0,
        },
        {
          misconception: "Confusing Agile adaptability with lack of engineering discipline",
          prerequisiteGap: "Role of continuous feedback and automated testing in controlling change cost",
          remTitle: "Why Feedback Loops Lower Change Cost",
          remSummary:
            "Fixing a misunderstood requirement in week 1 via a sprint demo costs minutes; fixing it after 6 months of Waterfall coding requires rewriting dependent modules.",
          remAnalogy: "Spotting a typo on page 1 before printing 1,000 books saves the whole print run.",
          remQuestion: {
            prompt: "Why is fixing a defect during early sprint reviews cheaper than after full deployment?",
            choices: [
              "Fewer dependent modules have been built on top of the mistake",
              "Compilers run faster in week 1",
              "Agile removes the need for documentation",
              "Testing is only done after deployment",
            ],
            correctIndex: 0,
          },
        },
      ),
      concept(
        "se-estimation-quality",
        "Project Estimation & Software Quality Models",
        "advanced",
        "Software estimation uses decomposition (LOC/FP) and empirical models like COCOMO, while McCall's and Boehm's models classify quality across product operation, revision, and transition.",
        "Estimating effort with Function Points is like pricing a house by room count and complexity before buying bricks.",
        [
          "Decomposition splits a project into measurable functions or tasks before estimating.",
          "COCOMO relates effort (person-months) exponentially to project size (KLOC).",
          "McCall's quality factors group into Product Operation, Product Revision, and Product Transition.",
        ],
        "In BCS501 Modules 4 & 5, empirical models like COCOMO calibrate historical effort data, while quality assurance separates product quality (correctness, maintainability) from process quality.",
        {
          prompt:
            "In McCall's software quality model, which three perspectives group the 11 quality factors?",
          choices: [
            "Input, Process, Output",
            "Product Operation, Product Revision, Product Transition",
            "Cost, Schedule, Scope",
            "Analysis, Design, Coding",
          ],
          correctIndex: 1,
        },
        {
          prompt: "What does COCOMO primarily estimate from KLOC and cost drivers?",
          choices: [
            "Network packet latency",
            "Development effort and schedule",
            "SQL query execution time",
            "CPU clock speed",
          ],
          correctIndex: 1,
        },
      ),
    ],
  },
  {
    id: "bcs502",
    match: ["bcs502", "computer networks", "tcp", "udp", "osi", "routing", "ospf", "crc", "dns"],
    goalTitle: "BCS502 — Computer Networks",
    rationale:
      "Follows VTU BCS502 5-layer TCP/IP progression: Physical & Layering → Data Link & CRC → Network Routing → Transport (TCP/UDP) → Application Protocols.",
    concepts: [
      concept(
        "cn-layers-switching",
        "TCP/IP Layering & Packet Switching",
        "intro",
        "The 5-layer TCP/IP suite encapsulates data top-down (Application → Transport → Network → Data Link → Physical), and packet switching shares links dynamically via datagrams or virtual circuits.",
        "Encapsulation is like putting a letter in an envelope, inside a courier box, inside a shipping crate — each handler reads only their outer label.",
        [
          "Each layer adds its own header during encapsulation at the sender.",
          "Guided media (twisted pair, coax, fiber) carry signals on physical cables; unguided uses wireless.",
          "Datagram networks route each packet independently; virtual-circuit networks establish a path first.",
        ],
        "In BCS502 Module 1, knowing which PDU belongs to which layer (segment at Transport, datagram/packet at Network, frame at Data Link, bits at Physical) is essential for troubleshooting and VTU exams.",
        {
          prompt: "At which TCP/IP layer is an end-to-end Transport header added to create a segment?",
          choices: ["Physical Layer", "Data Link Layer", "Transport Layer", "Application Layer"],
          correctIndex: 2,
        },
        {
          prompt: "In a datagram packet-switched network, how are packets forwarded?",
          choices: [
            "Along a fixed dedicated copper wire only",
            "Independently by each router using the destination address",
            "Only after reserving a circuit for the entire call",
            "Without any headers",
          ],
          correctIndex: 1,
        },
      ),
      concept(
        "cn-crc-mac",
        "Data Link Layer: CRC & MAC Protocols",
        "core",
        "Cyclic Redundancy Check (CRC) treats frame bits as polynomials mod 2 to detect burst errors, while MAC protocols like CSMA/CD and CSMA/CA coordinate shared channel access.",
        "CRC is a mathematical seal on an envelope: if even one bit flips in transit, the remainder won't match zero at the receiver.",
        [
          "Sender appends r = deg(G) zero bits, divides by generator G(x) using XOR, and appends the remainder.",
          "Receiver divides the received codeword by the same G(x); non-zero remainder signals error.",
          "CSMA/CD detects collisions on wired Ethernet; CSMA/CA avoids them on wireless LANs.",
        ],
        "A common BCS502 Module 2 mistake is using regular decimal subtraction instead of modulo-2 XOR during CRC division, or thinking CSMA/CD works directly on Wi-Fi.",
        {
          prompt:
            "During CRC verification at the receiver, what indicates that no detectable error occurred?",
          choices: [
            "The XOR division remainder is all zeros",
            "The remainder equals the generator polynomial",
            "The frame length doubles",
            "The parity bit is always 1",
          ],
          correctIndex: 0,
          targetsMisconception: "Confusing CRC remainder check with arithmetic parity",
        },
        {
          prompt: "Why does wireless LAN (802.11) use CSMA/CA instead of CSMA/CD?",
          choices: [
            "Wireless nodes cannot reliably detect collisions while transmitting (hidden terminal)",
            "Wireless links have infinite bandwidth",
            "Ethernet frames are encrypted",
            "Wi-Fi has no MAC layer",
          ],
          correctIndex: 0,
        },
        {
          misconception: "Misunderstanding binary XOR arithmetic in CRC polynomial division",
          prerequisiteGap: "Modulo-2 addition/subtraction (XOR) with no carries or borrows",
          remTitle: "Modulo-2 (XOR) Arithmetic in CRC",
          remSummary:
            "In CRC polynomial division, both addition and subtraction are bitwise XOR (0⊕0=0, 1⊕1=0, 1⊕0=1) with no borrows or carries.",
          remAnalogy: "Two identical signals cancel out (1⊕1=0), leaving only differences.",
          remQuestion: {
            prompt: "What is 1011 XOR 1101 in modulo-2 arithmetic?",
            choices: ["0110", "1000", "1111", "0010"],
            correctIndex: 0,
          },
        },
      ),
      concept(
        "cn-routing-tcp-app",
        "Routing (RIP/OSPF/BGP), TCP Control & DNS/HTTP",
        "advanced",
        "RIP uses Distance Vector (Bellman-Ford), OSPF uses Link State (Dijkstra), BGP uses Path Vector across ASes, while TCP provides reliable flow/congestion control above IP.",
        "RIP asks neighbors 'how far is Mumbai from you?'; OSPF shares a full road map so every router runs Dijkstra itself.",
        [
          "DVR (RIP) shares distance vectors with neighbors; LSR (OSPF) floods link-state packets.",
          "TCP uses sliding windows for flow control and AIMD/slow start for congestion control.",
          "DNS resolves domain names to IPs (UDP/53); HTTP/HTTPS powers web transfers.",
        ],
        "In BCS502 Modules 3–5, pairing each protocol with its underlying algorithm and layer prevents confusion between intra-AS (RIP/OSPF) and inter-AS (BGP) routing or TCP vs UDP.",
        {
          prompt:
            "Which routing protocol uses Link-State Routing (Dijkstra's shortest path) within an Autonomous System?",
          choices: ["RIP", "OSPF", "BGP", "ARP"],
          correctIndex: 1,
        },
        {
          prompt: "Which mechanism prevents a fast TCP sender from overwhelming a slow receiver's buffer?",
          choices: [
            "Receiver-advertised window (rwnd) flow control",
            "DNS caching",
            "CRC polynomial framing",
            "UDP broadcasting",
          ],
          correctIndex: 0,
        },
      ),
    ],
  },
  {
    id: "bcs503",
    match: [
      "bcs503",
      "theory of computation",
      "automata",
      "dfa",
      "nfa",
      "pumping lemma",
      "cfg",
      "pda",
      "turing",
    ],
    goalTitle: "BCS503 — Theory of Computation",
    rationale:
      "Follows Chomsky hierarchy in VTU BCS503: Finite Automata (DFA/NFA) → Regular Expressions & Pumping Lemma → CFG & PDA → CNF/CFL Properties → Turing Machines.",
    concepts: [
      concept(
        "tc-dfa-nfa",
        "DFA, NFA & Epsilon-NFA Equivalence",
        "intro",
        "A DFA has exactly one transition per (state, symbol) pair, whereas an NFA may have multiple or ε-transitions; subset construction proves DFA and NFA recognize the exact same Regular Languages.",
        "A DFA follows one deterministic train track; an NFA can split into parallel ghost trains and accepts if any branch reaches a final station.",
        [
          "DFA transition δ: Q × Σ → Q is single-valued and total.",
          "NFA transition δ: Q × Σ → P(Q) maps to a set of next states.",
          "Every NFA / ε-NFA can be converted to an equivalent DFA via subset construction.",
        ],
        "In VTU BCS503 Module 1, remembering that NFAs are easier to design while DFAs are deterministic to execute (and equivalent in expressive power) is foundational.",
        {
          prompt: "How does the computational power (set of recognizable languages) of NFA compare to DFA?",
          choices: [
            "NFA recognizes strictly more languages than DFA",
            "DFA and NFA recognize the exact same class of languages (Regular)",
            "DFA recognizes context-free languages while NFA does not",
            "NFA cannot accept empty strings",
          ],
          correctIndex: 1,
        },
        {
          prompt: "What does an ε-transition allow an automaton to do?",
          choices: [
            "Change state without consuming an input symbol",
            "Read two symbols simultaneously",
            "Write onto an infinite tape",
            "Halt immediately on error",
          ],
          correctIndex: 0,
        },
      ),
      concept(
        "tc-pumping-regular",
        "Regular Expressions & Pumping Lemma",
        "core",
        "Regular expressions generate regular languages, and the Pumping Lemma proves a language is NOT regular by showing any sufficiently long string w = xyz cannot keep xy^i z inside L for all i ≥ 0.",
        "If a regular language has n states, a string of length ≥ n must loop (pigeonhole principle) — if repeating that loop breaks the pattern (like 0^n 1^n), the language can't be regular!",
        [
          "Pumping Lemma is a necessary condition for regularity, used in proofs by contradiction.",
          "Constraints: |xy| ≤ n, |y| ≥ 1, and xy^i z ∈ L for all i ≥ 0.",
          "Choosing i = 0 (pumping down) or i = 2 (pumping up) often breaks balanced counts like 0^n 1^n.",
        ],
        "A top BCS503 Module 2 pitfall is trying to use the Pumping Lemma to prove a language IS regular — it can only prove a language is NOT regular!",
        {
          prompt: "What is the Pumping Lemma for Regular Languages used to prove?",
          choices: [
            "That a given language IS regular",
            "That a given language is NOT regular (proof by contradiction)",
            "That every CFG is unambiguous",
            "That a Turing Machine always halts",
          ],
          correctIndex: 1,
          targetsMisconception: "Using Pumping Lemma to prove regularity instead of non-regularity",
        },
        {
          prompt: "Which language is famously proven non-regular using the Pumping Lemma?",
          choices: ["(0+1)*", "{0^n 1^n | n ≥ 0}", "0*1*", "Strings ending in 01"],
          correctIndex: 1,
        },
        {
          misconception: "Thinking Pumping Lemma proves a language is regular",
          prerequisiteGap: "Necessity vs sufficiency & Pigeonhole Principle on finite DFA states",
          remTitle: "Why Finite States Force a Loop",
          remSummary:
            "A DFA with n states must visit at least n+1 states when reading n symbols. By the Pigeonhole Principle, at least one state repeats, creating a repeatable cycle y.",
          remAnalogy:
            "Walking 5 steps across 4 stepping stones guarantees you stepped on at least one stone twice.",
          remQuestion: {
            prompt: "Why can a DFA with n states never count arbitrarily large n in {0^n 1^n}?",
            choices: [
              "Finite states cannot store an unbounded count of 0s",
              "DFAs cannot read the symbol 1",
              "Regular expressions disallow exponents",
              "Strings must be shorter than n",
            ],
            correctIndex: 0,
          },
        },
      ),
      concept(
        "tc-cfg-pda-turing",
        "CFG, CNF, PDA & Turing Machines",
        "advanced",
        "CFGs and PDAs handle nested context-free structures (using a stack), CNF normalizes productions to A → BC or A → a, and Turing Machines model general computation via an unbounded read/write tape.",
        "A DFA has no scratchpad, a PDA has one stack (LIFO plate stack), and a Turing Machine has an infinite two-way notebook.",
        [
          "PDA uses an infinite LIFO stack, making {0^n 1^n} recognizable.",
          "Chomsky Normal Form (CNF) requires rules of the form A → BC or A → a.",
          "Halting Problem (H_TM) is recursively enumerable (semi-decidable) but undecidable.",
        ],
        "In BCS503 Modules 3–5, distinguishing decidable (recursive) vs undecidable (recursively enumerable but not recursive) languages completes the Chomsky hierarchy.",
        {
          prompt: "Which production form is valid in Chomsky Normal Form (CNF) for non-start variables?",
          choices: ["A → BCD", "A → aB", "A → BC or A → a", "A → aBb"],
          correctIndex: 2,
        },
        {
          prompt:
            "Which abstract machine has an unbounded read/write tape and defines general computability?",
          choices: ["DFA", "NFA", "Pushdown Automaton", "Turing Machine"],
          correctIndex: 3,
        },
      ),
    ],
  },
  {
    id: "bail504",
    match: ["bail504", "data visualization", "dv lab", "tableau", "power bi", "powerbi"],
    goalTitle: "BAIL504 — Data Visualization Lab",
    rationale:
      "Covers VTU BAIL504 lab experiments: Tableau Dimensions/Measures & Joins → Calculated Fields & Dashboards → Power BI ETL & Slicers → HR/Sales Case Studies.",
    concepts: [
      concept(
        "dv-tableau-basics",
        "Tableau Workspace, Dimensions, Measures & Joins",
        "intro",
        "Tableau separates categorical Dimensions (blue pills, discrete) from quantitative Measures (green pills, aggregated), and combines multi-table sources via Inner, Left, Right, and Full Outer joins.",
        "Dimensions are the labels on your shelves (Region, Department); Measures are the numbers you sum or average inside each bucket.",
        [
          "Dimensions are qualitative fields (dates, categories) used to slice views.",
          "Measures are numerical fields automatically aggregated (SUM, AVG, COUNT).",
          "Calculated fields & parameters let users dynamically switch metrics or thresholds.",
        ],
        "In BAIL504 Experiments 1–4, action filters (Filter, Highlight, URL) connect multiple worksheets inside Horizontal/Vertical containers into an interactive story.",
        {
          prompt: "In Tableau, how are quantitative fields that get summed or averaged categorized?",
          choices: ["Dimensions", "Measures", "Action Filters", "Parameters only"],
          correctIndex: 1,
        },
        {
          prompt:
            "Which Tableau join keeps all rows from the left table and matching rows from the right table?",
          choices: ["Inner Join", "Left Join", "Cross Join", "Self-Exclusion"],
          correctIndex: 1,
        },
      ),
      concept(
        "dv-powerbi-dax",
        "Power BI Query Editor, Filters & Case Studies",
        "core",
        "Power BI uses Power Query Editor for ETL (cleaning CSV/Excel schemas, removing nulls, changing types) before building report visuals controlled by Visual, Page, and Report-level filters and Slicers.",
        "Power Query is the kitchen prep station where raw vegetables are washed and chopped before plating them onto the dashboard.",
        [
          "Power BI Desktop areas: Ribbon, Canvas, Pages tab, Data pane, Visualizations pane.",
          "Filter scopes: Visual-level (one chart), Page-level (one tab), Report-level (all pages).",
          "Case studies (HR Attrition, Sales/GDP) combine KPI cards, lollipop/bar charts, and geo-maps.",
        ],
        "A common BAIL504 viva mistake is applying a Visual-level filter when intending to filter the entire report page — understanding Slicers vs Page/Report filters is key.",
        {
          prompt:
            "In Power BI, where do you clean missing values and transform CSV/Excel columns before visualization?",
          choices: ["Power Query Editor", "Bookmarks Pane", "Export PDF Dialog", "Print Preview"],
          correctIndex: 0,
          targetsMisconception: "Skipping Power Query ETL and trying to clean dirty schemas in visual titles",
        },
        {
          prompt: "Which Power BI filter scope affects every visualization across every tab in a report?",
          choices: ["Visual-level filter", "Page-level filter", "Report-level filter", "Tooltip filter"],
          correctIndex: 2,
        },
        {
          misconception: "Confusing Power BI filter scopes (Visual vs Page vs Report)",
          prerequisiteGap: "Hierarchy of filter propagation in BI dashboards",
          remTitle: "Filter Scopes: Visual, Page, and Report",
          remSummary:
            "A Visual filter constrains one chart, a Page filter constrains all charts on one tab, and a Report filter constrains every tab in the workbook.",
          remAnalogy: "Think of dimming one lamp (Visual), one room (Page), or the whole building (Report).",
          remQuestion: {
            prompt:
              "To filter ONLY one bar chart without affecting other charts on the same page, which filter do you use?",
            choices: ["Visual-level filter", "Report-level filter", "Workspace filter", "Database drop"],
            correctIndex: 0,
          },
        },
      ),
    ],
  },
  {
    id: "bai515a",
    match: [
      "bai515a",
      "computer vision",
      "image processing",
      "fourier",
      "segmentation",
      "morphology",
      "erosion",
      "dilation",
    ],
    goalTitle: "BAI515A — Computer Vision",
    rationale:
      "Follows VTU BAI515A modules: Image Formation & Filtering → Fourier & Pyramids → Restoration & Segmentation → Color Models → Morphology & Classification.",
    concepts: [
      concept(
        "cv-filtering-fourier",
        "Point Operators, Linear Filtering & 2D Fourier",
        "intro",
        "Point operators transform each pixel independently (contrast, gamma), whereas linear neighborhood filters (Gaussian, Sobel) convolve a kernel across neighbors and correspond to multiplication in the 2D Fourier frequency domain.",
        "Spatial convolution slides a magnifying template across the image; Fourier space splits the image into smooth waves (low freq) and sharp edges/noise (high freq).",
        [
          "Low-pass filters smooth noise by attenuating high frequencies.",
          "High-pass / gradient filters (Sobel, Laplacian) highlight edges and fine details.",
          "Gaussian pyramids downsample smoothly for multi-scale analysis.",
        ],
        "In BAI515A Modules 1 & 2, the Convolution Theorem links spatial kernels directly to frequency masks, making periodic noise easy to notch-filter in the Fourier domain.",
        {
          prompt:
            "According to the Convolution Theorem, convolution in the spatial domain corresponds to what in the Fourier domain?",
          choices: [
            "Element-wise multiplication",
            "Histogram equalization",
            "Morphological erosion",
            "Pixel sorting",
          ],
          correctIndex: 0,
        },
        {
          prompt:
            "Which frequencies in a 2D Fourier spectrum represent sharp edges and rapid intensity changes?",
          choices: ["High frequencies", "DC component only", "Zero frequency", "Negative wavelengths"],
          correctIndex: 0,
        },
      ),
      concept(
        "cv-segmentation-color",
        "Segmentation, Restoration & Color Models",
        "core",
        "Segmentation partitions images via edge detection, thresholding, or region growing, while color models like HSI separate intensity from hue/saturation so lighting changes don't break color processing.",
        "RGB mixes color and brightness together; HSI separates 'what color' (Hue) from 'how bright' (Intensity), just like human perception.",
        [
          "Periodic noise is removed cleanly using frequency-domain notch/band-reject filters.",
          "Region growing merges neighboring pixels meeting a similarity predicate.",
          "HSI (Hue, Saturation, Intensity) decouples chromaticity from illumination.",
        ],
        "In BAI515A Modules 3 & 4, applying histogram equalization directly to R, G, B channels independently shifts colors unpredictably — equalizing only the Intensity (I) channel in HSI preserves hue.",
        {
          prompt: "Why is the HSI color model preferred over RGB for many image enhancement tasks?",
          choices: [
            "It decouples Intensity from Hue and Saturation",
            "It uses 1 bit per pixel",
            "It eliminates the need for cameras",
            "It only supports grayscale images",
          ],
          correctIndex: 0,
          targetsMisconception:
            "Equalizing RGB channels independently instead of decoupling Intensity in HSI",
        },
        {
          prompt:
            "Which domain is best suited for removing periodic sinusoidal interference patterns from an image?",
          choices: [
            "Frequency (Fourier) domain notch filtering",
            "Random cropping",
            "Gamma darkening",
            "RGB swapping",
          ],
          correctIndex: 0,
        },
        {
          misconception: "Treating RGB channels as independent intensity values during enhancement",
          prerequisiteGap: "Difference between coupled RGB primaries and decoupled HSI intensity",
          remTitle: "Decoupling Brightness from Color in HSI",
          remSummary:
            "Changing R, G, and B unequally alters hue. Converting to HSI isolates Intensity (I) so brightness/contrast adjustments leave colors true.",
          remAnalogy: "Turning up a lamp's dimmer (Intensity) shouldn't turn a red apple purple (Hue).",
          remQuestion: {
            prompt: "In the HSI model, which component captures the pure color independent of brightness?",
            choices: ["Hue", "Intensity", "Blue primary", "Kernel stride"],
            correctIndex: 0,
          },
        },
      ),
      concept(
        "cv-morphology-classification",
        "Morphological Processing & Prototype Classification",
        "advanced",
        "Erosion shrinks foreground regions and removes small speckles, Dilation expands regions and fills tiny holes; Opening (Erode→Dilate) smooths contours while Closing (Dilate→Erode) bridges narrow gaps.",
        "Erosion shaves off fuzz around a shape; Dilation puffs it out. Opening removes stray dots without permanently shrinking the main object.",
        [
          "Opening = Erosion followed by Dilation (removes small bright noise).",
          "Closing = Dilation followed by Erosion (fills small holes/gaps).",
          "Hit-or-Miss detects exact foreground+background structuring patterns; Minimum Distance classifies via Euclidean distance to class mean prototypes.",
        ],
        "In BAI515A Module 5, boundary extraction (A − (A ⊖ B)) and chain codes summarize object shapes cleanly for prototype matching.",
        {
          prompt: "What sequence of morphological operations defines 'Closing'?",
          choices: [
            "Erosion followed by Dilation",
            "Dilation followed by Erosion",
            "Two consecutive Erosions",
            "Fourier transform followed by Sobel",
          ],
          correctIndex: 1,
        },
        {
          prompt: "How does a Minimum Distance Classifier assign an unknown feature vector x?",
          choices: [
            "To the class whose mean prototype vector is closest in Euclidean distance",
            "To the largest image file",
            "Randomly across classes",
            "By applying median filtering",
          ],
          correctIndex: 0,
        },
      ),
    ],
  },
  {
    id: "bai586",
    match: ["bai586", "mini project", "miniproject", "srs", "viva"],
    goalTitle: "BAI586 — AIML Mini Project",
    rationale:
      "Covers VTU BAI586 CIE-only workflow: Problem & Literature Survey → SRS, Design & ML Pipeline → 7-Chapter Report & Viva Defense.",
    concepts: [
      concept(
        "proj-scope-design",
        "Problem Scope, Literature Survey & System Design",
        "intro",
        "A strong VTU Mini Project begins with a clear problem gap backed by peer-reviewed base papers, a formal SRS, and architecture/DFD diagrams before writing model code.",
        "Building an ML app without SRS and architecture diagrams is like wiring a building without a floor plan.",
        [
          "Teams have 1–4 members guided by an internal faculty mentor.",
          "Literature survey summarizes base papers, datasets, and limitations.",
          "Design includes System Architecture, Data Flow Diagrams (DFD), and UML diagrams.",
        ],
        "In BAI586, evaluators check whether your chosen AIML model (CV, NLP, or Tabular) genuinely fits the problem and dataset rather than overcomplicating a toy task.",
        {
          prompt: "What should Chapter 2 (Literature Survey) of a VTU Mini Project report establish?",
          choices: [
            "Summary of existing base papers, methods, and gaps motivating your work",
            "Full source code dump of every library",
            "Personal biography of team members",
            "Only screenshots of the login screen",
          ],
          correctIndex: 0,
        },
      ),
      concept(
        "proj-eval-viva",
        "ML Evaluation Metrics, Report & CIE Viva Defense",
        "core",
        "BAI586 is a 100% CIE course graded across Report (50%), Presentation (25%), and Individual Viva (25%), requiring clear metrics (Precision, Recall, F1, Confusion Matrix) and deep code understanding.",
        "Accuracy alone can lie on imbalanced data — Precision, Recall, and F1 show whether your model actually catches the target class.",
        [
          "Report marks are shared by the batch; Presentation and Viva are graded individually.",
          "Standard report spans 7 chapters: Intro, Lit Survey, SRS, Design, Implementation, Results, Conclusion.",
          "Be ready to explain and modify your core model/preprocessing code during Viva.",
        ],
        "A frequent mini-project viva trap is reporting 99% accuracy on a 99:1 imbalanced dataset without checking Recall or F1-score.",
        {
          prompt:
            "In VTU BAI586 CIE evaluation, which components are graded individually rather than uniformly for the team?",
          choices: [
            "Presentation and Viva Voce",
            "Cover page formatting only",
            "Binding color",
            "None — all marks are identical",
          ],
          correctIndex: 0,
          targetsMisconception: "Assuming team report marks guarantee individual viva grades",
        },
        {
          prompt: "Why is F1-score preferred over raw Accuracy on an imbalanced medical/fraud dataset?",
          choices: [
            "F1 balances Precision and Recall on the minority positive class",
            "Accuracy cannot be computed for binary classes",
            "F1 ignores false positives and false negatives",
            "F1 always equals 1.0",
          ],
          correctIndex: 0,
        },
        {
          misconception: "Relying solely on overall accuracy when classes are imbalanced",
          prerequisiteGap: "Precision, Recall, and F1-score trade-off",
          remTitle: "Why Accuracy Misleads on Imbalanced Data",
          remSummary:
            "If 98% of samples are negative, a dummy model predicting 'negative' always gets 98% accuracy but 0% recall. Precision and Recall expose this immediately.",
          remAnalogy:
            "A smoke detector that never rings is 'right' 99.9% of the days, yet fails its only job!",
          remQuestion: {
            prompt:
              "Which metric drops to 0 when a model predicts 'negative' for every sample in a fraud dataset?",
            choices: ["Recall (and F1-score)", "True Negative count", "Dataset size", "Training epochs"],
            correctIndex: 0,
          },
        },
      ),
    ],
  },
  {
    id: "brmk557",
    match: [
      "brmk557",
      "research methodology",
      "ipr",
      "patent",
      "copyright",
      "plagiarism",
      "geographical indication",
    ],
    goalTitle: "BRMK557 — Research Methodology & IPR",
    rationale:
      "Follows VTU BRMK557 modules: Research Ethics → Literature & Citations → Patents → Copyrights → Industrial Designs, GI & Case Studies.",
    concepts: [
      concept(
        "rm-ethics-plagiarism",
        "Research Ethics, Literature Review & Citations",
        "intro",
        "Engineering research demands honesty (avoiding Fabrication, Falsification, Plagiarism — FFP), fair authorship credit, and systematic synthesis of prior art via Web of Science or Google Scholar.",
        "Citing prior work is like giving credit on a relay race — you show where previous runners handed you the baton.",
        [
          "FFP (Fabrication, Falsification, Plagiarism) are the three core forms of research misconduct.",
          "Authorship requires substantial intellectual contribution, not honorary listing.",
          "Proper IEEE/APA citations prevent plagiarism and trace prior art.",
        ],
        "In BRMK557 Modules 1 & 2, distinguishing between direct quotation, paraphrasing (which still requires citation!), and original synthesis keeps student papers ethically sound.",
        {
          prompt: "Which three violations are universally classified as core research misconduct (FFP)?",
          choices: [
            "Fabrication, Falsification, and Plagiarism",
            "Formatting, Font size, and Pagination",
            "Filing, Funding, and Publishing",
            "Feedback, Filtering, and Prototyping",
          ],
          correctIndex: 0,
        },
      ),
      concept(
        "rm-patents-copyright",
        "Patents, Copyrights & Fair Use",
        "core",
        "Patents protect novel, non-obvious, industrially applicable inventions (typically 20 years), whereas Copyrights protect original expression (code, books, music) and allow limited Fair Use.",
        "A patent protects the underlying invention/mechanism; copyright protects the exact way you wrote or drew it.",
        [
          "Three patentability criteria: Novelty, Inventive Step (Non-obviousness), Industrial Applicability.",
          "Pure mathematical formulas, abstract ideas, or natural discoveries are non-patentable.",
          "Copyright protects expression, not ideas; Fair Use permits limited teaching/research commentary.",
        ],
        "A classic BRMK557 Module 3–4 pitfall is thinking you can patent a bare mathematical formula or copyright an abstract algorithm idea rather than its concrete expression.",
        {
          prompt: "Which three criteria must an invention satisfy to qualify for a patent?",
          choices: [
            "Novelty, Inventive Step (Non-obviousness), and Industrial Applicability",
            "Popularity, Low cost, and Aesthetics",
            "Copyright registration, ISBN, and DOI",
            "Secret code, Closed hardware, and Free license",
          ],
          correctIndex: 0,
          targetsMisconception: "Confusing copyrightable expression with patentable technical invention",
        },
        {
          prompt: "What does Copyright protect?",
          choices: [
            "Original expression of ideas (literary works, software code, art)",
            "Pure laws of nature",
            "Industrial manufacturing processes only",
            "Geographical origin of agricultural crops",
          ],
          correctIndex: 0,
        },
        {
          misconception: "Confusing Patent protection (inventions) with Copyright (expression)",
          prerequisiteGap: "Distinguishing functional technical inventions from creative expression",
          remTitle: "Patents vs Copyrights at a Glance",
          remSummary:
            "Patents cover functional technical inventions (20 years, requires novelty & filing); Copyright covers original expression automatically upon creation.",
          remAnalogy:
            "A new coffee-brewing mechanism gets a patent; the illustrated instruction booklet gets copyright.",
          remQuestion: {
            prompt: "Which form of IP protects a newly invented mechanical braking mechanism?",
            choices: ["Patent", "Copyright", "Geographical Indication", "Trade secret only"],
            correctIndex: 0,
          },
        },
      ),
      concept(
        "rm-designs-gi-cases",
        "Industrial Designs, GI & Landmark Patent Cases",
        "advanced",
        "Industrial Designs protect ornamental visual shape/pattern, Geographical Indications (GI) protect region-linked quality (e.g. Darjeeling Tea), and the Turmeric/Neem/Basmati cases stopped biopiracy of Indian traditional knowledge.",
        "GI ties a product's reputation to its homeland; traditional knowledge cases proved 'prior art' already existed in ancient Indian texts.",
        [
          "Industrial Design protects aesthetic appearance (initial 10 years, extendable by 5 in India).",
          "GI protects community goods tied to geography (Mysore Silk, Darjeeling Tea).",
          "CSIR overturned the Turmeric wound-healing patent by presenting documented Sanskrit/Indian prior art.",
        ],
        "In BRMK557 Module 5, Apple vs Samsung illustrates design patent disputes in consumer hardware, while Turmeric, Neem, and Basmati highlight defending prior art.",
        {
          prompt:
            "How did India's CSIR successfully challenge the US patent on Turmeric's wound-healing properties?",
          choices: [
            "By proving existing documented prior art in traditional Indian medical literature",
            "By changing the color of turmeric",
            "By filing a copyright claim",
            "By banning spice exports",
          ],
          correctIndex: 0,
        },
      ),
    ],
  },
  {
    id: "bcs508",
    match: ["bcs508", "environmental", "e-waste", "ewaste", "sdg", "pollution", "solid waste"],
    goalTitle: "BCS508 — Environmental Studies & E-Waste Management",
    rationale:
      "Follows VTU BCS508 modules: Ecosystems & SDGs → Water & Energy → Pollution → Solid Waste Management → Environmental Acts & E-Waste Rules.",
    concepts: [
      concept(
        "evs-sdg-energy",
        "Ecosystems, 17 SDGs & Renewable Energy",
        "intro",
        "Ecosystems link biotic and abiotic components across forest, desert, wetland, and marine biomes, while the 17 UN SDGs guide clean water, affordable renewable energy (solar, wind, hydrogen), and climate action.",
        "An ecosystem is a self-balancing web; breaking one strand (like water quality or pollinators) ripples across every species.",
        [
          "Abiotic (sunlight, water, soil) + Biotic (producers, consumers, decomposers) form an ecosystem.",
          "Fluoride excess in groundwater causes dental/skeletal fluorosis.",
          "Solar, wind, and green hydrogen reduce fossil-fuel greenhouse emissions.",
        ],
        "In BCS508 Modules 1 & 2, understanding both ecological structure and practical Indian water/energy challenges (water-borne diseases, fluoride contamination, solar/wind potential) is key.",
        {
          prompt: "Excess fluoride in drinking water primarily leads to which health condition?",
          choices: [
            "Dental and skeletal fluorosis",
            "Color blindness",
            "Noise-induced hearing loss",
            "Hypothermia",
          ],
          correctIndex: 0,
        },
      ),
      concept(
        "evs-ewaste-laws",
        "E-Waste Hazards, Rules 2022 & Environmental Acts",
        "core",
        "Discarded electronics leach toxic heavy metals (Lead, Mercury, Cadmium) and PCBs; India's E-Waste Management Rules (2022) enforce Extended Producer Responsibility (EPR) alongside the EPA (1986), Water Act (1974), and Air Act (1981).",
        "Throwing a smartphone into regular trash is like burying a tiny chemical factory — EPR makes manufacturers responsible for safely recycling it.",
        [
          "Toxic e-waste hazards: Lead (nervous system), Mercury (brain/kidney), Cadmium (lungs/bones).",
          "Key Indian legislation: Water Act (1974), Air Act (1981), Environment Protection Act (1986).",
          "E-Waste Rules 2022 mandate Extended Producer Responsibility (EPR) targets and authorized recyclers.",
        ],
        "A common BCS508 exam trap is confusing municipal Solid Waste Management Rules (2016) with E-Waste Management Rules (2022) and Extended Producer Responsibility (EPR).",
        {
          prompt: "Under India's E-Waste Management Rules (2022), what does EPR stand for?",
          choices: [
            "Extended Producer Responsibility",
            "Electronic Power Regulation",
            "Environmental Pollution Registry",
            "Energy Production Ratio",
          ],
          correctIndex: 0,
          targetsMisconception: "Overlooking producer responsibility in electronic waste legislation",
        },
        {
          prompt: "In which year was India's umbrella Environment Protection Act (EPA) enacted?",
          choices: ["1974", "1981", "1986", "2016"],
          correctIndex: 2,
        },
        {
          misconception: "Treating e-waste as ordinary biodegradable municipal solid waste",
          prerequisiteGap: "Heavy-metal toxicity (Pb, Hg, Cd) in circuit boards and batteries",
          remTitle: "Why E-Waste Needs Separate Recycling",
          remSummary:
            "Circuit boards, solder, and batteries contain Lead, Mercury, and Cadmium that persist in soil and groundwater unless recovered by authorized e-waste recyclers.",
          remAnalogy: "Composting handles banana peels, never lead-soldered circuit boards.",
          remQuestion: {
            prompt: "Which toxic heavy metals are commonly leached from improperly dumped e-waste?",
            choices: [
              "Lead, Mercury, and Cadmium",
              "Nitrogen and Oxygen",
              "Sodium chloride and Sugar",
              "Calcium carbonate only",
            ],
            correctIndex: 0,
          },
        },
      ),
    ],
  },
];

// Find a verified VTU KB topic matching a subjectId or goal text.
export function findVtuTopic(subjectIdOrGoal: string): KBTopic | null {
  const q = subjectIdOrGoal.toLowerCase();
  return VTU_TOPICS.find((t) => t.id === q || t.match.some((m) => q.includes(m))) ?? null;
}
