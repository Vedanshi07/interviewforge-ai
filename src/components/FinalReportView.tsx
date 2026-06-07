import { jsPDF } from "jspdf";
import { Award, FileText, CheckCircle2, AlertCircle, BookOpen, Download, HelpCircle, RefreshCcw, Home } from "lucide-react";
import { InterviewSession } from "../types";
import { INTERVIEW_MODES } from "../data/interviewConfig";

interface FinalReportViewProps {
  session: InterviewSession;
  onRestart: () => void;
  onBackToHome: () => void;
}

export default function FinalReportView({ session, onRestart, onBackToHome }: FinalReportViewProps) {
  const feedback = session.overallFeedback;

  if (!feedback) {
    return (
      <div className="saas-card p-10 bg-white border border-slate-200 text-center space-y-4 rounded-lg shadow-sm">
        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
        <h3 className="text-base font-bold text-slate-800">Generating Assessment Matrix...</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed animate-pulse">
          Our AI Feedback compiler is examining your entire conversation log, calculating technical accuracy indexes, and structuring recommended paths. One moment.
        </p>
      </div>
    );
  }

  const getModeLabel = (modeId: string) => {
    return INTERVIEW_MODES.find((m) => m.id === modeId)?.label || modeId;
  };

  const getHiringBadgeStyling = (rec: string) => {
    switch (rec) {
      case "Strong Hire":
        return {
          bg: "bg-green-50 border-green-200 text-green-800",
          text: "Recommended for high-trust engineering positions / Senior contributor.",
          color: "#16a34a"
        };
      case "Hire":
        return {
          bg: "bg-blue-50 border-blue-200 text-blue-800",
          text: "Meets technical and communication requirements for standard placement.",
          color: "#2563eb"
        };
      case "Borderline":
        return {
          bg: "bg-amber-50 border-amber-200 text-amber-800",
          text: "Skills demonstrate high competence, but highlight specific gaps.",
          color: "#d97706"
        };
      case "No Hire":
        return {
          bg: "bg-rose-50 border-rose-200 text-rose-800",
          text: "Core architectural or communication mismatches detected.",
          color: "#e11d48"
        };
      default:
        return {
          bg: "bg-slate-50 border-slate-200 text-slate-800",
          text: "No clear verdict structured",
          color: "#475569"
        };
    }
  };

  const recommendation = getHiringBadgeStyling(feedback.hiringRecommendation);

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      // Clear, professional monochromatic corporate PDF styling
      doc.setFillColor(15, 23, 42); // slate-900 background band
      doc.rect(0, 0, 210, 40, "F");

      doc.setFillColor(37, 99, 235); // blue accent bar
      doc.rect(0, 38, 210, 2, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(20);
      doc.text("INTERVIEW EVALUATION ASSESSMENT", 15, 17);
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(191, 219, 254);
      doc.text("Candidate Performance Rating Matrix & Core Feedback Path Mapping", 15, 24);

      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`Completed: ${new Date(session.date).toLocaleString()} | Session ID Flag: ${session.id}`, 15, 30);

      let y = 52;

      // Profile details in dark grey
      doc.setTextColor(30, 41, 59); // slate-800
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.text("CANDIDATE AND TRACK PROFILE DETAILS", 15, y);
      
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.line(15, y + 2, 195, y + 2);
      y += 8;

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139); // slate-500
      doc.text("Simulated Engineering Track:", 15, y);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(getModeLabel(session.modeId).toUpperCase(), 70, y);
      y += 6;

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Injected Resume Reference:", 15, y);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(session.resumeFileName ? session.resumeFileName : "Standard Baseline State (No CV Linked)", 70, y);
      y += 6;

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text("Primary Verdict Verdict:", 15, y);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text(`${feedback.hiringRecommendation} (${session.overallFeedback?.overallScore}/100)`, 70, y);
      
      y += 12;

      doc.setTextColor(30, 41, 59);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.text("COMPREHENSIVE RATINGS METRIC", 15, y);
      doc.line(15, y + 2, 195, y + 2);
      y += 10;

      const ratings = [
        { name: "Overall Cumulative Rating", value: feedback.overallScore, fill: [30, 41, 59] },
        { name: "Technical Depth Index & Skill Accuracy", value: feedback.technicalScore, fill: [37, 99, 235] },
        { name: "Communication & Delivery STAR Structure", value: feedback.communicationScore, fill: [22, 163, 74] },
        { name: "Confidence Factor & Core Presentation style", value: feedback.confidenceScore, fill: [100, 116, 139] }
      ];

      ratings.forEach((rt) => {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(`${rt.name}:`, 15, y);
        doc.text(`${rt.value} / 100`, 175, y);

        doc.setFillColor(241, 245, 249); // slate-100
        doc.rect(15, y + 2, 175, 2.5, "F");

        doc.setFillColor(rt.fill[0], rt.fill[1], rt.fill[2]);
        doc.rect(15, y + 2, Math.round(1.75 * rt.value), 2.5, "F");
        y += 11;
      });

      y += 4;

      doc.setTextColor(30, 41, 59);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.text("OBSERVED STRENGTHS & TARGET PATHS", 15, y);
      doc.line(15, y + 2, 195, y + 2);
      y += 8;

      doc.setFontSize(9.5);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(22, 163, 74); // green
      doc.text("Identified Strengths:", 15, y);

      doc.setTextColor(225, 29, 72); // rose red
      doc.text("Gap Analysis & Focus Areas:", 110, y);
      y += 6;

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      
      const maxLen = Math.max(feedback.strengths.length, feedback.weaknesses.length);
      for (let i = 0; i < maxLen; i++) {
        const textS = feedback.strengths[i] ? `• ${feedback.strengths[i]}` : "";
        const textW = feedback.weaknesses[i] ? `• ${feedback.weaknesses[i]}` : "";

        const sLines = doc.splitTextToSize(textS, 85);
        const wLines = doc.splitTextToSize(textW, 85);
        
        const linesHeightCount = Math.max(sLines.length, wLines.length);
        for (let j = 0; j < linesHeightCount; j++) {
          if (sLines[j]) doc.text(sLines[j], 15, y);
          if (wLines[j]) doc.text(wLines[j], 110, y);
          y += 4.5;
        }
        y += 1.5;
      }

      if (y > 220) {
        doc.addPage();
        y = 25;
      }

      y += 5;

      doc.setTextColor(30, 41, 59);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.text("COMPREHENSIVE LEARNING DEVELOPMENT SYLLABUS", 15, y);
      doc.line(15, y + 2, 195, y + 2);
      y += 8;

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      
      feedback.learningPath.forEach((topic) => {
        const lines = doc.splitTextToSize(`- ${topic}`, 175);
        lines.forEach((line: string) => {
          doc.text(line, 15, y);
          y += 4.5;
        });
        y += 1;
      });

      doc.save(`Assessment_Metric_${session.modeId}_${Date.now()}.pdf`);
    } catch (err) {
      console.error("PDF generator failed:", err);
    }
  };

  return (
    <div className="space-y-6" id="final-assessment-report-dashboard">
      {/* Overview Card */}
      <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-800 font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded">
                Simulation Finished
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Track ID: {session.id.substring(0, 8)}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 tracking-tight">
              <Award className="w-5 h-5 text-slate-800" />
              General Simulation Evaluation Record
            </h2>
            <p className="text-xs text-slate-500 font-sans">
              Analyzed for: <strong className="text-slate-800">{getModeLabel(session.modeId)}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportPDF}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2 px-3.5 rounded border border-slate-800 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              type="button"
            >
              <Download className="w-3.5 h-3.5" />
              Export Evaluation PDF
            </button>
            <button
              onClick={onRestart}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 px-3.5 rounded border border-blue-600 transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              type="button"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              Reset Simulator
            </button>
            <button
              onClick={onBackToHome}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold py-2 px-3.5 rounded transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
              type="button"
            >
              <Home className="w-3.5 h-3.5 text-slate-400" />
              To Control Center
            </button>
          </div>
        </div>

        {/* Big Hiring Recommendation Visual Indicator Banner */}
        <div className={`p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${recommendation.bg}`}>
          <div className="space-y-1">
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase opacity-75">Hiring Verdict Status</span>
            <h3 className="text-base font-extrabold tracking-tight">{feedback.hiringRecommendation}</h3>
            <p className="text-xs opacity-90">{recommendation.text}</p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] uppercase font-mono block opacity-70">Composite Score</span>
            <span className="text-3xl font-black font-mono tracking-tight text-slate-900">{feedback.overallScore}</span>
            <span className="text-xs text-slate-500 font-mono font-bold"> / 100</span>
          </div>
        </div>

        {/* 3 Core Rating Tracks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans">
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-600">Technical competency</span>
              <span className="text-slate-900 font-bold font-mono">{feedback.technicalScore}%</span>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1.5">
              <div className="h-full bg-slate-800 rounded-full" style={{ width: `${feedback.technicalScore}%` }} />
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">Measures theoretical deepness, code structure alignment, and specification familiarity.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-600">Communication STAR Structure</span>
              <span className="text-slate-900 font-bold font-mono">{feedback.communicationScore}%</span>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1.5">
              <div className="h-full bg-slate-800 rounded-full" style={{ width: `${feedback.communicationScore}%` }} />
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">Measures structure correctness, delivery confidence, situation outlines, and resolution details.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-600">Confidence Factor & Pace</span>
              <span className="text-slate-900 font-bold font-mono">{feedback.confidenceScore}%</span>
            </div>
            <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1.5">
              <div className="h-full bg-slate-800 rounded-full" style={{ width: `${feedback.confidenceScore}%` }} />
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">Measures verbal conviction, response pacing, lack of word fillers, and leadership alignment values.</p>
          </div>
        </div>
      </div>

      {/* Strengths and Weaknesses Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Core Strengths Logged
          </h3>
          <ul className="space-y-2.5">
            {feedback.strengths.map((str, idx) => (
              <li key={idx} className="bg-emerald-50/40 border border-emerald-100 p-3 rounded-lg flex items-start gap-2.5">
                <span className="text-[9px] bg-emerald-500/10 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-bold mt-0.5">+{idx + 1}</span>
                <span className="text-xs text-slate-700 leading-relaxed font-semibold">{str}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            Growth Opportunities Matrix
          </h3>
          <ul className="space-y-2.5">
            {feedback.weaknesses.map((weak, idx) => (
              <li key={idx} className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-start gap-2.5">
                <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold mt-0.5">{idx + 1}</span>
                <span className="text-xs text-slate-700 leading-relaxed font-semibold">{weak}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Suggested Better Answers Layout section */}
      <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-slate-550" />
          STAR Practice Model Answers
        </h3>
        <p className="text-xs text-slate-500 leading-none">
          Compare your answers against structural benchmarks suggested by target assessment parameters:
        </p>
        <div className="space-y-3.5 pt-1">
          {feedback.betterAnswers.map((item, idx) => (
            <div key={idx} className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-2.5">
              <div className="flex gap-2 items-start">
                <span className="text-[9px] bg-sky-50 text-sky-700 font-mono font-bold px-2 py-0.5 rounded border border-sky-100 uppercase h-fit">Interviewer Question</span>
                <p className="text-xs font-bold text-slate-800 leading-relaxed pt-0.5">{item.question}</p>
              </div>
              <div className="border-t border-slate-200 pt-2.5 flex flex-col gap-1 text-xs">
                <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider pb-1">Recommended Response Framing pattern</span>
                <p className="text-xs text-slate-600 leading-relaxed italic bg-white p-3 rounded-md border border-slate-200 shadow-xs">
                  "{item.suggestedAnswer}"
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Learning Path */}
      <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-blue-600" />
          Targeted Growth Curricular Syllabus
        </h3>
        <p className="text-xs text-slate-500 leading-none">Standard modules and code concepts suggested to practice based on analysis indicators:</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {feedback.learningPath.map((item, idx) => (
            <div key={idx} className="bg-slate-50 p-3.5 rounded-lg border border-slate-250 flex items-center gap-3">
              <div className="bg-slate-200 text-slate-700 p-2.5 rounded font-mono font-bold text-[11px] leading-none">
                {(idx + 1).toString().padStart(2, "0")}
              </div>
              <span className="text-xs text-slate-800 font-semibold leading-normal">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
