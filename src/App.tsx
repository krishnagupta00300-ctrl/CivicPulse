import React, { useState, useEffect } from "react";
import InteractiveMap from "./components/InteractiveMap";
import IssueFeed from "./components/IssueFeed";
import ReportForm from "./components/ReportForm";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import CommunityHub from "./components/CommunityHub";
import CivicBot from "./components/CivicBot";
import { Issue, Citizen, Challenge, PredictiveInsight } from "./types";
import { Map, FileText, BarChart3, Users, Cpu, Trophy, LogIn, UserCircle2, ArrowRight } from "lucide-react";

export default function App() {
  // Navigation
  const [selectedTab, setSelectedTab] = useState<"map" | "report" | "community" | "assistant">("map");

  // Core Data State
  const [issues, setIssues] = useState<Issue[]>([]);
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [predictiveInsights, setPredictiveInsights] = useState<PredictiveInsight[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  // Authentication Simulator State
  const [userEmail, setUserEmail] = useState("2k25csaimlkrishnagupta454@gmail.com");
  const [userName, setUserName] = useState("Krishna Gupta");
  const [isChangingUser, setIsChangingUser] = useState(false);
  const [userInputEmail, setUserInputEmail] = useState("");
  const [userInputName, setUserInputName] = useState("");

  const [isLoadingData, setIsLoadingData] = useState(true);

  // Fetch all database lists from Express backend
  const refreshAllState = async () => {
    try {
      const [resIssues, resCitizens, resChallenges, resInsights] = await Promise.all([
        fetch("/api/issues").then((r) => r.json()),
        fetch("/api/citizens").then((r) => r.json()),
        fetch("/api/challenges").then((r) => r.json()),
        fetch("/api/predictive-insights").then((r) => r.json()),
      ]);

      setIssues(resIssues);
      setCitizens(resCitizens);
      setChallenges(resChallenges);
      setPredictiveInsights(resInsights);
    } catch (err) {
      console.error("Failed to load full-stack database states:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  // Sync profile points/badges when logged-in email changes
  const syncProfile = async (email: string, name?: string) => {
    try {
      const response = await fetch("/api/citizens/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });
      if (response.ok) {
        const profile = await response.json();
        setUserName(profile.name);
        setUserEmail(profile.email);
      }
    } catch (e) {
      console.error("Failed to register/sync profile email:", e);
    }
  };

  // Initial Sync
  useEffect(() => {
    refreshAllState();
    syncProfile("2k25csaimlkrishnagupta454@gmail.com", "Krishna Gupta");
  }, []);

  // Handler: Submitting new community reports
  const handleSubmitIssue = async (data: {
    title: string;
    description: string;
    category: string;
    severity: "Low" | "Medium" | "High" | "Critical";
    latitude: number;
    longitude: number;
    locationName: string;
    image?: string;
  }) => {
    const response = await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        reportedBy: userEmail,
      }),
    });

    if (response.ok) {
      const newIssue = await response.json();
      setSelectedIssueId(newIssue.id);
      setSelectedTab("map");
      await refreshAllState();
    } else {
      const err = await response.json();
      alert(`Submission failed: ${err.error}`);
    }
  };

  // Handler: Upvoting / verifying reports
  const handleValidateIssue = async (issueId: string) => {
    const response = await fetch(`/api/issues/${issueId}/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail }),
    });

    if (response.ok) {
      await refreshAllState();
    } else {
      const err = await response.json();
      alert(err.error);
    }
  };

  // Handler: Flagging as fake
  const handleFlagFakeIssue = async (issueId: string) => {
    const response = await fetch(`/api/issues/${issueId}/fake`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail }),
    });

    if (response.ok) {
      await refreshAllState();
    } else {
      const err = await response.json();
      alert(err.error);
    }
  };

  // Handler: Adding comments / official updates
  const handleAddComment = async (issueId: string, authorName: string, text: string, isOfficial: boolean) => {
    const response = await fetch(`/api/issues/${issueId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userName: authorName,
        userEmail,
        text,
        isOfficial,
      }),
    });

    if (response.ok) {
      await refreshAllState();
    }
  };

  // Handler: Confirming repair resolution
  const handleResolveIssue = async (issueId: string, note: string) => {
    const response = await fetch(`/api/issues/${issueId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: userEmail,
        note,
      }),
    });

    if (response.ok) {
      await refreshAllState();
    }
  };

  // Handler: Joining Community challenges
  const handleJoinChallenge = async (challengeId: string) => {
    const response = await fetch(`/api/challenges/${challengeId}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userEmail }),
    });

    if (response.ok) {
      await refreshAllState();
    } else {
      const err = await response.json();
      alert(err.error);
    }
  };

  // Handler: Refreshing Predictive Insights
  const handleRefreshInsights = async () => {
    const response = await fetch("/api/ai/predictive-insights/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (response.ok) {
      const newInsights = await response.json();
      setPredictiveInsights(newInsights);
    }
  };

  // Profile submission handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInputEmail.trim()) return;
    await syncProfile(userInputEmail, userInputName);
    await refreshAllState();
    setUserInputEmail("");
    setUserInputName("");
    setIsChangingUser(false);
  };

  // Find active profile stats
  const activeProfile = citizens.find((c) => c.email.toLowerCase() === userEmail.toLowerCase()) || null;

  return (
    <div className="min-h-screen bg-brand-bg text-slate-200 flex flex-col font-sans selection:bg-indigo-500/30">
      {/* GLOBAL BANNER HEADER */}
      <header className="bg-brand-header border-b border-slate-800/80 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-3">
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setSelectedTab("map")}>
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-extrabold shadow-md shadow-indigo-950/20">
              CP
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-100 tracking-wider uppercase flex items-center gap-1.5">
                CivicPulse
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Citizen Incident & Resolution Network</p>
            </div>
          </div>

          {/* User profile capsule with login/register */}
          <div className="flex items-center gap-3.5">
            {isChangingUser ? (
              <form onSubmit={handleLoginSubmit} className="flex gap-1.5 items-center bg-brand-bg p-1 rounded-xl border border-slate-850 animate-scaleUp">
                <input
                  type="email"
                  required
                  placeholder="Enter citizen email..."
                  value={userInputEmail}
                  onChange={(e) => setUserInputEmail(e.target.value)}
                  className="bg-transparent text-[11px] text-slate-200 pl-3 pr-2 py-1 outline-none w-36 placeholder-slate-600"
                />
                <input
                  type="text"
                  placeholder="Name (optional)"
                  value={userInputName}
                  onChange={(e) => setUserInputName(e.target.value)}
                  className="bg-transparent text-[11px] text-slate-200 px-2 py-1 outline-none w-28 placeholder-slate-600 border-l border-slate-850"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-[10px] font-extrabold px-3 py-1.5 rounded-lg text-white transition flex items-center gap-0.5"
                >
                  Join <ArrowRight className="w-3 h-3" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-3 bg-brand-header px-3.5 py-1.5 rounded-xl border border-slate-800 shadow-inner">
                <UserCircle2 className="w-4.5 h-4.5 text-slate-400" />
                <div className="text-left leading-tight">
                  <span className="text-[10px] font-bold text-slate-300 block">
                    {userName}{" "}
                    <span className="font-mono text-[9px] text-indigo-400 font-semibold bg-indigo-500/5 px-1 py-0.5 rounded ml-1">
                      ⭐ {activeProfile?.points || 0} pts
                    </span>
                  </span>
                  <span className="text-[9px] text-slate-500 block max-w-[150px] truncate">{userEmail}</span>
                </div>
                <button
                  onClick={() => setIsChangingUser(true)}
                  className="text-[9px] font-extrabold text-indigo-400 hover:text-indigo-300 ml-1 bg-brand-card px-2 py-0.5 rounded border border-slate-800 transition"
                >
                  Change Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* DYNAMIC TAB NAVIGATION BAR */}
      <nav className="bg-brand-bg/60 border-b border-slate-800/60 sticky top-[61px] z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1">
            {/* Tab 1 */}
            <button
              onClick={() => setSelectedTab("map")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0 ${
                selectedTab === "map"
                  ? "bg-indigo-600 text-slate-100 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Map className="w-4 h-4" />
              <span>Interactive Map & Feed</span>
            </button>

            {/* Tab 2 */}
            <button
              onClick={() => setSelectedTab("report")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0 ${
                selectedTab === "report"
                  ? "bg-indigo-600 text-slate-100 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>File Community Report</span>
            </button>

            {/* Tab 3 */}
            <button
              onClick={() => setSelectedTab("community")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0 ${
                selectedTab === "community"
                  ? "bg-indigo-600 text-slate-100 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Impact, Challenges & Leaderboard</span>
            </button>

            {/* Tab 4 */}
            <button
              onClick={() => setSelectedTab("assistant")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl transition shrink-0 ${
                selectedTab === "assistant"
                  ? "bg-indigo-600 text-slate-100 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Cpu className="w-4 h-4 animate-pulse text-indigo-400" />
              <span>CivicAI Assistant</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold font-mono">
            <span>DATABASE SYNC:</span>
            <span className="text-emerald-500">ONLINE</span>
            <span className="px-1.5 py-0.5 bg-brand-card border border-slate-800 text-slate-400 rounded">
              GEMINI ACTIVE
            </span>
          </div>
        </div>
      </nav>

      {/* CORE LAYOUT STAGE */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {isLoadingData ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-4">
            <div className="relative">
              <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
              <Cpu className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            <p className="text-xs text-slate-400">Synchronizing municipal telemetry grids...</p>
          </div>
        ) : (
          <div className="h-full">
            {/* View 1: Map and Feed */}
            {selectedTab === "map" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch">
                  {/* Map panel (5 cols on lg) */}
                  <div className="lg:col-span-5 h-[400px] lg:h-auto min-h-[420px]">
                    <InteractiveMap
                      issues={issues}
                      selectedIssueId={selectedIssueId}
                      onSelectIssue={(id) => setSelectedIssueId(id)}
                    />
                  </div>
                  {/* Detailed discussion and filters (7 cols on lg) */}
                  <div className="lg:col-span-7">
                    <IssueFeed
                      issues={issues}
                      selectedIssueId={selectedIssueId}
                      onSelectIssue={(id) => setSelectedIssueId(id)}
                      onValidate={handleValidateIssue}
                      onFlagFake={handleFlagFakeIssue}
                      onAddComment={handleAddComment}
                      onResolve={handleResolveIssue}
                      currentUserEmail={userEmail}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* View 2: Report Hazard Form */}
            {selectedTab === "report" && (
              <ReportForm
                onSubmitIssue={handleSubmitIssue}
                currentUserEmail={userEmail}
              />
            )}

            {/* View 3: Gamified Leaderboard & Scheduled Challenges */}
            {selectedTab === "community" && (
              <div className="space-y-8">
                {/* Visual Impact graphs and general stats */}
                <AnalyticsDashboard
                  issues={issues}
                  predictiveInsights={predictiveInsights}
                  onRefreshInsights={handleRefreshInsights}
                />

                {/* Leaderboard and achievements */}
                <CommunityHub
                  citizens={citizens}
                  challenges={challenges}
                  onJoinChallenge={handleJoinChallenge}
                  currentUserEmail={userEmail}
                />
              </div>
            )}

            {/* View 4: Conversational Civic Bot */}
            {selectedTab === "assistant" && (
              <div className="max-w-3xl mx-auto">
                <CivicBot currentUserEmail={userEmail} />
              </div>
            )}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-brand-header border-t border-slate-800/80 py-6 text-center text-[11px] text-slate-500 space-y-1.5">
        <p className="font-semibold text-slate-400">CivicPulse © 2026. Empowering communities through decentralization, data, and automation.</p>
        <p className="max-w-xl mx-auto leading-relaxed px-4 text-slate-500">
          By utilizing standard digital twins, crowd validations, and predictive hazard routing, citizens and municipal departments coordinate dynamically with total transparency and accountability.
        </p>
      </footer>
    </div>
  );
}
