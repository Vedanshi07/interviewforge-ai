import { Activity, Gauge, AlignLeft } from "lucide-react";
import { AgentID, AnswerScore } from "../types";

interface DifficultyDashboardProps {
  currentAgentId: AgentID;
  difficulty: 'easy' | 'medium' | 'hard';
  latestScore?: AnswerScore;
  averageScores: {
    technical: number;
    communication: number;
    confidence: number;
  };
}

export default function DifficultyDashboard({
  currentAgentId,
  difficulty,
  latestScore,
  averageScores
}: DifficultyDashboardProps) {

  const getDifficultyBadge = (lvl: string) => {
    switch (lvl) {
      case "easy":
        return "status-badge-green text-[10px] font-semibold px-2 py-0.5 rounded uppercase font-mono";
      case "medium":
        return "status-badge-blue text-[10px] font-semibold px-2 py-0.5 rounded uppercase font-mono";
      case "hard":
        return "status-badge-rose text-[10px] font-semibold px-2 py-0.5 rounded uppercase font-mono";
      default:
        return "status-badge-gray text-[10px] font-semibold px-2 py-0.5 rounded uppercase font-mono";
    }
  };

  return (
    <div className="saas-card bg-white border border-slate-200 rounded-lg p-5 space-y-5" id="interactive-dashboard-hud">
      {/* HUD Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">Telemetry Insights</span>
        <span className="text-[10px] font-mono uppercase bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-bold">
          Step Panel: <span className="text-slate-900 font-extrabold">{currentAgentId.toUpperCase()}</span>
        </span>
      </div>

      {/* Difficulty Tracker Section */}
      <div className="bg-slate-50 rounded-lg p-4 border border-slate-150">
        <div className="flex justify-between items-center mb-2.5">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 font-sans">
            <Gauge className="w-4 h-4 text-slate-500" />
            Adaptive Difficulty
          </span>
          <span className={getDifficultyBadge(difficulty)}>
            {difficulty}
          </span>
        </div>

        {/* Horizontal steps showing difficulty trajectory */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {["easy", "medium", "hard"].map((level) => {
            const isActive = difficulty === level;
            return (
              <div
                key={level}
                className={`h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                  isActive
                    ? level === "easy"
                      ? "bg-green-500"
                      : level === "medium"
                      ? "bg-blue-500"
                      : "bg-rose-500"
                    : "bg-slate-200"
                }`}
              />
            );
          })}
        </div>
        <p className="text-[10px] text-slate-500 mt-2 font-sans italic leading-tight">
          System automatically scales question deepness based on evaluation scores.
        </p>
      </div>

      {/* Score Grid Real-Time Evaluator */}
      <div className="space-y-3">
        <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          Average Ratings Tracking
        </h4>

        <div className="grid grid-cols-3 gap-2">
          {/* Tech Score Gauge */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-center flex flex-col justify-between shadow-xs">
            <span className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block mb-1">Tech</span>
            <div className="inline-flex items-baseline justify-center gap-0.5 my-1">
              <span className="text-base font-extrabold text-slate-800 font-mono">
                {Math.round(averageScores.technical)}
              </span>
              <span className="text-[9px] text-slate-500 font-mono">%</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
              <div
                className="bg-blue-600 h-full transition-all duration-500"
                style={{ width: `${averageScores.technical}%` }}
              />
            </div>
          </div>

          {/* Comm Score Gauge */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-center flex flex-col justify-between shadow-xs">
            <span className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block mb-1">Comm</span>
            <div className="inline-flex items-baseline justify-center gap-0.5 my-1">
              <span className="text-base font-extrabold text-slate-800 font-mono">
                {Math.round(averageScores.communication)}
              </span>
              <span className="text-[9px] text-slate-500 font-mono">%</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
              <div
                className="bg-emerald-600 h-full transition-all duration-500"
                style={{ width: `${averageScores.communication}%` }}
              />
            </div>
          </div>

          {/* Confidence Score Gauge */}
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-center flex flex-col justify-between shadow-xs">
            <span className="text-[9px] uppercase font-mono tracking-wider text-slate-500 block mb-1">Stance</span>
            <div className="inline-flex items-baseline justify-center gap-0.5 my-1">
              <span className="text-base font-extrabold text-slate-800 font-mono">
                {Math.round(averageScores.confidence)}
              </span>
              <span className="text-[9px] text-slate-500 font-mono">%</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
              <div
                className="bg-slate-700 h-full transition-all duration-500"
                style={{ width: `${averageScores.confidence}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Latest Evaluation Message Feedback bubble */}
      {latestScore && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between text-[9px] font-mono">
            <span className="text-slate-600 flex items-center gap-1 uppercase font-bold">
              <AlignLeft className="w-3.5 h-3.5 text-slate-400" />
              Latest Signal Feed
            </span>
            <span className="text-slate-400">Live Feedback</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed font-sans italic pr-2">
            "{latestScore.feedback}"
          </p>
          <div className="flex gap-4 pt-1.5 items-center border-t border-slate-150">
            <span className="text-[10px] text-slate-500 font-mono">
              Tech: <strong className="text-blue-600">{latestScore.technical}%</strong>
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Comm: <strong className="text-emerald-600">{latestScore.communication}%</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
