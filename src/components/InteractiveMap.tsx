import React, { useMemo } from "react";
import { Issue } from "../types";
import { MapPin, Info, AlertTriangle, ShieldCheck } from "lucide-react";

interface InteractiveMapProps {
  issues: Issue[];
  selectedIssueId: string | null;
  onSelectIssue: (issueId: string) => void;
  pickMode?: boolean;
  pickedCoords?: { latitude: number; longitude: number; locationName: string } | null;
  onPickCoords?: (coords: { latitude: number; longitude: number; locationName: string }) => void;
}

// Bounding box for CivicCity
const MIN_LAT = 40.7000;
const MAX_LAT = 40.7300;
const MIN_LNG = -74.0200;
const MAX_LNG = -73.9800;

export default function InteractiveMap({
  issues,
  selectedIssueId,
  onSelectIssue,
  pickMode = false,
  pickedCoords,
  onPickCoords,
}: InteractiveMapProps) {
  // Convert lat/lng to percentage coordinates on our SVG map (X: 0-100, Y: 0-100)
  const getMapCoords = (lat: number, lng: number) => {
    const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 100;
    // Y is inverted since SVG 0 is top
    const y = (1 - (lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * 100;
    return { x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) };
  };

  // Click handler on the map canvas to pick coordinates
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!pickMode || !onPickCoords) return;

    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert pixel click to percentage
    const pctX = (clickX / rect.width) * 100;
    const pctY = (clickY / rect.height) * 100;

    // Convert percentage back to lat/lng within bounding box
    const lng = MIN_LNG + (pctX / 100) * (MAX_LNG - MIN_LNG);
    const lat = MIN_LAT + (1 - pctY / 100) * (MAX_LAT - MIN_LAT);

    // Approximate landmark name based on click location
    let locationName = "Custom Location";
    if (lat > 40.7200 && lng < -74.0000) {
      locationName = `Near River Road North (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } else if (lat < 40.7100 && lng > -74.0000) {
      locationName = `Near Pine Forest Park (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } else if (lat > 40.7130 && lat < 40.7180 && lng > -73.9950) {
      locationName = `Near Market Square Alley (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } else if (lng < -74.0100) {
      locationName = `Oak Boulevard Sector (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    } else {
      locationName = `Civic Center District (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    }

    onPickCoords({
      latitude: parseFloat(lat.toFixed(6)),
      longitude: parseFloat(lng.toFixed(6)),
      locationName,
    });
  };

  // Dynamic heatmaps calculation (places with high severity active issues)
  const hotspots = useMemo(() => {
    const active = issues.filter(i => i.status !== "Resolved");
    return active.map(i => {
      const coords = getMapCoords(i.latitude, i.longitude);
      let radius = 24;
      if (i.severity === "Critical") radius = 48;
      if (i.severity === "High") radius = 36;
      return { ...coords, radius, id: i.id };
    });
  }, [issues]);

  const activeIssue = useMemo(() => {
    return issues.find(i => i.id === selectedIssueId);
  }, [issues, selectedIssueId]);

  return (
    <div className="flex flex-col h-full bg-brand-card rounded-2xl border border-slate-800 overflow-hidden shadow-2xl relative">
      {/* Header Banner */}
      <div className="p-4 bg-brand-header border-b border-slate-800/80 flex items-center justify-between z-10">
        <div>
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            Live Civic Map & Hotspots
          </h3>
          <p className="text-xs text-slate-400">
            {pickMode ? "🎯 Click anywhere on map to set report coordinates" : "Interactive real-time community status grid"}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400 bg-brand-bg px-2.5 py-1 rounded-lg border border-slate-800">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Critical/High
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Medium
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Resolved
          </div>
        </div>
      </div>

      {/* Map Content */}
      <div className="flex-1 relative bg-brand-bg flex items-center justify-center overflow-hidden">
        {/* SVG Drawing Canvas */}
        <svg
          id="civic-map"
          className={`w-full h-full min-h-[380px] max-h-[500px] select-none transition-all duration-300 ${
            pickMode ? "cursor-crosshair hover:brightness-110" : ""
          }`}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          onClick={handleMapClick}
        >
          {/* DEFINITIONS for filters and gradients */}
          <defs>
            <radialGradient id="hotspot-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="critical-spot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="river-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* GRID WATERMARK / COORDINATES PATTERN */}
          <g opacity="0.05">
            <line x1="10" y1="0" x2="10" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="20" y1="0" x2="20" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="30" y1="0" x2="30" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="40" y1="0" x2="40" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="50" y1="0" x2="50" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="60" y1="0" x2="60" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="70" y1="0" x2="70" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="80" y1="0" x2="80" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="90" y1="0" x2="90" y2="100" stroke="#f1f5f9" strokeWidth="0.2" />

            <line x1="0" y1="10" x2="100" y2="10" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="20" x2="100" y2="20" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="30" x2="100" y2="30" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="40" x2="100" y2="40" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="60" x2="100" y2="60" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="70" x2="100" y2="70" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="80" x2="100" y2="80" stroke="#f1f5f9" strokeWidth="0.2" />
            <line x1="0" y1="90" x2="100" y2="90" stroke="#f1f5f9" strokeWidth="0.2" />
          </g>

          {/* GREEN ZONES (PARKS) */}
          {/* Pine Forest Park - Bottom Right */}
          <rect x="58" y="60" width="38" height="32" rx="4" fill="#065f46" fillOpacity="0.15" stroke="#059669" strokeWidth="0.2" strokeDasharray="1,1" />
          <text x="77" y="77" fill="#34d399" fontSize="2.5" fontWeight="semibold" opacity="0.6" textAnchor="middle">Pine Forest Park</text>

          {/* Market Square District - Middle Right */}
          <rect x="68" y="22" width="26" height="24" rx="3" fill="#9a3412" fillOpacity="0.1" stroke="#ea580c" strokeWidth="0.15" />
          <text x="81" y="35" fill="#f97316" fontSize="2" opacity="0.6" textAnchor="middle">Market Square</text>

          {/* Civic Heights residential - Top Left */}
          <rect x="4" y="6" width="34" height="22" rx="4" fill="#1e1b4b" fillOpacity="0.2" stroke="#4338ca" strokeWidth="0.15" />
          <text x="21" y="18" fill="#818cf8" fontSize="2" opacity="0.5" textAnchor="middle">Civic Heights District</text>

          {/* PHYSICAL GEOGRAPHY (RIVERWAY) */}
          {/* River running from bottom-left to top-right diagonally */}
          <path
            d="M 0 100 Q 25 80 40 50 T 100 12 L 100 0 L 90 0 Q 30 45 15 75 T 0 92 Z"
            fill="url(#river-grad)"
          />
          <text x="24" y="68" fill="#60a5fa" fontSize="1.8" fontStyle="italic" opacity="0.5" transform="rotate(-32, 24, 68)">Eastside River</text>

          {/* ROAD GRIDWAYS */}
          {/* Main Street running horizontal */}
          <line x1="0" y1="45" x2="100" y2="45" stroke="#334155" strokeWidth="1.6" />
          <line x1="0" y1="45" x2="100" y2="45" stroke="#f8fafc" strokeWidth="0.1" strokeDasharray="1.5,1.5" opacity="0.3" />
          <text x="12" y="43" fill="#94a3b8" fontSize="1.6" opacity="0.6">Main Street</text>

          {/* Oak Boulevard running vertical */}
          <line x1="30" y1="0" x2="30" y2="100" stroke="#334155" strokeWidth="1.6" />
          <line x1="30" y1="0" x2="30" y2="100" stroke="#f8fafc" strokeWidth="0.1" strokeDasharray="1.5,1.5" opacity="0.3" />
          <text x="32" y="93" fill="#94a3b8" fontSize="1.6" opacity="0.6" transform="rotate(90, 32, 93)">Oak Boulevard</text>

          {/* River Road running alongside the river */}
          <path
            d="M 0 93 Q 23 74 38 44 T 98 6"
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.2"
          />
          <text x="50" y="30" fill="#64748b" fontSize="1.6" opacity="0.5" transform="rotate(-30, 50, 30)">River Road</text>

          {/* Diagonals */}
          <line x1="0" y1="10" x2="70" y2="100" stroke="#1e293b" strokeWidth="0.8" opacity="0.6" />
          <line x1="30" y1="10" x2="100" y2="80" stroke="#1e293b" strokeWidth="0.8" opacity="0.6" />

          {/* ACTIVE ISSUE HOTSPOT HEATMAPS */}
          {!pickMode && hotspots.map((spot) => (
            <circle
              key={`hotspot-${spot.id}`}
              cx={spot.x}
              cy={spot.y}
              r={spot.radius}
              fill={spot.radius > 36 ? "url(#critical-spot)" : "url(#hotspot-grad)"}
              pointerEvents="none"
            />
          ))}

          {/* DYNAMIC ISSUE MAP PINS */}
          {issues.map((issue) => {
            const { x, y } = getMapCoords(issue.latitude, issue.longitude);
            const isSelected = issue.id === selectedIssueId;

            // Pin colors based on severity / status
            let pinColor = "#3b82f6"; // default blue
            if (issue.status === "Resolved") {
              pinColor = "#10b981"; // green
            } else if (issue.severity === "Critical") {
              pinColor = "#ef4444"; // intense red
            } else if (issue.severity === "High") {
              pinColor = "#f97316"; // orange
            } else if (issue.severity === "Medium") {
              pinColor = "#eab308"; // amber
            } else {
              pinColor = "#a855f7"; // purple
            }

            return (
              <g
                key={`pin-g-${issue.id}`}
                className="cursor-pointer transition-all duration-200"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!pickMode) {
                    onSelectIssue(issue.id);
                  }
                }}
              >
                {/* Visual pulse for critical issues or selected issue */}
                {(issue.severity === "Critical" || isSelected) && issue.status !== "Resolved" && (
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 4}
                    fill={pinColor}
                    opacity="0.4"
                    className="animate-ping"
                    style={{ transformOrigin: `${x}px ${y}px`, animationDuration: isSelected ? '1.5s' : '3s' }}
                  />
                )}

                {/* Highlight backing circle */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 3.5 : 2.5}
                  fill={isSelected ? "#ffffff" : "#0f172a"}
                  stroke={pinColor}
                  strokeWidth={isSelected ? 0.8 : 0.4}
                />

                {/* Pin Head */}
                <circle
                  cx={x}
                  cy={y - 1}
                  r={isSelected ? 1.8 : 1.2}
                  fill={pinColor}
                />

                {/* Mini category visual icon indicator */}
                {isSelected && (
                  <path
                    d={`M ${x - 2} ${y - 4} L ${x + 2} ${y - 4} L ${x} ${y - 1} Z`}
                    fill={pinColor}
                  />
                )}
              </g>
            );
          })}

          {/* NEW ISSUE GPS PICKER MARKER */}
          {pickMode && pickedCoords && (
            <g>
              const { getMapCoords } = getMapCoords(pickedCoords.latitude, pickedCoords.longitude);
              <circle
                cx={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x}
                cy={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y}
                r="6"
                fill="#6366f1"
                opacity="0.3"
                className="animate-pulse"
                style={{ transformOrigin: `${getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x}px ${getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y}px` }}
              />
              <circle
                cx={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x}
                cy={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y}
                r="2"
                fill="#ffffff"
                stroke="#6366f1"
                strokeWidth="1"
              />
              {/* Target Hairlines */}
              <line
                x1={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x - 6}
                y1={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y}
                x2={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x + 6}
                y2={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y}
                stroke="#6366f1"
                strokeWidth="0.25"
              />
              <line
                x1={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x}
                y1={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y - 6}
                x2={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).x}
                y2={getMapCoords(pickedCoords.latitude, pickedCoords.longitude).y + 6}
                stroke="#6366f1"
                strokeWidth="0.25"
              />
            </g>
          )}
        </svg>

        {/* Floating Instruction Overlay */}
        {pickMode && (
          <div className="absolute top-4 left-4 right-4 bg-indigo-950/95 border border-indigo-800/60 p-2.5 rounded-lg text-xs text-indigo-200 flex items-center gap-2 shadow-lg animate-bounce">
            <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>Click any location on the map to pinpoint your community report!</span>
          </div>
        )}

        {/* Selected Issue Quick Peek HUD Card */}
        {!pickMode && activeIssue && (
          <div className="absolute bottom-4 left-4 right-4 bg-brand-card/95 backdrop-blur-md border border-slate-700/65 p-3.5 rounded-xl shadow-xl flex gap-3 animate-fadeIn z-10">
            <div className={`p-2.5 rounded-lg shrink-0 flex items-center justify-center self-start ${
              activeIssue.status === "Resolved"
                ? "bg-emerald-500/15 text-emerald-400"
                : activeIssue.severity === "Critical"
                ? "bg-rose-500/15 text-rose-400"
                : "bg-indigo-500/15 text-indigo-400"
            }`}>
              {activeIssue.status === "Resolved" ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  activeIssue.status === "Resolved"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : activeIssue.status === "In Progress"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-blue-500/20 text-blue-300"
                }`}>
                  {activeIssue.status}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  GPS: {activeIssue.latitude.toFixed(4)}, {activeIssue.longitude.toFixed(4)}
                </span>
              </div>
              <h4 className="text-xs font-semibold text-slate-100 truncate mt-1">
                {activeIssue.title}
              </h4>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {activeIssue.locationName}
              </p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800">
                <span className="text-[10px] text-indigo-400">
                  👍 {activeIssue.validations.length} citizens verified
                </span>
                <button
                  onClick={() => onSelectIssue(activeIssue.id)}
                  className="text-[10px] text-slate-200 bg-indigo-600 hover:bg-indigo-500 font-medium px-2 py-0.5 rounded transition"
                >
                  View Timeline & Discuss
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
