import { useState } from "react";
import { Award, Calendar, FileText, BarChart3, Trash2, ArrowRight, ChevronRight, ChevronDown } from "lucide-react";
import { InterviewSession } from "../types";
import { INTERVIEW_MODES } from "../data/interviewConfig";

interface HistoryListProps {
  onLoadSession: (session: InterviewSession) => void;
  onNewInterview: () => void;
  sessions: InterviewSession[];
  onDeleteSession: (id: string) => void;
}

export default function HistoryList({ onLoadSession, onNewInterview, sessions, onDeleteSession }: HistoryListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getModeLabel = (modeId: string) => {
    return INTERVIEW_MODES.find(m => m.id === modeId)?.label || modeId;
  };

  const getHiringBadgeStyle = (rec?: string) => {
    switch (rec) {
      case "Strong Hire":
        return "status-badge-green font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase";
      case "Hire":
        return "status-badge-blue font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase";
      case "Borderline":
        return "status-badge-amber font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase";
      case "No Hire":
        return "status-badge-rose font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase";
      default:
        return "status-badge-gray font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase";
    }
  };

  // Stats derivation
  const completedSessions = sessions.filter(s => s.status === "completed" && s.overallFeedback);
  const totalCompleted = completedSessions.length;

  const averageOverallScore = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + (s.overallFeedback?.overallScore || 0), 0) / totalCompleted)
    : 0;

  const averageTechScore = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + (s.overallFeedback?.technicalScore || 0), 0) / totalCompleted)
    : 0;

  const averageCommScore = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + (s.overallFeedback?.communicationScore || 0), 0) / totalCompleted)
    : 0;

  const averageConfScore = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + (s.overallFeedback?.confidenceScore || 0), 0) / totalCompleted)
    : 0;

  return (
    <div className="space-y-6" id="interview-history-view-panel">
      {/* SaaS Dashboard Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="saas-card p-5 bg-white border border-slate-200 text-left shadow-xs">
          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold leading-none">Simulations Initiated</p>
          <div className="flex items-baseline gap-1 mt-2.5">
            <p className="text-3xl font-extrabold text-slate-950 font-sans tracking-tight">{sessions.length}</p>
            <p className="text-xs text-slate-500">total</p>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">{totalCompleted} complete metrics logged</p>
        </div>

        <div className="saas-card p-5 bg-white border border-slate-200 text-left shadow-xs">
          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold leading-none">Avg Aggregate Score</p>
          <div className="flex items-baseline gap-1 mt-2.5">
            <p className="text-3xl font-extrabold text-blue-600 font-sans tracking-tight">{averageOverallScore}</p>
            <p className="text-xs text-slate-400 font-mono">/100</p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-blue-600 h-full transition-all duration-500" style={{ width: `${averageOverallScore}%` }} />
          </div>
        </div>

        <div className="saas-card p-5 bg-white border border-slate-200 text-left shadow-xs">
          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold leading-none">Avg Technical Competency</p>
          <div className="flex items-baseline gap-1 mt-2.5">
            <p className="text-3xl font-extrabold text-slate-800 font-sans tracking-tight">{averageTechScore}</p>
            <p className="text-xs text-slate-400 font-mono">/100</p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-slate-800 h-full transition-all duration-500" style={{ width: `${averageTechScore}%` }} />
          </div>
        </div>

        <div className="saas-card p-5 bg-white border border-slate-200 text-left shadow-xs">
          <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold leading-none">Avg Communication & STAR</p>
          <div className="flex items-baseline gap-1 mt-2.5">
            <p className="text-3xl font-extrabold text-emerald-600 font-sans tracking-tight">{averageCommScore}</p>
            <p className="text-xs text-slate-400 font-mono">/100</p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden">
            <div className="bg-emerald-600 h-full transition-all duration-500" style={{ width: `${averageCommScore}%` }} />
          </div>
        </div>
      </div>

      {/* Progress Chart Dashboard & Skill Upgrades */}
      {totalCompleted > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="saas-card p-5 bg-white border border-slate-200 space-y-4 shadow-xs">
            <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-slate-400" /> Historical Performance Trends
            </h3>
            <div className="h-32 flex items-end justify-between pt-4 font-mono">
              {completedSessions.map((session, idx) => {
                const heightPercentage = Math.max(15, session.overallFeedback?.overallScore || 0);
                return (
                  <div key={session.id} className="flex-1 flex flex-col items-center group relative px-1 h-full">
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-1.5 bg-slate-900 text-white text-[9px] py-1 px-2 rounded border border-slate-850 opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap z-10 pointer-events-none shadow-md">
                      Score: {session.overallFeedback?.overallScore}
                      <br />
                      Track: {getModeLabel(session.modeId)}
                    </div>
                    {/* Bar */}
                    <div className="w-full bg-slate-100 rounded-t-sm h-full flex items-end">
                      <div
                        className="w-full bg-slate-800 group-hover:bg-blue-600 rounded-t-sm transition-all duration-150 cursor-pointer"
                        style={{ height: `${heightPercentage}%` }}
                      />
                    </div>
                    {/* Label */}
                    <span className="text-[9px] text-slate-400 mt-1.5">
                      #{idx + 1}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400 text-center italic font-sans leading-none pt-1">
              Hover bars to inspect compound evaluation scores.
            </p>
          </div>

          <div className="saas-card p-5 bg-white border border-slate-200 space-y-4 shadow-xs">
            <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Award className="w-4 h-4 text-slate-400" /> Cumulative Skills Breakdown
            </h3>
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium font-sans">Technical Depth & Concepts</span>
                  <span className="font-mono text-slate-800 font-bold">{averageTechScore}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-700" style={{ width: `${averageTechScore}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium font-sans">Behavioral & Structure (STAR)</span>
                  <span className="font-mono text-blue-600 font-bold">{averageCommScore}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600" style={{ width: `${averageCommScore}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium font-sans">Stance, Pacing & Presentation</span>
                  <span className="font-mono text-emerald-600 font-bold">{averageConfScore}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${averageConfScore}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session Item List */}
      <div className="saas-card bg-white border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
        <div className="p-4 flex items-center justify-between bg-slate-50/50">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">Simulated Sessions Repository</h2>
          {sessions.length === 0 && (
            <button
              onClick={onNewInterview}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-1 px-3 rounded border border-slate-800 transition-colors cursor-pointer"
            >
              Start Session
            </button>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="p-10 text-center text-slate-400 space-y-2">
            <Calendar className="w-7 h-7 text-slate-350 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No cached simulation history detected</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Initiate your first live interviewer evaluation panel. All progress charts and generated PDF summaries are securely stored offline.
            </p>
          </div>
        ) : (
          sessions.map((session, idx) => {
            const isExpanded = expandedId === session.id;
            const feedback = session.overallFeedback;
            return (
              <div key={session.id} className="p-4 space-y-3 transition-colors duration-150 hover:bg-slate-50/20">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 min-w-0" onClick={() => setExpandedId(isExpanded ? null : session.id)}>
                    <div className="flex items-center gap-2 cursor-pointer group">
                      <span className="font-mono text-slate-400 text-xs">#{sessions.length - idx}</span>
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors truncate uppercase tracking-tight">
                        {getModeLabel(session.modeId)}
                      </h4>
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500 font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> {new Date(session.date).toLocaleDateString()}
                      </span>
                      {session.resumeFileName && (
                        <span className="flex items-center gap-1 text-slate-600 font-medium">
                          <FileText className="w-3 h-3" /> CV Context Linked
                        </span>
                      )}
                      <span>
                        Conversations: <strong className="text-slate-800">{session.messages.length} lines</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    {feedback ? (
                      <div className="text-left sm:text-right">
                        <span className={getHiringBadgeStyle(feedback.hiringRecommendation)}>
                          {feedback.hiringRecommendation}
                        </span>
                        <div className="text-[11px] font-mono text-slate-500 font-medium mt-1">
                          Score Rating: <span className="text-slate-900 font-bold">{feedback.overallScore}/100</span>
                        </div>
                      </div>
                    ) : (
                      <span className="status-badge-amber text-[9px] font-mono font-bold py-0.5 px-2.5 rounded-full uppercase">
                        In Progress
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onLoadSession(session)}
                        className="bg-slate-900 hover:bg-slate-800 text-white rounded-md p-1.5. text-xs transition-colors cursor-pointer w-7 h-7 flex items-center justify-center border border-slate-800"
                        title="Resume / Inspect Feedback"
                        type="button"
                      >
                        <ArrowRight className="w-3.5 h-3.5 text-white" />
                      </button>
                      <button
                        onClick={() => onDeleteSession(session.id)}
                        className="bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-300 p-1.5 rounded-md text-slate-400 hover:text-rose-600 transition-colors cursor-pointer w-7 h-7 flex items-center justify-center shadow-xs"
                        title="Delete Session"
                        type="button"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && feedback && (
                  <div className="bg-slate-50 border border-slate-150 rounded-lg p-4 space-y-4 text-xs animate-fade-in mt-1 mb-1">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-white p-2.5 rounded-md text-center border border-slate-200 shadow-xs">
                        <span className="text-slate-500 block text-[9px] uppercase font-mono mb-0.5">Technical Rating</span>
                        <span className="font-mono font-bold text-xs text-slate-850">{feedback.technicalScore}%</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-md text-center border border-slate-200 shadow-xs">
                        <span className="text-slate-500 block text-[9px] uppercase font-mono mb-0.5">Communication</span>
                        <span className="font-mono font-bold text-xs text-blue-600">{feedback.communicationScore}%</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-md text-center border border-slate-200 shadow-xs">
                        <span className="text-slate-500 block text-[9px] uppercase font-mono mb-0.5">Stance</span>
                        <span className="font-mono font-bold text-xs text-emerald-600">{feedback.confidenceScore}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold block mb-1.5">Top Identified Strengths</span>
                        <ul className="space-y-1">
                          {feedback.strengths.slice(0, 3).map((strength, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-1.5 text-slate-700 leading-tight">
                              <span className="text-emerald-600 font-bold">✓</span> {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold block mb-1.5">Target Growth Areas</span>
                        <ul className="space-y-1">
                          {feedback.weaknesses.slice(0, 3).map((weakness, wIdx) => (
                            <li key={wIdx} className="flex items-start gap-1.5 text-slate-700 leading-tight">
                              <span className="text-neutral-500 font-bold">•</span> {weakness}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 font-mono">
                        Stored securely in your local storage
                      </span>
                      <button
                        onClick={() => onLoadSession(session)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-colors"
                        type="button"
                      >
                        Display Extended Feedback & Syllabus <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
