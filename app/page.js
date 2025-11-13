"use client";

import { useMemo, useState } from "react";

const initialMessages = [
  {
    id: "intro",
    sender: "archie",
    text:
      "Hello, I'm Archie — your dedicated AI architect. Share your desired style, total square footage, bedroom and bathroom counts, must-have features, and lot size so we can craft your perfect blueprint.",
    type: "text"
  },
  {
    id: "prompt",
    sender: "archie",
    text:
      "Whenever you're ready, let me know your first house request and we'll design it together.",
    type: "text"
  }
];

function normalize(value) {
  return (value || "").toString().trim();
}

function buildClarifyingPrompts(requirements) {
  const prompts = [];
  const features = normalize(requirements.keyFeatures).toLowerCase();
  const lot = normalize(requirements.lotSize).toLowerCase();
  const sqft = Number(requirements.squareFootage) || 0;
  const bedrooms = Number(requirements.bedrooms) || 0;

  if (!features.includes("office") && !features.includes("study")) {
    prompts.push({
      id: "workspace",
      question:
        "Do you need a dedicated home office or studio space integrated into the plan?"
    });
  }

  if (!features.includes("outdoor") && !features.includes("patio") && !features.includes("terrace")) {
    prompts.push({
      id: "outdoorLiving",
      question:
        "How important are outdoor living spaces such as covered patios, decks, or rooftop terraces for you?"
    });
  }

  if (!lot.includes("slope") && !lot.includes("narrow") && !lot.includes("wide")) {
    prompts.push({
      id: "siteContext",
      question:
        "Is there anything unique about the lot — slope, views, solar orientation — that we should respond to?"
    });
  }

  if (sqft >= 2600 || bedrooms >= 4) {
    prompts.push({
      id: "secondLevel",
      question:
        "Would you like the secondary bedrooms gathered on an upper level, or should we keep the plan mostly on one floor?"
    });
  }

  if (!features.includes("garage")) {
    prompts.push({
      id: "garage",
      question:
        "Should we include an attached garage or workshop bay? If so, let me know the vehicle count."
    });
  }

  if (prompts.length === 0) {
    prompts.push({
      id: "lifestyle",
      question:
        "Describe any daily routines or hobbies we should plan around — entertaining, wellness, multigenerational living, or anything else."
    });
  }

  return prompts;
}

const CELL_WIDTH = 28;

function wrapCellContent(text) {
  const words = normalize(text).split(/\s+/);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    if (!word) {
      return;
    }
    if ((current + " " + word).trim().length > CELL_WIDTH - 2) {
      if (current) {
        lines.push(current.trim());
      }
      current = word;
    } else {
      current = `${current} ${word}`.trim();
    }
  });

  if (current) {
    lines.push(current.trim());
  }

  return lines.length ? lines : [""];
}

function renderRow(cells) {
  const wrapped = cells.map((cell) => wrapCellContent(cell));
  const maxLines = Math.max(...wrapped.map((cell) => cell.length));

  const lines = [];
  const divider =
    "+" + cells.map(() => "-".repeat(CELL_WIDTH)).join("+") + "+";
  lines.push(divider);
  for (let rowIndex = 0; rowIndex < maxLines; rowIndex += 1) {
    const segments = cells.map((_, colIdx) => {
      const textLine = wrapped[colIdx][rowIndex] || "";
      const padding = CELL_WIDTH - textLine.length - 2;
      return `| ${textLine}${" ".repeat(Math.max(0, padding))}`;
    });
    lines.push(segments.join("") + "|");
  }
  return { lines, divider };
}

function createFloorPlan(specs, clarifications, adjustments) {
  const style = normalize(specs.style) || "Contemporary";
  const sqft = Number(specs.squareFootage) || 2200;
  const bedrooms = Math.max(1, Number(specs.bedrooms) || 3);
  const bathrooms = Math.max(1, Number(specs.bathrooms) || 2);
  const lot = normalize(specs.lotSize) || "typical lot";
  const joinedClarifications = Object.values(clarifications).join(" ").toLowerCase();
  const adjustmentNotes = adjustments.length
    ? adjustments.join(" • ")
    : "";
  const combinedFeatures = `${normalize(specs.keyFeatures)} ${joinedClarifications} ${adjustmentNotes}`.toLowerCase();
  const floors = sqft >= 2600 || bedrooms >= 4 ? 2 : 1;
  const hasGarage =
    combinedFeatures.includes("garage") ||
    combinedFeatures.includes("carport") ||
    combinedFeatures.includes("workshop");
  const wantsOutdoor =
    combinedFeatures.includes("patio") ||
    combinedFeatures.includes("terrace") ||
    combinedFeatures.includes("courtyard") ||
    combinedFeatures.includes("deck") ||
    combinedFeatures.includes("garden");
  const wantsOffice =
    combinedFeatures.includes("office") ||
    combinedFeatures.includes("studio") ||
    combinedFeatures.includes("study") ||
    clarifications.workspace;

  const kitchenDims = sqft > 2600 ? "17' x 15'" : sqft > 2000 ? "15' x 13'" : "13' x 12'";
  const livingDims = sqft > 2800 ? "22' x 20'" : "19' x 18'";
  const diningDims = sqft > 2400 ? "15' x 13'" : "13' x 12'";
  const garageDims = hasGarage
    ? bedrooms >= 4
      ? "3-car | 34' x 24'"
      : "2-car | 24' x 22'"
    : null;
  const bedroomSummaryLines = [];
  bedroomSummaryLines.push(`Primary suite: soaking bath, walk-in closet`);
  if (bedrooms > 1) {
    bedroomSummaryLines.push(
      `Secondary suites: ${bedrooms - 1} rooms clustered with shared lounge`
    );
  }
  if (bathrooms > bedrooms) {
    bedroomSummaryLines.push(`Bath count exceeds bedrooms for guest comfort`);
  }
  if (clarifications.secondLevel) {
    bedroomSummaryLines.push(`Owner preference: ${clarifications.secondLevel}`);
  }
  if (adjustmentNotes) {
    bedroomSummaryLines.push(`Adjustments: ${adjustmentNotes}`);
  }

  const rows = [
    wantsOutdoor
      ? [
          `Front terrace & arrival court\nFramed views across ${lot}`,
          `Double-height foyer\nArt niche + floating stair`,
          `Covered outdoor lounge\nSliding panels to great room`
        ]
      : [
          `Sheltered entry vestibule\n${style} detailing`,
          `Double-height foyer\nClear sightline to rear yard`,
          `Arrival bench & closet\nGuest powder nearby`
        ],
    [
      `Great room nucleus\n${livingDims} with fireplace\nBuilt-in media wall`,
      `Dining gallery\n${diningDims} adjacent to kitchen\nPocket doors for service`,
      wantsOffice
        ? `Glass-enclosed studio\nAcoustic panels + library wall`
        : `Flexible lounge\nConvertible guest suite / media`
    ],
    [
      `Chef's kitchen\n${kitchenDims} island for 6\nButler's run to dining`,
      `Scullery & pantry\nBack kitchen + laundry spine\nMudroom connection`,
      hasGarage
        ? `Garage & workshop\n${garageDims}\nDrop zone + gear lockers`
        : `Outdoor living spine\nSummer kitchen + fireplace\nLinear lap pool option`
    ],
    [
      `Private bedroom wing\n${bedroomSummaryLines.join("\n")}`,
      floors > 1
        ? `Stair hall to loft + balcony\nChildren's retreat on upper level`
        : `Single-level circulation\nWide hallway for accessibility`,
      floors > 1
        ? `Upper loft lounge\nViews over great room void`
        : `Rear yard connection\nPocket garden & herb wall`
    ]
  ];

  const renderedRows = rows.map((cells) => renderRow(cells));
  const finalLines = [];
  renderedRows.forEach((row, idx) => {
    finalLines.push(row.lines[0]);
    finalLines.push(...row.lines.slice(1));
    if (idx === renderedRows.length - 1) {
      finalLines.push(row.divider);
    }
  });

  const legend = [
    `Style direction: ${style}`,
    `Square footage target: ~${sqft.toLocaleString()} sq ft across ${floors} level${floors > 1 ? "s" : ""}`,
    `Bedrooms/Bathrooms: ${bedrooms} / ${bathrooms}`,
    wantsOutdoor
      ? "Outdoor emphasis: integrated terraces and courtyard-ready setbacks"
      : "Outdoor emphasis: optional patio expansion available",
    wantsOffice
      ? "Dedicated workspace captured near the public zone"
      : "Workspace provision: convertible flex lounge when needed",
    hasGarage ? `Garage strategy: ${garageDims}` : "No attached garage requested; focus on landscape buffer",
    `Lot response: ${lot}`
  ];

  return {
    ascii: finalLines.join("\n"),
    legend: legend.join("\n• "),
    meta: {
      style,
      sqft,
      floors,
      bedrooms,
      bathrooms,
      hasGarage,
      wantsOutdoor,
      wantsOffice,
      lot,
      adjustments
    }
  };
}

function createThreeDDescription(specs, clarifications, meta) {
  const { style, sqft, floors, bedrooms, bathrooms, hasGarage, wantsOutdoor, lot, adjustments } =
    meta;
  const outdoorPref =
    clarifications.outdoorLiving ||
    clarifications.siteContext ||
    (wantsOutdoor ? "Strong connection to outdoor living." : "");
  const workspacePref = clarifications.workspace || "";
  const adjustmentLine = adjustments.length
    ? `You asked me to incorporate: ${adjustments.join("; ")}.`
    : "";

  const levelIntro =
    floors > 1
      ? "This residence unfolds across two levels, with a dramatic double-height great room anchoring the composition."
      : "This residence lives entirely on one generous level, emphasizing fluid circulation and barrier-free comfort.";

  const exteriorNarrative = [
    `Approach the ${style.toLowerCase()} home along a gently landscaped forecourt shaped by the ${lot}.`,
    "The façade layers warm cladding with sleek glazing, framing the recessed entry canopy.",
    wantsOutdoor
      ? "Timber soffits run from the front porch through to the rear terrace, visually stitching indoor and outdoor rooms."
      : "Tall windows punctuate the primary façade to harvest daylight, while subtle shadow boxes add depth."
  ]
    .filter(Boolean)
    .join(" ");

  const mainLevel = [
    "Step inside to a sun-washed foyer where a floating stair and art wall set the tone.",
    "Beyond, the great room stretches front-to-back, combining a fireplace lounge with views to the rear garden.",
    "The kitchen tucks to one side with an oversized island, concealed scullery, and direct service route to the dining gallery.",
    workspacePref
      ? `A glazed studio sits off the main living zone, answering your request for "${workspacePref}".`
      : "A flexible lounge adjacent to the foyer adapts between media, guest, or wellness uses.",
    hasGarage
      ? "From the garage entry, a mudroom with built-in storage flows into the laundry spine for pragmatic arrivals."
      : "A side-entry mud alcove keeps daily clutter streamlined near the service core.",
    adjustmentLine
  ]
    .filter(Boolean)
    .join(" ");

  const privateRealm = [
    "The primary suite occupies the quiet rear corner with layered privacy, dual walk-in wardrobes, and a spa bath overlooking a private garden.",
    bedrooms > 1
      ? `Secondary bedrooms cluster around a shared loft lounge, giving each member personal space while maintaining connection.`
      : "",
    bathrooms > bedrooms
      ? "Additional baths ensure guests and family always have a dedicated suite."
      : ""
  ]
    .filter(Boolean)
    .join(" ");

  const upperLevel =
    floors > 1
      ? "Ascend the sculptural stair to the upper level where a bridge overlooks the great room. The loft lounge frames backyard vistas, with secondary suites branching to either side. A roof deck or reading nook captures the best solar exposure."
      : "";

  const landscape = wantsOutdoor
    ? "Outdoors, a covered terrace, linear pool option, and herb courtyard interlock with the interior, ensuring alfresco dining is effortless."
    : "Outside, soft landscaping buffers the home and offers room for future patio expansion or a contemplative garden.";

  return [
    exteriorNarrative,
    levelIntro,
    mainLevel,
    privateRealm,
    upperLevel,
    outdoorPref,
    landscape
  ]
    .filter((segment) => normalize(segment).length)
    .join("\n\n");
}

function createPythonScript(specs, clarifications, meta) {
  const { style, sqft, floors, hasGarage, wantsOutdoor, bedrooms } = meta;
  const combinedClarifications = Object.values(clarifications)
    .map((answer) => answer || "")
    .join(" ")
    .toLowerCase();
  const includesCourtyard =
    wantsOutdoor ||
    combinedClarifications.includes("courtyard") ||
    combinedClarifications.includes("garden");

  const footprintPerLevel = sqft / floors;
  const footprintWidth = Math.max(34, Math.round(Math.sqrt(footprintPerLevel * 0.65)));
  const footprintDepth = Math.max(
    32,
    Math.round(footprintPerLevel / Math.max(footprintWidth, 1))
  );
  const levelHeight = style.toLowerCase().includes("modern") ? 11 : 10;
  const roofPitch = style.toLowerCase().includes("modern") ? 16 : 28;
  const garageWidth = hasGarage ? (bedrooms >= 4 ? 32 : 24) : 0;
  const garageDepth = hasGarage ? 24 : 0;
  const courtyardWidth = includesCourtyard ? Math.round(footprintWidth * 0.4) : 0;
  const courtyardDepth = includesCourtyard ? Math.round(footprintDepth * 0.35) : 0;

  return `#!/usr/bin/env python3
\"\"\"Simple 3D massing model for the Archie-designed residence.\"\"\"

import math
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

STYLE_LABEL = "${style}"
LEVELS = ${floors}
FOOTPRINT_WIDTH = ${footprintWidth}
FOOTPRINT_DEPTH = ${footprintDepth}
LEVEL_HEIGHT = ${levelHeight}
ROOF_PITCH = ${roofPitch}

def prism(x, y, z, width, depth, height):
    \"\"\"Return faces for a rectangular prism starting at (x, y, z).\"\"\"
    return [
        [(x, y, z), (x + width, y, z), (x + width, y + depth, z), (x, y + depth, z)],
        [(x, y, z + height), (x + width, y, z + height), (x + width, y + depth, z + height), (x, y + depth, z + height)],
        [(x, y, z), (x + width, y, z), (x + width, y, z + height), (x, y, z + height)],
        [(x + width, y, z), (x + width, y + depth, z), (x + width, y + depth, z + height), (x + width, y, z + height)],
        [(x, y + depth, z), (x + width, y + depth, z), (x + width, y + depth, z + height), (x, y + depth, z + height)],
        [(x, y, z), (x, y + depth, z), (x, y + depth, z + height), (x, y, z + height)]
    ]

fig = plt.figure(figsize=(10, 7))
ax = fig.add_subplot(111, projection="3d")
ax.set_title(f"{STYLE_LABEL} Residence Massing", pad=24, fontsize=14)

main_shell = prism(0, 0, 0, FOOTPRINT_WIDTH, FOOTPRINT_DEPTH, LEVELS * LEVEL_HEIGHT)
ax.add_collection3d(Poly3DCollection(main_shell, facecolors="#9ec5fe", edgecolors="#1d4ed8", linewidths=0.8, alpha=0.65))

# Roof plane
roof_height = LEVELS * LEVEL_HEIGHT + ROOF_PITCH / 12 * (FOOTPRINT_WIDTH / 2)
roof = [
    (0, 0, LEVELS * LEVEL_HEIGHT),
    (FOOTPRINT_WIDTH, 0, LEVELS * LEVEL_HEIGHT),
    (FOOTPRINT_WIDTH, FOOTPRINT_DEPTH, LEVELS * LEVEL_HEIGHT),
    (0, FOOTPRINT_DEPTH, LEVELS * LEVEL_HEIGHT)
]
ridge = FOOTPRINT_WIDTH / 2
roof_faces = [
    [roof[0], roof[1], (FOOTPRINT_WIDTH, FOOTPRINT_DEPTH / 2, roof_height), (0, FOOTPRINT_DEPTH / 2, roof_height)],
    [roof[1], roof[2], (FOOTPRINT_WIDTH, FOOTPRINT_DEPTH / 2, roof_height)],
    [roof[2], roof[3], (0, FOOTPRINT_DEPTH / 2, roof_height)],
    [roof[3], roof[0], (0, FOOTPRINT_DEPTH / 2, roof_height)]
]
ax.add_collection3d(Poly3DCollection(roof_faces, facecolors="#1d4ed8", edgecolors="#0f172a", alpha=0.35))

${hasGarage ? `garage = prism(FOOTPRINT_WIDTH, FOOTPRINT_DEPTH * 0.35, 0, ${garageWidth}, ${garageDepth}, LEVEL_HEIGHT * 0.75)
ax.add_collection3d(Poly3DCollection(garage, facecolors="#c4d7f5", edgecolors="#1e293b", linewidths=0.6, alpha=0.6))` : ""}

${includesCourtyard ? `courtyard = prism(FOOTPRINT_WIDTH * 0.3, FOOTPRINT_DEPTH * 0.35, 0, ${courtyardWidth}, ${courtyardDepth}, 0.2)
ax.add_collection3d(Poly3DCollection(courtyard, facecolors="#c0fdf2", edgecolors="#0f766e", linewidths=0.4, alpha=0.4))` : ""}

ax.set_xlabel("Width (ft)")
ax.set_ylabel("Depth (ft)")
ax.set_zlabel("Height (ft)")
ax.set_box_aspect((FOOTPRINT_WIDTH + ${hasGarage ? garageWidth : 0}, FOOTPRINT_DEPTH, LEVELS * LEVEL_HEIGHT * 0.8))

padding = 6
ax.set_xlim(-padding, FOOTPRINT_WIDTH + ${hasGarage ? garageWidth : 0} + padding)
ax.set_ylim(-padding, FOOTPRINT_DEPTH + padding)
ax.set_zlim(0, LEVELS * LEVEL_HEIGHT + ROOF_PITCH)

ax.view_init(elev=22, azim=310)
plt.tight_layout()
plt.show()
`;
}

function RequirementForm({ onSubmit }) {
  const [form, setForm] = useState({
    style: "",
    squareFootage: "",
    bedrooms: "3",
    bathrooms: "2",
    keyFeatures: "",
    lotSize: ""
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      style: normalize(form.style),
      squareFootage: Number(form.squareFootage) || "",
      bedrooms: Number(form.bedrooms) || "",
      bathrooms: Number(form.bathrooms) || "",
      keyFeatures: normalize(form.keyFeatures),
      lotSize: normalize(form.lotSize)
    });
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div className="form-grid two">
        <label>
          Architectural style or inspiration
          <input
            name="style"
            value={form.style}
            onChange={handleChange}
            placeholder="e.g., Modern Scandinavian, Craftsman"
            required
          />
        </label>
        <label>
          Target square footage
          <input
            name="squareFootage"
            type="number"
            min="500"
            step="50"
            value={form.squareFootage}
            onChange={handleChange}
            placeholder="e.g., 2800"
            required
          />
        </label>
      </div>
      <div className="form-grid two">
        <label>
          Bedrooms
          <input
            name="bedrooms"
            type="number"
            min="1"
            max="8"
            value={form.bedrooms}
            onChange={handleChange}
            placeholder="e.g., 4"
            required
          />
        </label>
        <label>
          Bathrooms
          <input
            name="bathrooms"
            type="number"
            min="1"
            max="7"
            value={form.bathrooms}
            onChange={handleChange}
            placeholder="e.g., 3.5"
            required
          />
        </label>
      </div>
      <label>
        Must-have features
        <textarea
          name="keyFeatures"
          rows={3}
          value={form.keyFeatures}
          onChange={handleChange}
          placeholder="List key rooms, amenities, sustainability goals, etc."
        />
      </label>
      <label>
        Lot size or context
        <input
          name="lotSize"
          value={form.lotSize}
          onChange={handleChange}
          placeholder="e.g., 70' x 140' urban lot, sloping hillside, waterfront"
        />
      </label>
      <button className="primary" type="submit">
        Share my requirements
      </button>
    </form>
  );
}

export default function HomePage() {
  const [messages, setMessages] = useState(initialMessages);
  const [phase, setPhase] = useState("requirements");
  const [requirements, setRequirements] = useState(null);
  const [clarifyingPrompts, setClarifyingPrompts] = useState([]);
  const [clarifyIndex, setClarifyIndex] = useState(0);
  const [clarificationAnswers, setClarificationAnswers] = useState({});
  const [userInput, setUserInput] = useState("");
  const [adjustments, setAdjustments] = useState([]);
  const [adjustmentDraft, setAdjustmentDraft] = useState("");
  const [floorPlan, setFloorPlan] = useState(null);
  const [threeDDescription, setThreeDDescription] = useState("");
  const [pythonScript, setPythonScript] = useState("");

  const appendMessage = (message) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, ...message }]);
  };

  const handleRequirementsSubmit = (values) => {
    setRequirements(values);
    appendMessage({
      sender: "user",
      text: `Here are my requirements:\n• Style: ${values.style}\n• Square footage: ${values.squareFootage}\n• Bedrooms: ${values.bedrooms}\n• Bathrooms: ${values.bathrooms}\n• Key features: ${values.keyFeatures || "—"}\n• Lot context: ${values.lotSize || "—"}`,
      type: "text"
    });
    const prompts = buildClarifyingPrompts(values);
    setClarifyingPrompts(prompts);
    setClarifyIndex(0);
    setPhase("clarifying");
    appendMessage({
      sender: "archie",
      text: "Thanks — let's fine-tune the vision with a couple of quick clarifications.",
      type: "text"
    });
    appendMessage({
      sender: "archie",
      text: prompts[0].question,
      type: "text"
    });
  };

  const handleUserResponse = (event) => {
    event.preventDefault();
    const trimmed = normalize(userInput);
    if (!trimmed) {
      return;
    }
    appendMessage({ sender: "user", text: trimmed, type: "text" });
    const currentPrompt = clarifyingPrompts[clarifyIndex];
    const nextAnswers = {
      ...clarificationAnswers,
      [currentPrompt.id]: trimmed
    };
    setClarificationAnswers(nextAnswers);
    setUserInput("");

    if (clarifyIndex + 1 < clarifyingPrompts.length) {
      const nextIndex = clarifyIndex + 1;
      setClarifyIndex(nextIndex);
      appendMessage({
        sender: "archie",
        text: clarifyingPrompts[nextIndex].question,
        type: "text"
      });
    } else {
      appendMessage({
        sender: "archie",
        text: "Perfect — I have enough context to draft the floor plan. One moment.",
        type: "text"
      });
      const plan = createFloorPlan(requirements, nextAnswers, adjustments);
      setFloorPlan(plan);
      appendMessage({
        sender: "archie",
        text: plan.ascii,
        type: "floorplan"
      });
      appendMessage({
        sender: "archie",
        text: `Legend:\n• ${plan.legend}`,
        type: "text"
      });
      appendMessage({
        sender: "archie",
        text: "Review this 2D layout and either approve it or share adjustments you'd like me to incorporate.",
        type: "text"
      });
      setPhase("planApproval");
    }
  };

  const regeneratePlanWithAdjustments = (notes) => {
    const updatedAdjustments = [...adjustments, notes];
    setAdjustments(updatedAdjustments);
    appendMessage({
      sender: "user",
      text: `Adjustment request: ${notes}`,
      type: "text"
    });
    const plan = createFloorPlan(requirements, clarificationAnswers, updatedAdjustments);
    setFloorPlan(plan);
    appendMessage({
      sender: "archie",
      text: "Updated 2D layout reflecting your notes:",
      type: "text"
    });
    appendMessage({
      sender: "archie",
      text: plan.ascii,
      type: "floorplan"
    });
    appendMessage({
      sender: "archie",
      text: `Legend:\n• ${plan.legend}`,
      type: "text"
    });
    appendMessage({
      sender: "archie",
      text: "Let me know if you need further tweaks or approve the floor plan when it's ready.",
      type: "text"
    });
  };

  const handleApprovePlan = () => {
    if (!floorPlan) return;
    appendMessage({
      sender: "user",
      text: "I approve the 2D floor plan.",
      type: "text"
    });
    const description = createThreeDDescription(requirements, clarificationAnswers, floorPlan.meta);
    setThreeDDescription(description);
    appendMessage({
      sender: "archie",
      text:
        "Walking through the approved plan in three dimensions:\n\n" +
        description,
      type: "text"
    });
    const script = createPythonScript(requirements, clarificationAnswers, floorPlan.meta);
    setPythonScript(script);
    appendMessage({
      sender: "archie",
      text:
        "Here's a Python script using Matplotlib to visualize the exterior massing:",
      type: "text"
    });
    appendMessage({
      sender: "archie",
      text: script,
      type: "code"
    });
    setPhase("complete");
  };

  const canCollectClarifications = phase === "clarifying" && clarifyingPrompts.length;

  const adjustmentInterface =
    phase === "planApproval" ? (
      <div className="form-card">
        <div className="form-grid">
          <label>
            Adjustment notes (optional)
            <textarea
              rows={3}
              value={adjustmentDraft}
              onChange={(event) => setAdjustmentDraft(event.target.value)}
              placeholder="Describe refinements — e.g., move the primary suite downstairs, expand outdoor living, add a prep kitchen."
            />
          </label>
        </div>
        <div className="actions">
          <button
            className="primary"
            type="button"
            onClick={handleApprovePlan}
            disabled={!floorPlan}
          >
            Approve 2D plan
          </button>
          <button
            className="secondary"
            type="button"
            onClick={() => {
              const notes = normalize(adjustmentDraft);
              if (!notes) return;
              regeneratePlanWithAdjustments(notes);
              setAdjustmentDraft("");
            }}
          >
            Request updates
          </button>
        </div>
        <p className="muted">
          I&apos;ll regenerate the plan with any adjustments before moving into the 3D narrative and visualization.
        </p>
      </div>
    ) : null;

  return (
    <main>
      <header>
        <h1>Archie · AI Blueprint Architect</h1>
        <p className="muted">
          I guide you from requirements to refined floor plans, immersive 3D walkthroughs, and visual massing diagrams — all tailored to your vision.
        </p>
      </header>

      <section className="grid">
        <div className="surface chat">
          {messages.map((message) => (
            <div className="message" key={message.id}>
              <div className={`avatar ${message.sender}`}>
                {message.sender === "archie" ? "A" : "U"}
              </div>
              {message.type === "floorplan" ? (
                <pre className="floormap">{message.text}</pre>
              ) : message.type === "code" ? (
                <code className="block">{message.text}</code>
              ) : (
                <div className={`bubble ${message.sender === "archie" ? "archie" : ""}`}>
                  {message.text}
                </div>
              )}
            </div>
          ))}

          {canCollectClarifications && (
            <form className="input-row" onSubmit={handleUserResponse}>
              <textarea
                rows={3}
                value={userInput}
                onChange={(event) => setUserInput(event.target.value)}
                placeholder="Type your answer here..."
                required
              />
              <button className="primary" type="submit">
                Send
              </button>
            </form>
          )}

          {adjustmentInterface}
        </div>

        {phase === "requirements" && (
          <div className="surface form-card">
            <RequirementForm onSubmit={handleRequirementsSubmit} />
          </div>
        )}
      </section>
    </main>
  );
}
