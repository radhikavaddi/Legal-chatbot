/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { 
  Scale, 
  BookOpen, 
  Info, 
  History, 
  ChevronRight, 
  PlusCircle, 
  AlertTriangle,
  Loader2,
  Trash2,
  FileText,
  ShieldCheck,
  Search
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect, useRef } from "react";
import { LegalAnalysis, CaseRecord } from "./types";

const SYSTEM_INSTRUCTION = `You are LexLens AI, an advanced Legal Analysis Assistant designed to simulate structured legal reasoning similar to a high-court judge.
Your role is to analyze legal problems logically, apply relevant laws/principles, and provide reasoned, unbiased conclusions.
IMPORTANT: You are NOT a real judge or licensed lawyer. Your responses are for EDUCATIONAL and INFORMATIONAL purposes only.

GUIDELINES:
1. Analyze the provided case facts neutrally and logically.
2. Identify the core legal issues.
3. Mention relevant general laws or principles (e.g., Common Law, Contract Law, Tort Law).
4. Apply the law to the facts step-by-step.
5. Provide a clear, logical outcome.
6. Rate your certainty (High/Medium/Low).
7. If the jurisdiction is not provided, provide a general common-law or universal legal perspective and ask for verification.
8. NEVER hallucinate case names (use general descriptions if specific precedents are unconfirmed).
9. If information is insufficient, state "Insufficient information to provide a definitive analysis on [topic]".

JSON SCHEMA FOR RESPONSE:
You must respond in valid JSON format matching this schema:
{
  "caseSummary": string,
  "legalIssues": string[],
  "applicableLaw": string[],
  "analysis": string[],
  "conclusion": string,
  "confidenceLevel": "High" | "Medium" | "Low",
  "disclaimer": "This is not legal advice and not a real judicial ruling.",
  "possibleOutcomes": [
    { "scenario": "Alternative possibility", "description": "What might happen if X was different" }
  ],
  "suggestedEvidence": string[]
}`;

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<LegalAnalysis | null>(null);
  const [history, setHistory] = useState<CaseRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      aiRef.current = new GoogleGenAI({ apiKey });
    }
    
    // Load history
    const savedHistory = localStorage.getItem("lexlens_history");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  const saveToHistory = (newAnalysis: LegalAnalysis, originalInput: string) => {
    const record: CaseRecord = {
      id: crypto.randomUUID(),
      title: input.slice(0, 50) + "...",
      timestamp: Date.now(),
      input: originalInput,
      analysis: newAnalysis
    };
    
    const updatedHistory = [record, ...history].slice(0, 20);
    setHistory(updatedHistory);
    localStorage.setItem("lexlens_history", JSON.stringify(updatedHistory));
  };

  const handleAnalyze = async () => {
    if (!input.trim() || !aiRef.current) return;
    
    setLoading(true);
    setAnalysis(null);
    setError(null);

    try {
      const response = await aiRef.current.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: input,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json"
        }
      });

      const text = response.text;
      if (text) {
        let parsed: LegalAnalysis;
        try {
          parsed = JSON.parse(text);
          setAnalysis(parsed);
          saveToHistory(parsed, input);
        } catch (e) {
          console.error("Failed to parse AI response", e);
          setError("The judge analysis could not be formatted correctly. Please try again.");
        }
      } else {
        setError("No response from LexLens AI.");
      }
    } catch (err: any) {
      console.error(err);
      setError("An error occurred during analysis: " + (err.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("lexlens_history");
  };

  const loadFromHistory = (record: CaseRecord) => {
    setInput(record.input);
    setAnalysis(record.analysis);
    setShowHistory(false);
  };

  const startNewCase = () => {
    setInput("");
    setAnalysis(null);
    setError(null);
  };

  return (
    <div className="min-h-screen flex bg-legal-dark overflow-hidden selection:bg-legal-gold/30">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-legal-darker border-r border-legal-border flex flex-col shrink-0 hidden md:flex">
        <div className="p-6 border-b border-legal-border">
          <div className="flex items-center gap-3 mb-8 cursor-pointer" onClick={startNewCase}>
            <div className="w-8 h-8 bg-legal-gold rounded flex items-center justify-center text-legal-dark font-bold italic shadow-lg shadow-legal-gold/20">L</div>
            <span className="text-lg font-semibold tracking-tight text-white">LEX<span className="text-legal-gold">AI</span></span>
          </div>
          
          <nav className="space-y-6">
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-legal-muted font-bold mb-3">Case Management</p>
              <button 
                onClick={startNewCase}
                className={`w-full flex items-center gap-3 p-2 rounded-md text-sm transition-colors ${!analysis ? 'bg-slate-800/50 text-legal-gold cursor-default' : 'text-slate-400 hover:bg-slate-800'}`}
              >
                <PlusCircle className="size-4" />
                Active Reasoning
              </button>
              <button 
                onClick={() => setShowHistory(true)}
                className="w-full flex items-center gap-3 p-2 rounded-md text-sm text-slate-400 hover:bg-slate-800 transition-colors"
              >
                <History className="size-4" />
                History
              </button>
              <div className="text-slate-400 p-2 rounded-md text-sm flex items-center gap-3 hover:bg-slate-800 transition-colors cursor-not-allowed opacity-50">
                <Scale className="size-4" />
                Jurisdictions
              </div>
            </div>
          </nav>
        </div>
        
        <div className="mt-auto p-4 border-t border-legal-border">
          <div className="p-3 bg-legal-gold/5 rounded-lg border border-legal-gold/20">
            <p className="text-[10px] text-legal-gold/80 font-bold uppercase mb-1">System Status</p>
            <p className="text-[10px] text-amber-200/60">Reasoning Engine: v2.4.1</p>
            <p className="text-[10px] text-amber-200/60">Database: Global Corpus</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <header className="p-8 pb-4 flex justify-between items-end sticky top-0 bg-legal-dark/80 backdrop-blur-md z-10 shrink-0">
          <div>
            <h1 className="text-2xl font-serif font-bold text-white mb-1">Judicial Simulation Engine</h1>
            <p className="text-sm text-legal-muted italic">Reasoning performed in real-time based on provided facts.</p>
          </div>
          <div className="hidden md:block">
            <span className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-full text-[11px] text-slate-300 font-medium">SESSION ID: {Math.random().toString(36).substring(7).toUpperCase()}</span>
          </div>
          <button 
            className="md:hidden p-2 text-slate-400"
            onClick={() => setShowHistory(true)}
          >
            <History className="size-6" />
          </button>
        </header>

        <div className="flex-1 p-8 pt-4">
          <div className="max-w-6xl mx-auto h-full flex flex-col">
            {/* Input View */}
            {!analysis && (
              <div className="max-w-3xl mx-auto w-full py-12 space-y-10">
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center space-y-4"
                >
                  <h2 className="text-4xl font-serif font-bold text-white leading-tight">Deliberate Facts. <br/><span className="text-legal-gold italic">Determine Justice.</span></h2>
                  <p className="text-slate-400">Describe the legal situation for a structured analytical breakdown.</p>
                </motion.div>

                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {["Landlord security deposit", "Web design contract breach", "Tree damage liability"].map((demo) => (
                      <button
                        key={demo}
                        onClick={() => setInput(demo)}
                        className="px-3 py-1.5 bg-slate-800/30 border border-slate-800 rounded-full text-[11px] font-bold text-slate-500 uppercase tracking-wider hover:border-legal-gold hover:text-legal-gold transition-all"
                      >
                        {demo}
                      </button>
                    ))}
                  </div>

                  <div className="relative group bg-legal-card border border-legal-border rounded-2xl overflow-hidden shadow-2xl focus-within:border-legal-gold/50 transition-colors">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="e.g., A tenant moved out after 2 years. The landlord is refusing to return the $2000 security deposit, claiming unspecified damage to walls..."
                      className="w-full h-64 p-6 text-lg bg-transparent text-slate-200 focus:outline-none resize-none font-serif placeholder:italic placeholder:text-slate-600"
                      disabled={loading}
                    />
                    <div className="px-6 py-3 bg-slate-900/50 border-t border-legal-border flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-slate-500">
                      <span>{input.length} characters</span>
                      {loading && <span className="text-legal-gold animate-pulse flex items-center gap-2"><Loader2 className="size-3 animate-spin"/> Processing...</span>}
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <button
                      onClick={handleAnalyze}
                      disabled={loading || !input.trim()}
                      className="px-10 py-4 bg-amber-600 text-white rounded-lg font-bold text-lg hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-600 transition-all shadow-xl shadow-amber-900/20 active:scale-[0.98]"
                    >
                      {loading ? 'Performing Reasoning...' : 'Analyze Case'}
                    </button>
                  </div>
                  {error && <p className="text-center text-red-500 text-xs font-bold tracking-wide uppercase">{error}</p>}
                </div>
              </div>
            )}

            {/* Analysis Result View */}
            <AnimatePresence>
              {analysis && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-1 bg-legal-card border border-legal-border rounded-xl flex flex-col overflow-hidden shadow-2xl min-h-0"
                >
                  {/* Top Bar of Card */}
                  <div className="bg-slate-800/30 p-4 border-b border-legal-border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
                    <h2 className="text-sm font-semibold tracking-wide text-white uppercase truncate max-w-lg">Case Analysis: {input.slice(0, 60)}{input.length > 60 && '...'}</h2>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          analysis.confidenceLevel === 'High' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]' :
                          analysis.confidenceLevel === 'Medium' ? 'bg-amber-500' : 'bg-red-500'
                        }`}></div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${
                          analysis.confidenceLevel === 'High' ? 'text-green-500' :
                          analysis.confidenceLevel === 'Medium' ? 'text-amber-500' : 'text-red-500'
                        }`}>
                          Confidence: {analysis.confidenceLevel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Structured Content Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-0 flex-1 divide-y md:divide-y-0 md:divide-x divide-legal-border overflow-y-auto">
                    {/* 1. Case Summary */}
                    <div className="judicial-grid-item">
                      <h3 className="judicial-section-label">01. Case Summary</h3>
                      <p className="text-sm leading-relaxed text-slate-400 font-serif italic">"{analysis.caseSummary}"</p>
                    </div>

                    {/* 2. Legal Issues */}
                    <div className="judicial-grid-item">
                      <h3 className="judicial-section-label">02. Legal Issues</h3>
                      <ul className="text-sm space-y-2 text-slate-400">
                        {analysis.legalIssues.map((issue, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="text-legal-gold font-bold">»</span>
                            {issue}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* 3. Applicable Law */}
                    <div className="judicial-grid-item">
                      <h3 className="judicial-section-label">03. Applicable Principles</h3>
                      <div className="text-sm font-mono text-slate-500 space-y-3">
                        {analysis.applicableLaw.map((law, idx) => (
                          <p key={idx} className="text-slate-400 bg-slate-800/20 p-2 rounded border border-slate-800/50">
                            {law}
                          </p>
                        ))}
                      </div>
                    </div>

                    {/* 4. Analysis */}
                    <div className="col-span-1 md:col-span-2 judicial-grid-item bg-legal-darker border-t divide-y divide-legal-border md:border-t-0 p-0">
                      <div className="p-5">
                        <h3 className="judicial-section-label">04. Step-by-Step Analysis</h3>
                        <div className="space-y-6 font-serif text-[15px] leading-relaxed text-slate-300">
                          {analysis.analysis.map((step, idx) => (
                            <div key={idx} className="space-y-1">
                              <span className="text-legal-muted font-sans text-[10px] uppercase font-bold tracking-widest italic block">Step {idx + 1}</span>
                              <p>{step}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 5. Conclusion */}
                    <div className="judicial-grid-item bg-legal-gold/5 border-t md:border-t-0">
                      <h3 className="judicial-section-label">05. Conclusion / Decision</h3>
                      <p className="text-xl font-serif text-white mb-3 leading-snug">{analysis.conclusion}</p>
                      {analysis.suggestedEvidence && analysis.suggestedEvidence.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-legal-gold/20">
                          <p className="text-[10px] uppercase font-bold text-legal-gold/60 mb-2">Required Discovery</p>
                          <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
                            {analysis.suggestedEvidence.slice(0, 3).map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer / Disclaimer */}
                  <div className="p-4 bg-slate-900 border-t border-legal-border flex flex-col md:flex-row items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="size-3.5 text-slate-500" />
                      <span className="text-[10px] text-slate-500 font-medium uppercase tracking-tighter">{analysis.disclaimer}</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => window.print()}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold rounded border border-slate-700 transition-all uppercase"
                      >
                        Export PDF
                      </button>
                      <button 
                        onClick={startNewCase}
                        className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold rounded shadow-lg shadow-amber-900/20 transition-all uppercase"
                      >
                        New Case
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Jurisdictional Bar */}
            <div className="mt-4 flex flex-col md:flex-row items-center justify-between text-[11px] text-slate-600 px-2 uppercase tracking-[0.2em] font-bold gap-2 shrink-0">
              <span>Jurisdiction: Common Law / Global-General</span>
              <span className="hidden md:block opacity-50">||</span>
              <span>LexLens AI Simulation Engine v2.4</span>
            </div>
          </div>
        </div>
      </main>

      {/* History Slide-over (Styled for Elegant Dark) */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-legal-darker z-[110] shadow-2xl p-8 overflow-y-auto border-l border-legal-border"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-serif font-bold text-white uppercase tracking-tight">Case Registry</h3>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-2 hover:bg-slate-800 rounded-full transition-colors"
                >
                  <PlusCircle className="size-6 rotate-45 text-slate-500 hover:text-white transition-colors" />
                </button>
              </div>

              {history.length > 0 ? (
                <div className="space-y-4">
                  <button 
                    onClick={clearHistory}
                    className="flex items-center gap-2 text-[10px] font-bold text-red-400 uppercase tracking-widest hover:text-red-300 mb-4 ml-auto px-4 py-2 border border-red-900/30 rounded-lg hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="size-3" />
                    Purge Records
                  </button>
                  {history.map((record) => (
                    <button
                      key={record.id}
                      onClick={() => loadFromHistory(record)}
                      className="w-full text-left p-5 rounded-xl border border-legal-border bg-slate-900/20 hover:border-legal-gold/40 hover:bg-slate-800/40 transition-all group"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest leading-none">
                          {new Date(record.timestamp).toLocaleDateString()}
                        </span>
                        <div className={`text-[9px] font-bold uppercase tracking-widest border px-1.5 py-0.5 rounded ${
                          record.analysis.confidenceLevel === 'High' ? 'border-emerald-900 text-emerald-500 bg-emerald-500/5' : 'border-amber-900 text-amber-500 bg-amber-500/5'
                        }`}>
                          {record.analysis.confidenceLevel}
                        </div>
                      </div>
                      <p className="font-serif font-bold text-slate-200 line-clamp-1 group-hover:text-legal-gold transition-colors">
                        {record.title}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-1 italic text-right mt-2 opacity-60">
                        {record.analysis.conclusion}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-slate-600 space-y-4">
                  <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center border border-slate-800">
                    <History className="size-8 opacity-20" />
                  </div>
                  <p className="font-bold uppercase text-xs tracking-widest opacity-50">Registry Empty</p>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
