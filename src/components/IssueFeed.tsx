import React, { useState } from "react";
import { Issue, Comment } from "../types";
import { Search, SlidersHorizontal, AlertTriangle, ShieldCheck, CheckCircle2, MessageSquare, Plus, Clock, Users, ShieldAlert, Check, Cpu } from "lucide-react";

interface IssueFeedProps {
  issues: Issue[];
  selectedIssueId: string | null;
  onSelectIssue: (issueId: string) => void;
  onValidate: (issueId: string) => Promise<void>;
  onFlagFake: (issueId: string) => Promise<void>;
  onAddComment: (issueId: string, userName: string, text: string, isOfficial: boolean) => Promise<void>;
  onResolve: (issueId: string, note: string) => Promise<void>;
  currentUserEmail: string;
}

const CATEGORIES = ["All", "Roads & Traffic", "Waste Management", "Public Safety", "Water & Sanitation", "Streetlights & Electricity", "Parks & Environment", "Stray Animals", "Other"];
const STATUSES = ["All", "Submitted", "Verified", "In Progress", "Resolved"];
const SEVERITIES = ["All", "Low", "Medium", "High", "Critical"];

export default function IssueFeed({
  issues,
  selectedIssueId,
  onSelectIssue,
  onValidate,
  onFlagFake,
  onAddComment,
  onResolve,
  currentUserEmail,
}: IssueFeedProps) {
  // Filter states
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedSeverity, setSelectedSeverity] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  // Comment & Resolution form states
  const [commentText, setCommentText] = useState("");
  const [testAsOfficial, setTestAsOfficial] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [resolveNote, setResolveNote] = useState("");
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [isResolving, setIsResolving] = useState(false);

  // Filter logic
  const filteredIssues = issues.filter((issue) => {
    const matchesSearch =
      issue.title.toLowerCase().includes(search.toLowerCase()) ||
      issue.description.toLowerCase().includes(search.toLowerCase()) ||
      issue.locationName.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || issue.category === selectedCategory;
    const matchesStatus = selectedStatus === "All" || issue.status === selectedStatus;
    const matchesSeverity = selectedSeverity === "All" || issue.severity === selectedSeverity;

    return matchesSearch && matchesCategory && matchesStatus && matchesSeverity;
  });

  const activeIssue = issues.find((i) => i.id === selectedIssueId) || null;

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !activeIssue) return;
    setIsSubmittingComment(true);
    try {
      const displayName = testAsOfficial ? "City Ops Supervisor" : currentUserEmail.split("@")[0];
      await onAddComment(activeIssue.id, displayName, commentText, testAsOfficial);
      setCommentText("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue) return;
    setIsResolving(true);
    try {
      await onResolve(activeIssue.id, resolveNote);
      setResolveNote("");
      setShowResolveModal(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-start">
      {/* LEFT COLUMN: FILTER & LIST (5 cols) */}
      <div className="lg:col-span-5 space-y-4">
        {/* Search and Toggle filters */}
        <div className="bg-brand-card border border-slate-800 p-4 rounded-xl shadow-md space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search issues, streets, depts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-brand-bg border border-slate-800 focus:border-indigo-500/60 text-xs text-slate-200 placeholder-slate-500 rounded-xl pl-9 pr-4 py-2.5 outline-none transition"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2.5 rounded-xl border transition ${
                showFilters || selectedCategory !== "All" || selectedStatus !== "All" || selectedSeverity !== "All"
                  ? "bg-indigo-600/10 text-indigo-400 border-indigo-500/30"
                  : "bg-brand-bg border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
              title="Filters"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          {/* Expanded Filters panel */}
          {showFilters && (
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-800/60 animate-fadeIn">
              {/* Category Filter */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full bg-brand-bg border border-slate-800 text-[11px] text-slate-300 rounded-lg p-1.5 outline-none focus:border-indigo-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full bg-brand-bg border border-slate-800 text-[11px] text-slate-300 rounded-lg p-1.5 outline-none focus:border-indigo-500"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Severity Filter */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Severity</label>
                <select
                  value={selectedSeverity}
                  onChange={(e) => setSelectedSeverity(e.target.value)}
                  className="w-full bg-brand-bg border border-slate-800 text-[11px] text-slate-300 rounded-lg p-1.5 outline-none focus:border-indigo-500"
                >
                  {SEVERITIES.map((sv) => (
                    <option key={sv} value={sv}>
                      {sv}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Issue Cards Feed */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {filteredIssues.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-xl text-center space-y-2">
              <p className="text-xs text-slate-400 font-medium">No reports matches your search.</p>
              <p className="text-[10px] text-slate-600">Try adjusting your filters or search keywords.</p>
            </div>
          ) : (
            filteredIssues.map((issue) => {
              const isSelected = issue.id === selectedIssueId;
              const isCritical = issue.severity === "Critical";
              const isHigh = issue.severity === "High";

              return (
                <div
                  key={issue.id}
                  onClick={() => onSelectIssue(issue.id)}
                  className={`border p-4 rounded-xl cursor-pointer transition shadow-sm relative overflow-hidden ${
                    isSelected
                      ? "bg-brand-card border-indigo-500 shadow-indigo-950/20"
                      : "bg-brand-card/65 border-slate-800 hover:border-slate-700 hover:bg-brand-card-hover"
                  }`}
                >
                  {/* Left edge colored severity indicator */}
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 ${
                      issue.status === "Resolved"
                        ? "bg-emerald-500"
                        : isCritical
                        ? "bg-rose-500 animate-pulse"
                        : isHigh
                        ? "bg-orange-500"
                        : "bg-amber-500"
                    }`}
                  />

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 font-mono tracking-wider uppercase">
                        {issue.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${
                          issue.status === "Resolved"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : issue.status === "In Progress"
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-indigo-500/15 text-indigo-400"
                        }`}>
                          {issue.status}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase ${
                          isCritical
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : isHigh
                            ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                            : "bg-slate-800 text-slate-400 border-slate-700/50"
                        }`}>
                          {issue.severity}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-slate-100 line-clamp-1 leading-snug">
                      {issue.title}
                    </h4>

                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {issue.description}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-950/40">
                      <span className="truncate max-w-[140px]">📍 {issue.locationName}</span>
                      <span className="shrink-0 flex items-center gap-1.5">
                        👍 {issue.validations.length} • 💬 {issue.comments.length}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: ISSUE DETAILS WINDOW (7 cols) */}
      <div className="lg:col-span-7 h-full">
        {activeIssue ? (
          <div className="bg-brand-card border border-slate-800 rounded-2xl overflow-hidden shadow-xl h-full flex flex-col justify-between">
            {/* Header Detail Info */}
            <div className="p-5 border-b border-slate-800/80 bg-brand-header/40">
              <div className="flex flex-wrap items-center gap-2 justify-between">
                <span className="text-[10px] font-mono text-slate-400">
                  ID: {activeIssue.id} • Reported {new Date(activeIssue.reportedAt).toLocaleDateString()} by{" "}
                  <span className="text-indigo-400 font-semibold">{activeIssue.reportedBy}</span>
                </span>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  activeIssue.status === "Resolved"
                    ? "bg-emerald-500/15 text-emerald-400"
                    : activeIssue.status === "In Progress"
                    ? "bg-amber-500/15 text-amber-300"
                    : "bg-blue-500/15 text-blue-300"
                }`}>
                  {activeIssue.status}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-100 mt-2 leading-snug">
                {activeIssue.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-medium flex items-center gap-1">
                <span className="text-slate-500">Location:</span> {activeIssue.locationName}
              </p>
            </div>

            {/* Scrollable body details */}
            <div className="flex-1 p-5 overflow-y-auto space-y-6 max-h-[500px]">
              {/* Optional uploaded image */}
              {activeIssue.image && (
                <div className="rounded-xl overflow-hidden border border-slate-800 max-h-48 flex items-center justify-center bg-brand-bg relative">
                  <img
                    src={activeIssue.image}
                    alt={activeIssue.title}
                    referrerPolicy="no-referrer"
                    className="object-cover w-full h-full max-h-48"
                  />
                  <div className="absolute top-2 right-2 bg-brand-bg/80 text-[10px] text-slate-300 px-2 py-0.5 rounded font-semibold backdrop-blur-sm border border-slate-800">
                    Citizen Attachment
                  </div>
                </div>
              )}

              {/* Description text */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Citizen Description</span>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line bg-brand-bg/40 p-3.5 rounded-xl border border-slate-800/40">
                  {activeIssue.description}
                </p>
              </div>

              {/* COMMUNITY VALIDATION HUD */}
              <div className="bg-brand-bg/70 border border-slate-800 p-4 rounded-xl space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-indigo-400" />
                      Community Consensus Verification
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Confirm or challenge this report. 3+ validations mark the issue as verified.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Validate action button */}
                    <button
                      onClick={() => onValidate(activeIssue.id)}
                      disabled={activeIssue.validations.includes(currentUserEmail) || activeIssue.status === "Resolved"}
                      className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 disabled:bg-slate-900 border border-indigo-500/20 disabled:border-slate-800 text-xs font-semibold text-indigo-300 disabled:text-slate-500 rounded-lg transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Validate
                    </button>

                    {/* Flag suspect */}
                    <button
                      onClick={() => onFlagFake(activeIssue.id)}
                      disabled={activeIssue.fakes.includes(currentUserEmail) || activeIssue.status === "Resolved"}
                      className="flex items-center gap-1 px-3 py-1.5 bg-rose-500/5 hover:bg-rose-500/10 disabled:bg-slate-900 border border-rose-500/15 disabled:border-slate-800 text-xs font-semibold text-rose-400 disabled:text-slate-500 rounded-lg transition"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Flag Fake
                    </button>
                  </div>
                </div>

                {/* Validation Progress Indicator */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      {activeIssue.validations.length >= 3 ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                          ✓ Verified ({activeIssue.validations.length} approvals)
                        </span>
                      ) : (
                        <span>Validations: {activeIssue.validations.length} / 3 required</span>
                      )}
                    </span>
                    <span className="text-rose-400">Flags: {activeIssue.fakes.length} suspect</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, (activeIssue.validations.length / 3) * 100)}%` }}
                    />
                    <div
                      className="h-full bg-rose-500/70 transition-all duration-300"
                      style={{ width: `${Math.min(100, (activeIssue.fakes.length / 3) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* DYNAMIC AI DISPATCH INSIGHTS */}
              {activeIssue.aiAnalysis && (
                <div className="bg-indigo-950/20 border border-indigo-900/30 p-4.5 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                    <Cpu className="w-4 h-4 text-indigo-400" />
                    <span>AI-Powered Operational Dispatch Analysis</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Routed Department</span>
                      <span className="text-slate-200 font-semibold">{activeIssue.aiAnalysis.primaryDepartment}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Estimated SLA Repair</span>
                      <span className="text-slate-200 font-semibold font-mono">{activeIssue.aiAnalysis.estimatedResolutionDays} Days</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-1.5 border-t border-indigo-950/40 text-xs">
                    <span className="text-[10px] text-indigo-400 block font-bold uppercase tracking-wider">AI Calculated Risk Profile</span>
                    <p className="text-slate-300 leading-normal italic">
                      "{activeIssue.aiAnalysis.riskFactors}"
                    </p>
                  </div>
                </div>
              )}

              {/* EVENT RESOLUTION TIMELINE */}
              <div className="space-y-4">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Lifecycle Tracking Timeline
                </span>
                <div className="relative pl-5 border-l border-slate-800 space-y-4 ml-2.5">
                  {activeIssue.statusTimeline.map((item, index) => (
                    <div key={`timeline-${index}`} className="relative">
                      {/* Timeline dot */}
                      <span className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full border border-slate-900 flex items-center justify-center ${
                        item.status === "Resolved"
                          ? "bg-emerald-500"
                          : item.status === "In Progress"
                          ? "bg-amber-500"
                          : "bg-indigo-500"
                      }`} />
                      <div className="text-xs">
                        <span className="font-bold text-slate-300 mr-2">{item.status}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(item.updatedAt).toLocaleString()}
                        </span>
                        <p className="text-slate-400 text-[11px] mt-1 italic">
                          "{item.note}"
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CITIZEN CHAT & OFFICIAL RESOLUTIONS */}
              <div className="space-y-4">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Citizen Discussion & Updates ({activeIssue.comments.length})
                </span>

                {/* Comment list */}
                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                  {activeIssue.comments.length === 0 ? (
                    <p className="text-xs text-slate-500 italic py-2">No discussion comments posted yet. Start the dialogue!</p>
                  ) : (
                    activeIssue.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                          comment.isOfficial
                            ? "bg-blue-950/15 border-blue-500/20 shadow-sm"
                            : "bg-brand-bg/40 border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-300">{comment.userName}</span>
                            {comment.isOfficial && (
                              <span className="flex items-center gap-0.5 bg-blue-500/10 text-blue-400 text-[9px] font-extrabold px-1.5 py-0.5 rounded border border-blue-500/20 uppercase">
                                <ShieldCheck className="w-2.5 h-2.5" /> Official Rep
                              </span>
                            )}
                          </div>
                          <span className="text-slate-500 font-mono">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-slate-400 leading-relaxed">{comment.text}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Add Comment Form */}
                <form onSubmit={handlePostComment} className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] text-slate-500">Post an update or question</label>
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-400 cursor-pointer hover:text-slate-200">
                      <input
                        type="checkbox"
                        checked={testAsOfficial}
                        onChange={(e) => setTestAsOfficial(e.target.checked)}
                        className="rounded border-slate-800 bg-brand-bg text-indigo-600 focus:ring-0"
                      />
                      <span>Simulate City Utility Worker/Official</span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={testAsOfficial ? "Write official municipal report/action update..." : "Type citizen message..."}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="flex-1 bg-brand-bg border border-slate-800 text-xs text-slate-200 placeholder-slate-500 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500/60 transition"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingComment || !commentText.trim()}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-xs font-bold text-slate-100 rounded-xl px-4 py-2.5 transition shrink-0"
                    >
                      Post
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Quick footer resolution drawer */}
            {activeIssue.status !== "Resolved" && (
              <div className="p-4 bg-brand-header/80 border-t border-slate-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">Is this issue already resolved?</h4>
                  <p className="text-[11px] text-slate-500">Provide direct crowd verification to close the loop.</p>
                </div>
                <button
                  onClick={() => setShowResolveModal(true)}
                  className="flex items-center gap-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs text-slate-100 rounded-xl transition shadow-md shadow-emerald-950/30"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm & Resolve (+25 Pts)
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-brand-card border border-slate-800 rounded-2xl h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="p-4 rounded-full bg-brand-bg border border-slate-800 flex items-center justify-center">
              <SlidersHorizontal className="w-8 h-8 text-slate-500 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-200">No Incident Selected</h3>
              <p className="text-xs text-slate-500 max-w-[280px] mx-auto mt-1 leading-normal">
                Click on a report in the feed or select an interactive map pin to view deep timeline audits and comments.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* RESOLUTION MODAL SUBMISSION FORM */}
      {showResolveModal && activeIssue && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-brand-card border border-slate-800 rounded-2xl max-w-md w-full overflow-hidden p-6 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-100">Confirm Community Resolution</h3>
            </div>
            <p className="text-xs text-slate-400 leading-normal">
              You are certifying that the issue <strong className="text-slate-200">"{activeIssue.title}"</strong> has been successfully fixed/resolved. Please supply a brief note or visual proof summary for city dispatch records.
            </p>
            <form onSubmit={handleConfirmResolve} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Proof / Resolution Notes</label>
                <textarea
                  required
                  placeholder="E.g., I walked past this corner today and the swing sets are fully installed/safe."
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  className="w-full bg-brand-bg border border-slate-800 text-xs text-slate-200 placeholder-slate-600 rounded-xl p-3 h-20 outline-none focus:border-indigo-500/60 resize-none transition"
                />
              </div>

              <div className="flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="px-4 py-2 text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResolving || !resolveNote.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-100 rounded-xl transition"
                >
                  {isResolving ? "Filing report..." : "Verify Resolution (+25 Pts)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
