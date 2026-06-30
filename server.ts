import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { Issue, Citizen, Challenge, PredictiveInsight, Comment } from "./src/types";

const app = express();
const PORT = 3000;

// Enable JSON bodies up to 20MB for image base64 uploads
app.use(express.json({ limit: "20mb" }));

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined. AI features will fallback to rule-based mock responses.");
}

const DB_PATH = path.join(process.cwd(), "db_store.json");

// Bounding box for CivicCity SVG mapping
// Lat: 40.7000 to 40.7300, Lng: -74.0200 to -73.9800
const DEFAULT_ISSUES: Issue[] = [
  {
    id: "issue-1",
    title: "Major Pothole on Main St Crossing",
    description: "Extremely deep pothole right in the middle of Main St and 5th Ave. Vehicles are constantly swerving to avoid it, causing near-misses. It is especially hazardous at night due to poor lighting around that intersection.",
    category: "Roads & Traffic",
    status: "Submitted",
    severity: "High",
    latitude: 40.7180,
    longitude: -73.9980,
    locationName: "Main St & 5th Ave Intersection",
    reportedBy: "amelia.chen@example.com",
    reportedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    validations: ["marcus.vance@example.com", "elena.r@example.com"],
    fakes: [],
    comments: [
      {
        id: "c-1",
        userName: "Marcus Vance",
        userEmail: "marcus.vance@example.com",
        text: "Nearly damaged my front suspension hitting this last night. This needs urgent repairs before an accident occurs!",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: false,
      },
    ],
    aiAnalysis: {
      suggestedCategory: "Roads & Traffic",
      suggestedSeverity: "High",
      estimatedResolutionDays: 4,
      primaryDepartment: "Department of Transportation",
      riskFactors: "Swerving vehicles create a severe risk of head-on collisions. High susceptibility to pedestrian tripping during evening hours.",
      actionPlan: "Dispatch temporary cold-asphalt patch crew within 24 hours. Queue for full-depth mill and resurfacing by regional road maintenance division.",
    },
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Issue reported by citizen Amelia Chen.",
      },
    ],
  },
  {
    id: "issue-2",
    title: "Vandalized Streetlights and Electrical Panel",
    description: "Several streetlights on Oak Boulevard have been completely dark for over a week. The main electrical junction box near Oak Park entrance appears to have been vandalized with the door left wide open and wiring exposed.",
    category: "Streetlights & Electricity",
    status: "In Progress",
    severity: "Critical",
    latitude: 40.7110,
    longitude: -74.0120,
    locationName: "Oak Boulevard, near Entrance 2",
    reportedBy: "marcus.vance@example.com",
    reportedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    validations: ["amelia.chen@example.com", "sarah.j@example.com", "elena.r@example.com"],
    fakes: [],
    comments: [
      {
        id: "c-2",
        userName: "Sarah Jenkins",
        userEmail: "sarah.j@example.com",
        text: "The exposed wiring is a major shock risk for kids playing in the park. Thank you for reporting this!",
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: false,
      },
      {
        id: "c-3",
        userName: "Officer Davis (City Power)",
        userEmail: "davis@citypower.gov",
        text: "Emergency response team has secured the panel and covered the exposed wiring. Full electrical grid restoration for these streetlights is currently scheduled.",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: true,
      },
    ],
    aiAnalysis: {
      suggestedCategory: "Streetlights & Electricity",
      suggestedSeverity: "Critical",
      estimatedResolutionDays: 2,
      primaryDepartment: "Municipal Utilities Board",
      riskFactors: "Exposed high-voltage wires present immediate lethal hazard. Prolonged darkness increases vulnerability to local crime and decreases pedestrian security.",
      actionPlan: "First-responder unit dispatched to wrap and lock junction box. Power crew scheduled to replace vandalized breakers and bulbs.",
    },
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Reported by Marcus Vance.",
      },
      {
        status: "Verified",
        updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Verified by community vote. Reached threshold of 3 confirmations.",
      },
      {
        status: "In Progress",
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        note: "City crew dispatched. Junction box secured; scheduling light replacements.",
      },
    ],
  },
  {
    id: "issue-3",
    title: "Overflowing Dumpsters & Illegal Dumping near Market",
    description: "The commercial recycling bins behind Market Square are overflowing onto the sidewalks. People have started piling cardboard, old furniture, and household waste next to them, creating a major odor and attracting rodents.",
    category: "Waste Management",
    status: "Verified",
    severity: "Medium",
    latitude: 40.7155,
    longitude: -73.9910,
    locationName: "Market Square Lane, Rear Alley",
    reportedBy: "elena.r@example.com",
    reportedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    validations: ["amelia.chen@example.com", "marcus.vance@example.com", "devon.m@example.com"],
    fakes: [],
    comments: [],
    aiAnalysis: {
      suggestedCategory: "Waste Management",
      suggestedSeverity: "Medium",
      estimatedResolutionDays: 3,
      primaryDepartment: "Department of Sanitation",
      riskFactors: "Socio-sanitary hazard including rodent infestations and blocked sidewalk access for disabled residents.",
      actionPlan: "Schedule extra bulk-waste pickup and issue formal warnings to surrounding commercial businesses regarding proper disposal rules.",
    },
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Reported by Elena Rostova.",
      },
      {
        status: "Verified",
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Verified by 3 community validators. Passed validation check.",
      },
    ],
  },
  {
    id: "issue-4",
    title: "Ruptured Water Main Flooding River Road",
    description: "There is water bursting from underneath the pavement on River Road. The street is starting to accumulate water, and the drop in pressure is affecting the entire apartment block adjacent to the leak.",
    category: "Water & Sanitation",
    status: "Resolved",
    severity: "High",
    latitude: 40.7250,
    longitude: -74.0080,
    locationName: "342 River Road, West Side",
    reportedBy: "devon.m@example.com",
    reportedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    validations: ["marcus.vance@example.com", "elena.r@example.com"],
    fakes: [],
    comments: [
      {
        id: "c-4",
        userName: "Elena Rostova",
        userEmail: "elena.r@example.com",
        text: "The municipal utility crew arrived extremely fast. They turned off the main valve and started digging to fix it.",
        createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: false,
      },
      {
        id: "c-5",
        userName: "Superintendent Briggs (Water Dept)",
        userEmail: "briggs@waterdept.gov",
        text: "Water main section has been replaced. Road surface re-patched. Normal water pressure restored to all buildings. Thank you for the quick citizen report!",
        createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: true,
      },
    ],
    aiAnalysis: {
      suggestedCategory: "Water & Sanitation",
      suggestedSeverity: "High",
      estimatedResolutionDays: 1,
      primaryDepartment: "Water & Sewerage Authority",
      riskFactors: "Severe flooding can erode road sub-grade, causing sinkholes. Low water pressure causes building heating and sanitary issues.",
      actionPlan: "Deploy emergency shut-off valve operators immediately. Excavate broken cast-iron segment and replace with ductile iron pipe.",
    },
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Reported by Devon Miller.",
      },
      {
        status: "In Progress",
        updatedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Dispatched Water Dept engineers. Main shutoff engaged.",
      },
      {
        status: "Resolved",
        updatedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Resolved by city repair crew. Road patched and pressure restored.",
      },
    ],
  },
  {
    id: "issue-5",
    title: "Broken Playground Swings in Pine Forest Park",
    description: "Two of the children's swing sets in Pine Forest Park are broken. One seat is completely ripped off, and the other has a cracked metallic support chain which looks dangerous for small children.",
    category: "Parks & Environment",
    status: "Verified",
    severity: "Low",
    latitude: 40.7080,
    longitude: -74.0020,
    locationName: "Pine Forest Park Children's Play Area",
    reportedBy: "sarah.j@example.com",
    reportedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    validations: ["amelia.chen@example.com", "elena.r@example.com", "devon.m@example.com"],
    fakes: [],
    comments: [],
    aiAnalysis: {
      suggestedCategory: "Parks & Environment",
      suggestedSeverity: "Low",
      estimatedResolutionDays: 7,
      primaryDepartment: "Department of Parks & Recreation",
      riskFactors: "Risk of fall or pinch injuries for playing children if they attempt to sit on the damaged chains.",
      actionPlan: "Cordon off the swing set with caution tape. Issue order for replacement swing seats and reinforced chains.",
    },
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        note: "Reported by Sarah Jenkins.",
      },
      {
        status: "Verified",
        updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        note: "Verified by community validation program.",
      },
    ],
  },
];

const DEFAULT_CITIZENS: Citizen[] = [
  {
    name: "Amelia Chen",
    email: "amelia.chen@example.com",
    points: 125,
    badges: [
      { id: "badge-1", name: "Pothole Patrol", icon: "ShieldAlert", description: "Reported first major road issue.", unlockedAt: new Date().toISOString() },
      { id: "badge-2", name: "Super Validator", icon: "CheckCircle", description: "Validated 5 or more valid issues.", unlockedAt: new Date().toISOString() },
    ],
    reportedCount: 4,
    validatedCount: 12,
  },
  {
    name: "Marcus Vance",
    email: "marcus.vance@example.com",
    points: 95,
    badges: [
      { id: "badge-3", name: "Grid Guardian", icon: "Zap", description: "First to report a critical utility hazard.", unlockedAt: new Date().toISOString() },
    ],
    reportedCount: 3,
    validatedCount: 7,
  },
  {
    name: "Elena Rostova",
    email: "elena.r@example.com",
    points: 80,
    badges: [
      { id: "badge-4", name: "Eco Champion", icon: "Trash2", description: "Cleaned up or reported waste hazards.", unlockedAt: new Date().toISOString() },
    ],
    reportedCount: 2,
    validatedCount: 8,
  },
  {
    name: "Devon Miller",
    email: "devon.m@example.com",
    points: 45,
    badges: [],
    reportedCount: 1,
    validatedCount: 4,
  },
  {
    name: "Sarah Jenkins",
    email: "sarah.j@example.com",
    points: 40,
    badges: [],
    reportedCount: 1,
    validatedCount: 3,
  },
];

const DEFAULT_CHALLENGES: Challenge[] = [
  {
    id: "ch-1",
    title: "Market Square Trash Cleanup",
    description: "Join the local merchant group and fellow citizens to clean up commercial waste in Market Square Rear Alley. Garbage bags and protective gloves will be provided by the City Sanitation Department.",
    points: 50,
    participants: ["amelia.chen@example.com", "elena.r@example.com"],
    date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toDateString() + " @ 10:00 AM",
    status: "active",
    category: "Waste Management",
  },
  {
    id: "ch-2",
    title: "Pine Forest Park Re-Greening Day",
    description: "Help plant 50 new maple saplings and install brand new wooden benches in the damaged children playground sections. Coffee and snacks will be served!",
    points: 75,
    participants: ["marcus.vance@example.com", "sarah.j@example.com"],
    date: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000).toDateString() + " @ 9:00 AM",
    status: "active",
    category: "Parks & Environment",
  },
];

const DEFAULT_PREDICTIVE_INSIGHTS: PredictiveInsight[] = [
  {
    id: "ins-1",
    title: "High Collision Risk Near Main St Intersection",
    description: "Multiple reports of the high-severity deep pothole combined with high traffic volume (over 12,000 cars daily) indicates a 85% probability of a secondary vehicle collision or severe tire damage within the next 48 hours if unresolved.",
    severity: "High",
    hotspotArea: "Main St & 5th Ave Intersection",
    recommendedAction: "Dispatch immediate temporary quick-dry patch team. Deploy mobile electronic flashing hazard sign before the intersection.",
  },
  {
    id: "ins-2",
    title: "Safety Vulnerability in Darkened Oak Park Sector",
    description: "Based on vandalized streetlights coupled with park entry hours, pedestrian activity in the southwest region of Oak Park has plummeted by 60%. Predictive safety logs show an elevated security risk for late-night commuters walking from the metro.",
    severity: "Medium",
    hotspotArea: "Oak Park SW Entrance Zone",
    recommendedAction: "Request municipal police or community night watch patrols to increase loops until electrical utility restores the lighting breakers.",
  },
  {
    id: "ins-3",
    title: "Seasonal Clog Warning Near Market Square Alley",
    description: "Accumulated cardboard, commercial crates, and litter blocking gutters behind Market Square increases localized water pooling risk to 90% in the event of any rainfall greater than 0.5 inches.",
    severity: "Low",
    hotspotArea: "Market Square Lane Alleyway",
    recommendedAction: "Deploy sanitation sweepers to clear illegal cardboard stock before the forecast rain on Thursday.",
  },
];

// In-Memory state initially loaded from file or defaults
let dbState = {
  issues: DEFAULT_ISSUES,
  citizens: DEFAULT_CITIZENS,
  challenges: DEFAULT_CHALLENGES,
  predictiveInsights: DEFAULT_PREDICTIVE_INSIGHTS,
};

// Sync state helper
function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, "utf-8");
      const loaded = JSON.parse(content);
      // Merge with default lists to ensure new properties are handled safely
      dbState = {
        issues: loaded.issues || DEFAULT_ISSUES,
        citizens: loaded.citizens || DEFAULT_CITIZENS,
        challenges: loaded.challenges || DEFAULT_CHALLENGES,
        predictiveInsights: loaded.predictiveInsights || DEFAULT_PREDICTIVE_INSIGHTS,
      };
      console.log("Database successfully loaded from", DB_PATH);
    } else {
      saveDB();
    }
  } catch (err) {
    console.error("Error loading database, using memory-only:", err);
  }
}

function saveDB() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(dbState, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving database to file:", err);
  }
}

// Initial Load
loadDB();

// --- API ENDPOINTS ---

// Citizens Leaderboard
app.get("/api/citizens", (req, res) => {
  const sorted = [...dbState.citizens].sort((a, b) => b.points - a.points);
  res.json(sorted);
});

// Create/Get Citizen Profile by email
app.post("/api/citizens/profile", (req, res) => {
  const { email, name } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  let citizen = dbState.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase());
  if (!citizen) {
    const formattedName = name || email.split("@")[0].replace(/[^a-zA-Z]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    citizen = {
      name: formattedName,
      email: email.toLowerCase(),
      points: 10, // Starting bonus points
      badges: [],
      reportedCount: 0,
      validatedCount: 0,
    };
    dbState.citizens.push(citizen);
    saveDB();
  }
  res.json(citizen);
});

// Issues endpoints
app.get("/api/issues", (req, res) => {
  res.json(dbState.issues);
});

// Submit a new issue
app.post("/api/issues", (req, res) => {
  const { title, description, category, severity, latitude, longitude, locationName, reportedBy, image } = req.body;

  if (!title || !description || !latitude || !longitude) {
    return res.status(400).json({ error: "Missing required fields (title, description, latitude, longitude)" });
  }

  const email = reportedBy || "anonymous@example.com";

  const newIssue: Issue = {
    id: `issue-${Date.now()}`,
    title,
    description,
    category: category || "General",
    status: "Submitted",
    severity: severity || "Medium",
    latitude: Number(latitude),
    longitude: Number(longitude),
    locationName: locationName || "Custom Map Pin Location",
    reportedBy: email,
    reportedAt: new Date().toISOString(),
    image: image || undefined,
    validations: [],
    fakes: [],
    comments: [],
    statusTimeline: [
      {
        status: "Submitted",
        updatedAt: new Date().toISOString(),
        note: `Issue reported by citizen ${email}. Automatic AI pipeline initiated.`,
      },
    ],
  };

  // Give points for reporting
  const citizen = dbState.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase());
  if (citizen) {
    citizen.points += 15; // 15 points for submitting a real issue
    citizen.reportedCount += 1;
    // Check if they unlock a badge
    if (citizen.reportedCount === 1 && !citizen.badges.some((b) => b.id === "badge-first-report")) {
      citizen.badges.push({
        id: "badge-first-report",
        name: "First Responder",
        icon: "ShieldAlert",
        description: "Submitted your first community report to CivicPulse.",
        unlockedAt: new Date().toISOString(),
      });
    }
  }

  dbState.issues.unshift(newIssue);
  saveDB();
  res.json(newIssue);
});

// Validate an issue
app.post("/api/issues/:id/validate", (req, res) => {
  const { id } = req.params;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required to validate" });
  }

  const issue = dbState.issues.find((i) => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  if (issue.validations.includes(email)) {
    return res.status(400).json({ error: "You have already validated this issue" });
  }

  // Remove from fakes if validated
  issue.fakes = issue.fakes.filter((e) => e !== email);
  issue.validations.push(email);

  // Gamification points for validating
  const citizen = dbState.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase());
  if (citizen) {
    citizen.points += 5; // 5 points for validating
    citizen.validatedCount += 1;
    if (citizen.validatedCount === 5 && !citizen.badges.some((b) => b.id === "badge-5-validations")) {
      citizen.badges.push({
        id: "badge-5-validations",
        name: "Eagle Eye",
        icon: "CheckCircle",
        description: "Successfully validated 5 different community reports.",
        unlockedAt: new Date().toISOString(),
      });
    }
  }

  // Community consensus check: automatically promote status if validations >= 3
  if (issue.status === "Submitted" && issue.validations.length >= 3) {
    issue.status = "Verified";
    issue.statusTimeline.push({
      status: "Verified",
      updatedAt: new Date().toISOString(),
      note: "Issue promoted to Verified due to strong community consensus (3+ validations).",
    });

    // Award bonus points to the original reporter for submitting a validated issue!
    const reporter = dbState.citizens.find((c) => c.email.toLowerCase() === issue.reportedBy.toLowerCase());
    if (reporter) {
      reporter.points += 20; // 20 bonus points!
    }
  }

  saveDB();
  res.json(issue);
});

// Flag as fake
app.post("/api/issues/:id/fake", (req, res) => {
  const { id } = req.params;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required to flag" });
  }

  const issue = dbState.issues.find((i) => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  if (issue.fakes.includes(email)) {
    return res.status(400).json({ error: "You have already flagged this issue" });
  }

  // Remove from validations if flagged as fake
  issue.validations = issue.validations.filter((e) => e !== email);
  issue.fakes.push(email);

  // If flagged as fake by 3+ citizens, we can deprioritize or flag it
  if (issue.fakes.length >= 3) {
    issue.severity = "Low"; // Deprioritize
    issue.statusTimeline.push({
      status: issue.status,
      updatedAt: new Date().toISOString(),
      note: "WARNING: This issue has been flagged as highly suspect/fake by multiple citizens. Municipal dispatchers notified to perform remote audit.",
    });
  }

  saveDB();
  res.json(issue);
});

// Add comment / official municipal update
app.post("/api/issues/:id/comments", (req, res) => {
  const { id } = req.params;
  const { userName, userEmail, text, isOfficial } = req.body;

  if (!text || !userEmail) {
    return res.status(400).json({ error: "Missing required fields (text, userEmail)" });
  }

  const issue = dbState.issues.find((i) => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  const newComment: Comment = {
    id: `c-${Date.now()}`,
    userName: userName || userEmail.split("@")[0],
    userEmail,
    text,
    createdAt: new Date().toISOString(),
    isOfficial: !!isOfficial,
  };

  issue.comments.push(newComment);

  // If a comment is marked official, it can trigger state transitions (like In Progress or Resolved)
  if (isOfficial) {
    const textLower = text.toLowerCase();
    if (textLower.includes("resolve") || textLower.includes("completed") || textLower.includes("fixed")) {
      issue.status = "Resolved";
      issue.statusTimeline.push({
        status: "Resolved",
        updatedAt: new Date().toISOString(),
        note: `Municipal Update: Marked as Resolved by ${newComment.userName}. Notes: ${text}`,
      });
    } else if (issue.status === "Submitted" || issue.status === "Verified") {
      issue.status = "In Progress";
      issue.statusTimeline.push({
        status: "In Progress",
        updatedAt: new Date().toISOString(),
        note: `Municipal Update: Dispatched to Department. Dispatched by: ${newComment.userName}`,
      });
    }
  }

  saveDB();
  res.json(issue);
});

// Resolve an issue directly (community resolution or citizen confirmation)
app.post("/api/issues/:id/resolve", (req, res) => {
  const { id } = req.params;
  const { email, note } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required to resolve" });
  }

  const issue = dbState.issues.find((i) => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  issue.status = "Resolved";
  issue.statusTimeline.push({
    status: "Resolved",
    updatedAt: new Date().toISOString(),
    note: `Community Resolved: Confirmed by citizen ${email}. Note: ${note || "Repairs successfully validated by on-site community member."}`,
  });

  // Reward citizen for resolving/verifying resolution
  const citizen = dbState.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase());
  if (citizen) {
    citizen.points += 25; // Large reward for validating resolution!
    if (!citizen.badges.some((b) => b.id === "badge-pillar")) {
      citizen.badges.push({
        id: "badge-pillar",
        name: "Community Pillar",
        icon: "Heart",
        description: "Confirmed and successfully closed out a community issue.",
        unlockedAt: new Date().toISOString(),
      });
    }
  }

  saveDB();
  res.json(issue);
});

// Challenges list
app.get("/api/challenges", (req, res) => {
  res.json(dbState.challenges);
});

// Join a challenge
app.post("/api/challenges/:id/join", (req, res) => {
  const { id } = req.params;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required to join a challenge" });
  }

  const challenge = dbState.challenges.find((ch) => ch.id === id);
  if (!challenge) {
    return res.status(404).json({ error: "Challenge not found" });
  }

  if (challenge.participants.includes(email)) {
    return res.status(400).json({ error: "You are already registered for this challenge" });
  }

  challenge.participants.push(email);

  // Award participation sign-up points
  const citizen = dbState.citizens.find((c) => c.email.toLowerCase() === email.toLowerCase());
  if (citizen) {
    citizen.points += 10;
  }

  saveDB();
  res.json(challenge);
});

// AI endpoints - Predictive Insights List
app.get("/api/predictive-insights", (req, res) => {
  res.json(dbState.predictiveInsights);
});

// AI Endpoint: Intelligent Issue Categorization & Analysis
app.post("/api/ai/categorize", async (req, res) => {
  const { title, description, image } = req.body;

  if (!title || !description) {
    return res.status(400).json({ error: "Missing required fields (title, description)" });
  }

  // Fallback structure in case Gemini is not available or errors out
  const fallbackResponse = {
    suggestedCategory: title.toLowerCase().includes("pothole") || title.toLowerCase().includes("traffic") || title.toLowerCase().includes("road")
      ? "Roads & Traffic"
      : title.toLowerCase().includes("light") || title.toLowerCase().includes("electricity") || title.toLowerCase().includes("wire")
      ? "Streetlights & Electricity"
      : title.toLowerCase().includes("trash") || title.toLowerCase().includes("dumpster") || title.toLowerCase().includes("waste")
      ? "Waste Management"
      : title.toLowerCase().includes("water") || title.toLowerCase().includes("leak") || title.toLowerCase().includes("flood")
      ? "Water & Sanitation"
      : title.toLowerCase().includes("park") || title.toLowerCase().includes("tree") || title.toLowerCase().includes("swing")
      ? "Parks & Environment"
      : title.toLowerCase().includes("dog") || title.toLowerCase().includes("animal") || title.toLowerCase().includes("stray")
      ? "Stray Animals"
      : "Other",
    suggestedSeverity: description.toLowerCase().includes("dangerous") || description.toLowerCase().includes("critical") || description.toLowerCase().includes("lethal") || description.toLowerCase().includes("burst")
      ? "Critical"
      : description.toLowerCase().includes("hazardous") || description.toLowerCase().includes("severe") || description.toLowerCase().includes("near miss")
      ? "High"
      : description.toLowerCase().includes("broken") || description.toLowerCase().includes("block")
      ? "Medium"
      : "Low",
    estimatedResolutionDays: description.toLowerCase().includes("burst") || description.toLowerCase().includes("wire") ? 1 : 5,
    primaryDepartment: "Department of Municipal Maintenance",
    riskFactors: "Risk profile determined by community report descriptors. Potential escalation if weather shifts or traffic peaks.",
    actionPlan: "Queue report for local inspector routing. Dispatched notification to relevant operations control desk.",
  };

  if (!ai) {
    return res.json(fallbackResponse);
  }

  try {
    let contents: any[] = [];

    if (image && image.startsWith("data:image")) {
      const base64Data = image.split(",")[1];
      const mimeType = image.split(";")[0].split(":")[1] || "image/png";
      contents.push({
        inlineData: {
          data: base64Data,
          mimeType,
        },
      });
    }

    const systemPrompt = `You are the CivicPulse automated AI dispatcher for the city municipal dashboard.
Your job is to analyze reported community issues (by reading the text and looking at the attached image if provided) and categorize them.

Standard Categories available:
- Roads & Traffic
- Waste Management
- Public Safety
- Water & Sanitation
- Streetlights & Electricity
- Parks & Environment
- Stray Animals
- Other

Standard Severities:
- Low
- Medium
- High
- Critical

Respond ONLY with a valid JSON object of matching this schema, without any markdown enclosing or surrounding text (do not include \`\`\`json block, output raw JSON characters):
{
  "suggestedCategory": string (must match exactly one of the Standard Categories listed above),
  "suggestedSeverity": string (must match exactly one of the Standard Severities listed above),
  "estimatedResolutionDays": number (between 1 and 14),
  "primaryDepartment": string (e.g. 'Department of Transportation', 'Municipal Water Utility', 'Department of Sanitation', 'Parks and Recreation Department', 'Public Electric Utility'),
  "riskFactors": string (a short, impactful 1-2 sentence description of the safety/structural risks if left unresolved),
  "actionPlan": string (a short 1-2 sentence summary of what step-by-step repair is required)
}`;

    const textPrompt = `Analyze the following citizen report:
Title: "${title}"
Description: "${description}"`;

    contents.push(textPrompt);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const textOutput = response.text || "";
    const cleanJsonStr = textOutput.trim().replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const result = JSON.parse(cleanJsonStr);
    res.json(result);
  } catch (error) {
    console.error("Gemini classification failed, reverting to rules:", error);
    res.json(fallbackResponse);
  }
});

// AI Endpoint: Civic AI Conversational Assistant
app.post("/api/ai/assistant", async (req, res) => {
  const { messages, userEmail } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  // Create context about the current active issues in town to feed to the AI
  const activeIssuesSummary = dbState.issues
    .filter((i) => i.status !== "Resolved")
    .map((i) => `- [${i.severity} Severity] ${i.title} in ${i.locationName} (${i.status} - Category: ${i.category})`)
    .join("\n");

  const activeChallengesSummary = dbState.challenges
    .filter((ch) => ch.status === "active")
    .map((ch) => `- "${ch.title}": ${ch.description} (${ch.points} pts) on ${ch.date}`)
    .join("\n");

  const systemPrompt = `You are 'CivicAI', the friendly, intelligent town assistant for the CivicPulse Citizen Collaboration Platform.
Your purpose is to help citizens organize community clean-ups, answer questions about municipal report procedures, suggest micro-resolutions, and guide them on how to earn gamified points/badges.

Context of current UNRESOLVED community issues:
${activeIssuesSummary || "No active unresolved issues reported in town at this time!"}

Context of active Community Challenges:
${activeChallengesSummary || "No active challenges currently scheduled."}

Guidelines for your answers:
1. Be encouraging, transparent, action-oriented, and strictly non-partisan.
2. If a citizen asks about a specific active issue (e.g., streetlights on Oak, pothole on Main), referencing current live context, offer practical citizen actions like "organize a validation campaign", "sign up for a weekend clean-up", or "report secondary hazards".
3. Explain points: Reporting (+15 pts), validating (+5 pts), resolving (+25 pts), joining challenges (+10 pts).
4. Recommend joining active community challenges if they want to earn extra points or team up!
5. Speak concisely in 2-3 paragraphs. Avoid long blocks of text. Make your suggestions directly actionable.`;

  // Fallback response if Gemini is unavailable
  const lastUserMessage = messages[messages.length - 1]?.content || "";
  const fallbackMessage = `Hi! I am CivicAI, your community coordinator. It looks like you are asking about: "${lastUserMessage}".
Currently, we are tracking several active reports, including the Main Street pothole and Oak Boulevard streetlights.
You can earn points on CivicPulse by reporting new issues (+15 points), voting to validate reports (+5 points), or organizing community solutions. Let me know if you would like me to draft an action plan or help you join our upcoming weekend "Market Square Trash Cleanup" challenge!`;

  if (!ai) {
    return res.json({ message: fallbackMessage });
  }

  try {
    // Format message history for Gemini SDK
    // The chats API is clean, or we can pass a formatted conversational contents.
    // Let's use a standard format for ai.models.generateContent:
    // Convert messages format [{role: 'user', content: '...'}, {role: 'model', content: '...'}] to SDK-compatible structure
    const formattedContents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      },
    });

    res.json({ message: response.text });
  } catch (error) {
    console.error("Gemini assistant chat failed, using fallback:", error);
    res.json({ message: fallbackMessage });
  }
});

// Dynamic AI refresh endpoint for Predictive Insights
app.post("/api/ai/predictive-insights/refresh", async (req, res) => {
  // Generates new predictive insights using live issues data
  if (!ai) {
    return res.json(dbState.predictiveInsights);
  }

  try {
    const activeIssuesText = dbState.issues
      .map((i) => `Issue: ${i.title}\nDesc: ${i.description}\nCategory: ${i.category}\nSeverity: ${i.severity}\nStatus: ${i.status}\nLocation: ${i.locationName}\n`)
      .join("\n---\n");

    const prompt = `Analyze the current active community reports below and generate 3 predictive insights or hazards before they happen.

Live reports context:
${activeIssuesText}

Generate exactly 3 predictive insights in JSON format.
Respond ONLY with a valid JSON array matching this TypeScript interface (do not include markdown \`\`\`json wrappers):
[
  {
    "id": string (unique ID e.g. "pred-1", "pred-2"),
    "title": string (impactful headline),
    "description": string (risk reasoning based on the live data),
    "severity": "Low" | "Medium" | "High",
    "hotspotArea": string (area / neighborhood),
    "recommendedAction": string (preventative action municipal crew or citizens should take)
  }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const cleanJson = (response.text || "").trim().replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const insights = JSON.parse(cleanJson);
    if (Array.isArray(insights) && insights.length > 0) {
      dbState.predictiveInsights = insights;
      saveDB();
    }
    res.json(dbState.predictiveInsights);
  } catch (error) {
    console.error("Predictive insights update failed, returning current insights:", error);
    res.json(dbState.predictiveInsights);
  }
});


// Serve static assets in production or Vite in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite dev middleware");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Mounted static production assets from dist/");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CivicPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
