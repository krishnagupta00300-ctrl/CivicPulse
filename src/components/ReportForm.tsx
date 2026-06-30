import React, { useState, useRef } from "react";
import { Sparkles, MapPin, Upload, Info, AlertTriangle, Check, Loader2 } from "lucide-react";
import { Issue, AIAnalysis } from "../types";

interface ReportFormProps {
  onSubmitIssue: (data: {
    title: string;
    description: string;
    category: string;
    severity: "Low" | "Medium" | "High" | "Critical";
    latitude: number;
    longitude: number;
    locationName: string;
    image?: string;
  }) => Promise<void>;
  currentUserEmail: string;
}

// Preset visual images for fast mock reporting
const PRESET_MOCK_IMAGES = [
  {
    name: "Pothole Damage",
    url: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=400",
    description: "Deep pothole filled with rainwater on a public lane.",
  },
  {
    name: "Streetlight Vandalism",
    url: "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&q=80&w=400",
    description: "Damaged electric control panel and darkened lamppost.",
  },
  {
    name: "Dumpster Trash Spill",
    url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=400",
    description: "Overflowing trash dumpster and cardboard on pavement.",
  },
  {
    name: "Park Play Equipment",
    url: "https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&q=80&w=400",
    description: "Rusty, broken swing chains in the community playground.",
  },
];

export default function ReportForm({ onSubmitIssue, currentUserEmail }: ReportFormProps) {
  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Roads & Traffic");
  const [severity, setSeverity] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [latitude, setLatitude] = useState(40.7150);
  const [longitude, setLongitude] = useState(-74.0000);
  const [locationName, setLocationName] = useState("Market District Main St");
  const [imageBase64, setImageBase64] = useState<string | null>(null);

  // States for AI categorization
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // General states
  const [dragActive, setDragActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File drag-and-drop helpers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setImageBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Preset picker helper
  const handleSelectPreset = (url: string) => {
    setImageBase64(url);
  };

  // AI categorization trigger
  const runAICategorization = async () => {
    if (!title.trim() || !description.trim()) {
      setAiError("Please supply a Title and Description first so the AI can analyze.");
      return;
    }

    setIsAnalyzing(true);
    setAiError(null);
    setAiAnalysis(null);

    try {
      const response = await fetch("/api/ai/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          image: imageBase64,
        }),
      });

      if (!response.ok) throw new Error("AI pipeline error");
      const data = await response.json();
      setAiAnalysis(data);
    } catch (e) {
      console.error(e);
      setAiError("Gemini analysis offline. Falling back to rule-based categorizations.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Apply recommendation
  const applyAIRecommendation = () => {
    if (!aiAnalysis) return;
    setCategory(aiAnalysis.suggestedCategory);
    setSeverity(aiAnalysis.suggestedSeverity);
  };

  // Map coordinate clicks simulator inside form
  const handleCoordsClick = (dx: number, dy: number) => {
    // Modify lat/lng by offset based on clicking grid buttons
    const newLat = parseFloat((latitude + dx).toFixed(4));
    const newLng = parseFloat((longitude + dy).toFixed(4));
    setLatitude(newLat);
    setLongitude(newLng);

    // Dynamic names matching districts
    if (newLat > 40.7200) {
      setLocationName(`River Road Sector (${newLat}, ${newLng})`);
    } else if (newLat < 40.7100) {
      setLocationName(`Pine Forest Sector (${newLat}, ${newLng})`);
    } else {
      setLocationName(`Main Street Center District (${newLat}, ${newLng})`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !locationName.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmitIssue({
        title,
        description,
        category,
        severity,
        latitude,
        longitude,
        locationName,
        image: imageBase64 || undefined,
      });

      // Clear form
      setTitle("");
      setDescription("");
      setImageBase64(null);
      setAiAnalysis(null);
      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 5000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-start animate-fadeIn">
      {/* LEFT COLUMN: REPORT DETAILS FORM (7 cols) */}
      <form onSubmit={handleSubmit} className="lg:col-span-7 bg-brand-card border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <div>
            <h3 className="text-sm font-bold text-slate-100">Report Community Hazard</h3>
            <p className="text-xs text-slate-400 mt-0.5">Submit an incident. Let AI categorize and dispatch it instantly.</p>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">Reporter: {currentUserEmail}</span>
        </div>

        {/* Title Input */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Report Title</label>
          <input
            type="text"
            required
            placeholder="e.g., Deep pothole, missing sewer cover, vandalized lamp..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-brand-bg border border-slate-800 focus:border-indigo-500/60 text-xs text-slate-200 placeholder-slate-600 rounded-xl px-3.5 py-2.5 outline-none transition"
          />
        </div>

        {/* Description Input */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Incident Details & Observations</label>
          <textarea
            required
            placeholder="Describe the exact issue. Be descriptive so our AI Dispatch algorithm can correctly evaluate security and structural risks..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-brand-bg border border-slate-800 focus:border-indigo-500/60 text-xs text-slate-200 placeholder-slate-600 rounded-xl p-3.5 h-24 outline-none resize-none transition"
          />
        </div>

        {/* Drag and Drop File Upload */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Upload Visual Evidence (Image/Video)</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Upload Area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer flex flex-col items-center justify-center space-y-2 transition ${
                dragActive
                  ? "border-indigo-500 bg-indigo-500/5"
                  : "border-slate-800 hover:border-slate-700 bg-brand-bg/20"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {imageBase64 ? (
                <div className="relative w-full h-24 rounded-lg overflow-hidden border border-slate-800">
                  <img src={imageBase64} alt="Evidence" className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition duration-200">
                    <span className="text-[10px] font-bold text-slate-100">Change Photo</span>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="w-5 h-5 text-slate-500" />
                  <p className="text-[11px] font-medium text-slate-300">Drag & drop photo or click to upload</p>
                  <p className="text-[9px] text-slate-500">Supports PNG, JPG, or GIF</p>
                </>
              )}
            </div>

            {/* Quick Presets Picker */}
            <div className="space-y-2">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Or Select Realistic Presets:</span>
              <div className="grid grid-cols-2 gap-1.5">
                {PRESET_MOCK_IMAGES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleSelectPreset(preset.url)}
                    className="flex items-center gap-1.5 p-1.5 bg-brand-bg border border-slate-800 hover:border-indigo-500/30 text-left rounded-lg transition overflow-hidden group"
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded object-cover"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-slate-300 truncate block group-hover:text-indigo-400">{preset.name}</span>
                      <span className="text-[8px] text-slate-500 truncate block">Click to attach</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Location Selector HUD */}
        <div className="p-4 bg-brand-bg/40 border border-slate-800/80 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" /> Geographic GPS Location
            </span>
            <span className="text-[9px] text-indigo-400 italic font-semibold">Tip: Click buttons to offset coordinates</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Coordinates list */}
            <div className="space-y-2 bg-brand-bg/80 border border-slate-800 p-3 rounded-lg">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-slate-500">LATITUDE:</span>
                <span className="text-slate-200">{latitude}</span>
              </div>
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-slate-500">LONGITUDE:</span>
                <span className="text-slate-200">{longitude}</span>
              </div>
              <div className="flex flex-wrap gap-1 pt-1.5 border-t border-slate-900 justify-end">
                <button type="button" onClick={() => handleCoordsClick(0.002, 0)} className="px-1.5 py-0.5 bg-brand-card hover:bg-brand-card-hover rounded font-mono text-[9px] text-slate-400 border border-slate-800">Lat +</button>
                <button type="button" onClick={() => handleCoordsClick(-0.002, 0)} className="px-1.5 py-0.5 bg-brand-card hover:bg-brand-card-hover rounded font-mono text-[9px] text-slate-400 border border-slate-800">Lat -</button>
                <button type="button" onClick={() => handleCoordsClick(0, 0.0025)} className="px-1.5 py-0.5 bg-brand-card hover:bg-brand-card-hover rounded font-mono text-[9px] text-slate-400 border border-slate-800">Lng +</button>
                <button type="button" onClick={() => handleCoordsClick(0, -0.0025)} className="px-1.5 py-0.5 bg-brand-card hover:bg-brand-card-hover rounded font-mono text-[9px] text-slate-400 border border-slate-800">Lng -</button>
              </div>
            </div>

            {/* Landmark text input */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 uppercase tracking-wider block">Landmark / Street Address</label>
              <input
                type="text"
                required
                placeholder="E.g., 23 Pine St (Outside Library)"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full bg-brand-bg border border-slate-800 text-xs text-slate-200 placeholder-slate-600 rounded-lg px-3 py-2 outline-none"
              />
              <span className="text-[9px] text-slate-500 leading-normal block">
                This address will associate your report with city navigation maps.
              </span>
            </div>
          </div>
        </div>

        {/* Manual Category/Severity Overrides */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-brand-bg border border-slate-800 text-xs text-slate-300 rounded-xl p-2.5 outline-none focus:border-indigo-500"
            >
              <option value="Roads & Traffic">Roads & Traffic</option>
              <option value="Waste Management">Waste Management</option>
              <option value="Public Safety">Public Safety</option>
              <option value="Water & Sanitation">Water & Sanitation</option>
              <option value="Streetlights & Electricity">Streetlights & Electricity</option>
              <option value="Parks & Environment">Parks & Environment</option>
              <option value="Stray Animals">Stray Animals</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hazard Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
              className="w-full bg-brand-bg border border-slate-800 text-xs text-slate-300 rounded-xl p-2.5 outline-none focus:border-indigo-500"
            >
              <option value="Low">Low Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="High">High Priority</option>
              <option value="Critical">Critical Emergency</option>
            </select>
          </div>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex items-center gap-2 text-xs text-emerald-400 animate-fadeIn">
            <Check className="w-4 h-4 shrink-0" />
            <span>Success! Report submitted. You earned 15 Community Points!</span>
          </div>
        )}

        {/* Submit Bar */}
        <div className="pt-3 border-t border-slate-800 flex gap-3">
          <button
            type="submit"
            disabled={isSubmitting || !title.trim() || !description.trim()}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-850 disabled:text-slate-500 text-xs font-bold text-slate-100 rounded-xl py-3 transition shadow-md shadow-indigo-950/35"
          >
            {isSubmitting ? "Filing Community Report..." : "Submit Community Report (+15 Pts)"}
          </button>
        </div>
      </form>

      {/* RIGHT COLUMN: REAL-TIME AI CLASSIFICATION PANELS (5 cols) */}
      <div className="lg:col-span-5 bg-brand-card border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
            <h4 className="text-xs font-bold text-slate-100">AI Dispatch Copilot</h4>
          </div>
          <span className="text-[9px] font-bold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">
            Powered by Gemini
          </span>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Before submitting, click below to trigger a Gemini deep inspection. It automatically identifies the category, estimates restoration days, and creates safety risk factors.
        </p>

        {/* Analysis trigger button */}
        <button
          type="button"
          onClick={runAICategorization}
          disabled={isAnalyzing || !title.trim() || !description.trim()}
          className="w-full flex items-center justify-center gap-2 bg-indigo-600/10 hover:bg-indigo-600/20 disabled:bg-brand-bg/40 text-xs font-bold text-indigo-400 disabled:text-slate-600 border border-indigo-500/20 disabled:border-slate-800 rounded-xl py-2.5 transition"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing report with Gemini...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run AI Dispatch Agent</span>
            </>
          )}
        </button>

        {/* AI Error */}
        {aiError && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-400 rounded-xl leading-normal">
            <AlertTriangle className="w-4 h-4 shrink-0 inline-block mr-1.5 -mt-0.5" />
            {aiError}
          </div>
        )}

        {/* Analysis Result Display */}
        {aiAnalysis ? (
          <div className="space-y-4 pt-2 animate-scaleUp">
            {/* Card HUD */}
            <div className="p-4 bg-brand-bg/80 border border-slate-800 rounded-xl space-y-3 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Classification</span>
                <span className="text-[9px] text-emerald-400 font-bold flex items-center gap-0.5 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
                  Ready
                </span>
              </div>

              {/* Suggestions */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block">Suggested Category:</span>
                  <span className="text-indigo-400 font-bold">{aiAnalysis.suggestedCategory}</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block">Severity Priority:</span>
                  <span className="text-rose-400 font-bold">{aiAnalysis.suggestedSeverity}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1.5 border-t border-slate-900">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block">Target SLA Resolution:</span>
                  <span className="text-slate-300 font-semibold">{aiAnalysis.estimatedResolutionDays} Days</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block">Routing Department:</span>
                  <span className="text-slate-300 font-semibold">{aiAnalysis.primaryDepartment}</span>
                </div>
              </div>

              {/* Risk profile */}
              <div className="space-y-1.5 pt-2 border-t border-slate-900">
                <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">AI Safety Risk Forecast:</span>
                <p className="text-[11px] text-slate-300 italic leading-relaxed">
                  "{aiAnalysis.riskFactors}"
                </p>
              </div>

              {/* Action plan */}
              <div className="space-y-1.5 pt-1 text-[11px]">
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">SLA Response Plan:</span>
                <p className="text-slate-300 leading-normal">
                  {aiAnalysis.actionPlan}
                </p>
              </div>
            </div>

            {/* Accept recommendations */}
            <button
              type="button"
              onClick={applyAIRecommendation}
              className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-100 text-xs font-bold py-2.5 rounded-xl transition shadow-md shadow-emerald-950/20"
            >
              <Check className="w-4 h-4" />
              <span>Apply AI Recommendations to Form</span>
            </button>
          </div>
        ) : (
          !isAnalyzing && (
            <div className="py-12 border border-slate-800/40 border-dashed rounded-xl flex flex-col items-center justify-center text-center p-6 bg-brand-bg/10">
              <Sparkles className="w-6 h-6 text-slate-600 mb-2 animate-pulse" />
              <p className="text-xs text-slate-500 font-semibold">AI Prediction Engine Dormant</p>
              <p className="text-[10px] text-slate-600 mt-1 max-w-[200px]">
                Enter incident title and description to activate automated routing.
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
