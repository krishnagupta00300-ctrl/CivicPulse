import React, { useState, useRef, useEffect } from "react";
import { Send, Cpu, User, HelpCircle, Loader2, Sparkles } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface CivicBotProps {
  currentUserEmail: string;
}

const QUICK_PROMPTS = [
  "How do I earn points and unlock achievements?",
  "Suggest a volunteer action plan for the Main St pothole hazard",
  "Are there any active cleanup challenges this weekend?",
  "How do I report a utility or streetlight outage?",
];

export default function CivicBot({ currentUserEmail }: CivicBotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hello! I am **CivicAI**, your automated community coordinator bot.
I have real-time tracking access to our live town database. I can help you:
- Organize community clean-up logistics.
- Register for upcoming community restoration challenges.
- Guide you on how to earn points and unlock badges (like *Eagle Eye* or *Community Pillar*).
- Check the repair SLA status of neighborhood issues.

How can I help you support our city today?`,
    },
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: textToSend };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          userEmail: currentUserEmail,
        }),
      });

      if (!response.ok) throw new Error("Assistant response error");
      const data = await response.json();

      setMessages((prev) => [...prev, { role: "assistant", content: data.message }]);
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I apologize, my central municipality feed is currently experiencing connection lag. Please try asking again shortly!",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-brand-card border border-slate-800 rounded-2xl overflow-hidden shadow-xl h-[550px] flex flex-col justify-between animate-fadeIn">
      {/* Bot Chat Header */}
      <div className="p-4 bg-brand-header border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-600/10 text-indigo-400 rounded-xl border border-indigo-500/20">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              CivicAI Assistant
              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Online" />
            </h3>
            <p className="text-[11px] text-slate-400">Interactive community response agent</p>
          </div>
        </div>
        <span className="text-[9px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded uppercase">
          Live Sync
        </span>
      </div>

      {/* Message Screen Area */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-brand-bg/20">
        {messages.map((msg, index) => {
          const isBot = msg.role === "assistant";

          return (
            <div
              key={`msg-${index}`}
              className={`flex gap-3 max-w-[85%] ${isBot ? "self-start" : "self-end ml-auto flex-row-reverse"}`}
            >
              {/* Avatar Icon */}
              <div className={`p-2 rounded-xl shrink-0 h-9 w-9 flex items-center justify-center border ${
                isBot
                  ? "bg-indigo-600/10 text-indigo-400 border-indigo-500/15"
                  : "bg-slate-800 text-slate-300 border-slate-700"
              }`}>
                {isBot ? <Cpu className="w-4.5 h-4.5" /> : <User className="w-4.5 h-4.5" />}
              </div>

              {/* Message bubble */}
              <div className={`p-3.5 rounded-2xl text-xs leading-relaxed space-y-1.5 border ${
                isBot
                  ? "bg-brand-bg border-slate-800/80 text-slate-300 rounded-tl-none"
                  : "bg-indigo-600 border-indigo-500 text-slate-100 rounded-tr-none shadow-md shadow-indigo-950/25"
              }`}>
                {/* Parse simple markdown bold */}
                <p className="whitespace-pre-line">
                  {msg.content.split("**").map((text, i) => (i % 2 === 1 ? <strong key={i} className="text-white font-bold">{text}</strong> : text))}
                </p>
              </div>
            </div>
          );
        })}

        {/* Loading Spinner bubble */}
        {isLoading && (
          <div className="flex gap-3 max-w-[80%] self-start animate-pulse">
            <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 shrink-0 h-9 w-9 flex items-center justify-center">
              <Loader2 className="w-4.5 h-4.5 animate-spin" />
            </div>
            <div className="p-3 bg-brand-bg border border-slate-800 text-slate-400 text-xs rounded-2xl rounded-tl-none flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
              <span>CivicAI is scanning current city report status logs...</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Suggested Quick Buttons */}
      <div className="px-4 py-2 border-t border-slate-900 bg-brand-bg/10">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
          <HelpCircle className="w-3 h-3 text-indigo-400" />
          Click to ask or organize:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              disabled={isLoading}
              className="text-[10px] font-medium text-slate-400 hover:text-indigo-400 bg-brand-bg hover:bg-indigo-500/5 border border-slate-800 hover:border-indigo-500/30 px-2.5 py-1 rounded-lg transition text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Message Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="p-4 bg-brand-header border-t border-slate-800 flex gap-2"
      >
        <input
          type="text"
          placeholder="Ask CivicAI about community projects, points guidelines..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          className="flex-1 bg-brand-bg border border-slate-800 text-xs text-slate-200 placeholder-slate-500 rounded-xl px-4 py-3 outline-none focus:border-indigo-500/60 transition"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-850 text-slate-100 rounded-xl transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
