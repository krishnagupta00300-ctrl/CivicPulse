import React, { useState } from "react";
import { Citizen, Challenge } from "../types";
import { Award, Users, Trophy, Zap, Calendar, Heart, Trash2, CheckCircle, ShieldAlert, Trees } from "lucide-react";

interface CommunityHubProps {
  citizens: Citizen[];
  challenges: Challenge[];
  onJoinChallenge: (challengeId: string) => Promise<void>;
  currentUserEmail: string;
}

// Available Badges database for visual displays
const ALL_BADGES = [
  { id: "badge-first-report", name: "First Responder", desc: "Submitted your first community report to CivicPulse.", icon: ShieldAlert, color: "text-rose-400 bg-rose-500/10 border-rose-500/20" },
  { id: "badge-5-validations", name: "Eagle Eye", desc: "Successfully validated 5 different community reports.", icon: CheckCircle, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { id: "badge-pillar", name: "Community Pillar", desc: "Confirmed and successfully closed out an active incident.", icon: Heart, color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" },
  { id: "badge-super-val", name: "Super Validator", desc: "Validated 10 or more community reports.", icon: Users, color: "text-teal-400 bg-teal-500/10 border-teal-500/20" },
  { id: "badge-eco", name: "Eco Champion", desc: "Reported or resolved 2+ environmental/waste incidents.", icon: Trash2, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
];

export default function CommunityHub({
  citizens,
  challenges,
  onJoinChallenge,
  currentUserEmail,
}: CommunityHubProps) {
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const handleJoin = async (id: string) => {
    setJoiningId(id);
    try {
      await onJoinChallenge(id);
    } catch (e) {
      console.error(e);
    } finally {
      setJoiningId(null);
    }
  };

  // Find the active profile
  const activeCitizen = citizens.find((c) => c.email.toLowerCase() === currentUserEmail.toLowerCase()) || null;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Active User Rank Panel */}
      {activeCitizen && (
        <div className="bg-gradient-to-r from-brand-card to-[#121217] border border-indigo-900/30 p-5 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
              <Trophy className="w-8 h-8 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Your Active Civic Profile</span>
              <h3 className="text-base font-bold text-slate-100 mt-0.5">{activeCitizen.name}</h3>
              <p className="text-xs text-slate-400">{activeCitizen.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 text-center border-t md:border-t-0 md:border-l border-slate-800/80 pt-4 md:pt-0 md:pl-8">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Total Points</span>
              <span className="text-lg font-extrabold text-indigo-300 font-mono mt-0.5 block">{activeCitizen.points}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Reports</span>
              <span className="text-lg font-extrabold text-slate-300 font-mono mt-0.5 block">{activeCitizen.reportedCount}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Validations</span>
              <span className="text-lg font-extrabold text-slate-300 font-mono mt-0.5 block">{activeCitizen.validatedCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Grid: Challenges (left) vs Leaderboard (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Community Volunteer Projects (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <Calendar className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-100">Scheduled Community Challenges</h3>
              <p className="text-xs text-slate-400 mt-0.5">Participate in neighborhood cleanups & plantings to earn high points.</p>
            </div>
          </div>

          <div className="space-y-4">
            {challenges.map((ch) => {
              const isJoined = ch.participants.includes(currentUserEmail);

              return (
                <div
                  key={ch.id}
                  className="bg-brand-card border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-500">
                      📅 Date: {ch.date}
                    </span>
                    <span className="text-xs font-bold font-mono text-indigo-400 bg-indigo-500/5 px-2.5 py-0.5 rounded-full border border-indigo-500/10">
                      +{ch.points} pts reward
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      {ch.category === "Parks & Environment" ? (
                        <Trees className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Trash2 className="w-4 h-4 text-orange-400" />
                      )}
                      {ch.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {ch.description}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-slate-950 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2.5">
                        {ch.participants.map((email, i) => (
                          <div
                            key={`part-${i}`}
                            className="w-6 h-6 rounded-full border border-slate-900 bg-slate-800 flex items-center justify-center text-[8px] font-bold text-indigo-300 font-mono uppercase"
                            title={email}
                          >
                            {email.substring(0, 2)}
                          </div>
                        ))}
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {ch.participants.length} Citizens attending
                      </span>
                    </div>

                    <button
                      onClick={() => handleJoin(ch.id)}
                      disabled={isJoined || joiningId === ch.id}
                      className={`text-[11px] font-bold px-4 py-2 rounded-xl transition shadow-md ${
                        isJoined
                          ? "bg-brand-bg border border-slate-800 text-slate-500 cursor-default"
                          : "bg-indigo-600 hover:bg-indigo-500 text-slate-100 shadow-indigo-950/20"
                      }`}
                    >
                      {isJoined ? "✓ Attending" : "Register & Join Event (+10 Pts)"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Citizens Leaderboard (5 cols) */}
        <div className="lg:col-span-5 bg-brand-card border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Trophy className="w-4.5 h-4.5 text-amber-400" />
            <h4 className="text-xs font-bold text-slate-100">Global Citizen Leaderboard</h4>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {citizens.map((citizen, idx) => {
              const isCurrentUser = citizen.email.toLowerCase() === currentUserEmail.toLowerCase();
              const rankIcon = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`;

              return (
                <div
                  key={citizen.email}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition ${
                    isCurrentUser
                      ? "bg-indigo-950/20 border-indigo-500/35"
                      : "bg-brand-bg/40 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-500 w-5 text-center">{rankIcon}</span>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-200 block truncate leading-normal">
                        {citizen.name} {isCurrentUser && <span className="text-[9px] bg-indigo-500/25 text-indigo-300 font-extrabold px-1 rounded uppercase tracking-wider">You</span>}
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {citizen.badges.length === 0 ? (
                          <span className="text-[9px] text-slate-600 font-medium">No badges unlocked yet</span>
                        ) : (
                          citizen.badges.map((b) => (
                            <span
                              key={b.id}
                              className="text-[8px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800 font-medium"
                              title={b.description}
                            >
                              🏆 {b.name}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-indigo-400 font-bold font-mono block text-sm leading-none">{citizen.points}</span>
                    <span className="text-[8px] text-slate-500 block uppercase font-bold mt-1">Points</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Badges Gallery Shelf */}
      <div className="bg-brand-card/50 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-900">
          <Award className="w-5 h-5 text-emerald-400" />
          <div>
            <h4 className="text-xs font-bold text-slate-100">Achievement Badge Gallery</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Explore unlockable awards. Level up your profile ranking with every action.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
          {ALL_BADGES.map((b) => {
            const IconComponent = b.icon;
            // check if user has it
            const hasBadge = activeCitizen?.badges.some((cb) => cb.id === b.id);

            return (
              <div
                key={b.id}
                className={`p-3.5 rounded-xl border flex flex-col items-center justify-between text-center space-y-2 transition duration-200 ${
                  hasBadge
                    ? "bg-brand-bg border-slate-800"
                    : "bg-brand-bg/20 border-brand-bg/40 opacity-40 hover:opacity-60"
                }`}
              >
                <div className={`p-2.5 rounded-xl border ${hasBadge ? b.color : "text-slate-600 bg-slate-950/40 border-slate-850"}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] font-bold text-slate-200 block line-clamp-1">{b.name}</span>
                  <span className="text-[9px] text-slate-500 leading-normal block line-clamp-2">{b.desc}</span>
                </div>
                {hasBadge ? (
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                    Unlocked
                  </span>
                ) : (
                  <span className="text-[8px] text-slate-600 font-bold uppercase tracking-wider">
                    Locked
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
