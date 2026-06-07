import React, { useState, useEffect, useRef } from "react";
import {
  Briefcase,
  Play,
  History,
  FileText,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Send,
  Loader2,
  Sparkles,
  ArrowRight,
  User,
  Coffee,
  Database,
  Binary,
  GitBranch,
  Users,
  Layout,
  RefreshCcw,
  X,
  PlusCircle,
  HelpCircle,
  TrendingUp,
  Brain,
  Award,
  Settings as SettingsIcon,
  ChevronsRight,
  ShieldCheck,
  CheckCircle,
  Compass
} from "lucide-react";
import { ChatMessage, InterviewSession, InterviewModeID, AgentID, AnswerScore } from "./types";
import { INTERVIEW_MODES, AGENTS } from "./data/interviewConfig";
import ResumeUpload from "./components/ResumeUpload";
import DifficultyDashboard from "./components/DifficultyDashboard";
import HistoryList from "./components/HistoryList";
import FinalReportView from "./components/FinalReportView";
import { useSpeech } from "./hooks/useSpeech";
import CustomDialog from "./components/CustomDialog";

const STORAGE_KEY = "multi_agent_interview_sessions";

export default function App() {
  const [activeTab, setActiveTab] = useState<"landing" | "workspace" | "history" | "report" | "settings">("landing");
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  
  // Custom resume context
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [candidateName, setCandidateName] = useState("");

  // Live session states
  const [selectedModeId, setSelectedModeId] = useState<InterviewModeID>("frontend");
  const [currentSession, setCurrentSession] = useState<InterviewSession | null>(null);
  const [userAnswerInput, setUserAnswerInput] = useState("");
  const [isLoadingNext, setIsLoadingNext] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isVoiceOutputActive, setIsVoiceOutputActive] = useState(true);

  // Hook for voice and synthetic feedback
  const {
    isListening,
    transcript,
    speechSupported,
    synthesisSupported,
    startListening,
    stopListening,
    speakText,
    cancelSpeak,
    isSpeaking
  } = useSpeech();

  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load index from local storage on mount
  useEffect(() => {
    const listJson = localStorage.getItem(STORAGE_KEY);
    if (listJson) {
      try {
        setSessions(JSON.parse(listJson));
      } catch (e) {
        console.error("Local storage error:", e);
      }
    }
  }, []);

  // Update local storage when sessions update
  const saveSessions = (updatedList: InterviewSession[]) => {
    setSessions(updatedList);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  };

  // Custom dialog states (replaces iframe-blocked window.confirm and window.alert)
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    type: "alert" | "confirm";
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    type: "confirm",
    title: "",
    message: "",
    onConfirm: () => {},
  });

  const showCustomConfirm = (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
    setDialogState({
      isOpen: true,
      type: "confirm",
      title,
      message,
      confirmText: "Yes, Delete",
      cancelText: "Cancel",
      onConfirm: () => {
        onConfirm();
        setDialogState(prev => ({ ...prev, isOpen: false }));
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setDialogState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const showCustomAlert = (title: string, message: string) => {
    setDialogState({
      isOpen: true,
      type: "alert",
      title,
      message,
      confirmText: "Acknowledge",
      onConfirm: () => {
        setDialogState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [currentSession?.messages, isLoadingNext, isEvaluating]);

  // Synchronize speech translation API
  useEffect(() => {
    if (isListening && transcript) {
      setUserAnswerInput(transcript);
    }
  }, [isListening, transcript]);

  // Icon mapper
  const renderModeIcon = (id: string, className = "w-4 h-4") => {
    switch (id) {
      case "frontend":
        return <Layout className={className} />;
      case "java":
        return <Coffee className={className} />;
      case "fullstack":
        return <Database className={className} />;
      case "dsa":
        return <Binary className={className} />;
      case "system-design":
        return <GitBranch className={className} />;
      case "pm":
        return <Briefcase className={className} />;
      case "hr":
        return <Users className={className} />;
      default:
        return <Briefcase className={className} />;
    }
  };

  const getActiveAgent = (step: number): AgentID => {
    if (step < 2) return "technical";
    if (step < 4) return "hr";
    return "behavioral";
  };

  const handleStartInterview = async () => {
    setIsLoadingNext(true);
    cancelSpeak();

    const newSessionId = `session_${Date.now()}`;
    const initialAgentId = getActiveAgent(0);
    const modeMeta = INTERVIEW_MODES.find(m => m.id === selectedModeId);

    const initialSession: InterviewSession = {
      id: newSessionId,
      modeId: selectedModeId,
      date: new Date().toISOString(),
      currentAgentId: initialAgentId,
      status: "ongoing",
      difficulty: "easy",
      messages: [],
      resumeFileName: resumeFileName || undefined,
      resumeText: resumeText || undefined,
      scores: {
        technical: [],
        communication: [],
        confidence: []
      }
    };

    try {
      const response = await fetch("/api/gemini/next-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: initialAgentId,
          modeId: selectedModeId,
          difficulty: "easy",
          resumeText: resumeText,
          history: []
        })
      });

      if (!response.ok) {
        throw new Error("Proxy error compiling question");
      }

      const data = await response.json();
      const questionText = data.question;

      const welcomeMessage: ChatMessage = {
        id: `msg_welcome_${Date.now()}`,
        sender: initialAgentId,
        senderName: AGENTS[initialAgentId].name,
        text: `Hello ${candidateName || "Candidate"}! Welcome to your digital multi-agent interview simulation. I am ${AGENTS[initialAgentId].name}, your active interviewer for the ${modeMeta?.label} track. Let me kick off this phase with my first question:\n\n${questionText}`,
        timestamp: new Date().toISOString()
      };

      initialSession.messages.push(welcomeMessage);
      setCurrentSession(initialSession);
      setActiveTab("workspace");

      const updatedList = [initialSession, ...sessions];
      saveSessions(updatedList);

      if (isVoiceOutputActive) {
        speakText(welcomeMessage.text);
      }
    } catch (err) {
      console.error(err);
      showCustomAlert("Connection Failure", "Failed to connect with your server sandbox. Checking process environments.");
    } finally {
      setIsLoadingNext(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!currentSession || !userAnswerInput.trim() || isEvaluating || isLoadingNext) return;

    stopListening();
    cancelSpeak();

    const currentStepIndex = currentSession.scores.technical.length; 
    const activeAgentId = getActiveAgent(currentStepIndex);

    const candidateMessageText = userAnswerInput.trim();
    setUserAnswerInput("");

    const candidateMsg: ChatMessage = {
      id: `msg_candidate_${Date.now()}`,
      sender: "candidate",
      senderName: candidateName || "Candidate",
      text: candidateMessageText,
      timestamp: new Date().toISOString(),
      difficulty: currentSession.difficulty
    };

    const updatedMessages = [...currentSession.messages, candidateMsg];
    let updatedSession = { ...currentSession, messages: updatedMessages };
    setCurrentSession(updatedSession);

    setIsEvaluating(true);

    try {
      const response = await fetch("/api/gemini/evaluate-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: activeAgentId,
          question: currentSession.messages[currentSession.messages.length - 1].text,
          answer: candidateMessageText,
          difficulty: currentSession.difficulty
        })
      });

      if (!response.ok) {
        throw new Error("Evaluation endpoint offline");
      }

      const scorePayload: AnswerScore = await response.json();

      candidateMsg.score = scorePayload;

      const newScores = {
        technical: [...currentSession.scores.technical, scorePayload.technical],
        communication: [...currentSession.scores.communication, scorePayload.communication],
        confidence: [...currentSession.scores.confidence, scorePayload.confidence]
      };

      const averageSoFar = (newScores.technical.reduce((a, b) => a + b, 0) / newScores.technical.length) || 75;

      let nextDifficulty: 'easy' | 'medium' | 'hard' = "easy";
      if (averageSoFar > 85) nextDifficulty = "hard";
      else if (averageSoFar > 65) nextDifficulty = "medium";

      const nextStepIndex = currentStepIndex + 1;

      updatedSession = {
        ...updatedSession,
        scores: newScores,
        difficulty: nextDifficulty,
        currentAgentId: getActiveAgent(nextStepIndex)
      };

      setCurrentSession(updatedSession);
      setIsEvaluating(false);

      if (nextStepIndex >= 6) {
        setIsLoadingNext(true);

        const reportRes = await fetch("/api/gemini/final-report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            modeId: currentSession.modeId,
            resumeText: currentSession.resumeText,
            history: updatedSession.messages.map(m => ({
              senderName: m.senderName,
              text: m.text,
              score: m.score
            }))
          })
        });

        if (!reportRes.ok) {
          throw new Error("Feedback compiler proxy failed");
        }

        const reportData = await reportRes.json();

        const completedSession: InterviewSession = {
          ...updatedSession,
          status: "completed",
          currentAgentId: "feedback",
          overallFeedback: reportData
        };

        setCurrentSession(completedSession);
        
        const refreshedList = sessions.map(s => s.id === currentSession.id ? completedSession : s);
        saveSessions(refreshedList);
        
        setActiveTab("report");
        setIsLoadingNext(false);
        return;
      }

      setIsLoadingNext(true);
      const nextAgentId = getActiveAgent(nextStepIndex);

      const transcriptSegment = updatedSession.messages.slice(-4).map(m => ({
        senderName: m.senderName,
        text: m.text
      }));

      const questionResponse = await fetch("/api/gemini/next-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: nextAgentId,
          modeId: currentSession.modeId,
          difficulty: nextDifficulty,
          resumeText: currentSession.resumeText,
          history: transcriptSegment
        })
      });

      if (!questionResponse.ok) {
        throw new Error("Unable to fetch upcoming question content");
      }

      const qData = await questionResponse.json();
      const nextQuestionText = qData.question;

      let transitionHeader = "";
      if (nextAgentId !== activeAgentId) {
        transitionHeader = `Thank you. I will now hand you over to my specialist colleague, ${AGENTS[nextAgentId].name} (${AGENTS[nextAgentId].role}), for the next segment of your assessment.\n\n`;
      }

      const agentMessage: ChatMessage = {
        id: `msg_question_${Date.now()}`,
        sender: nextAgentId,
        senderName: AGENTS[nextAgentId].name,
        text: `${transitionHeader}${nextQuestionText}`,
        timestamp: new Date().toISOString()
      };

      const finalMessagesList = [...updatedSession.messages, agentMessage];
      const finalSessionState = {
        ...updatedSession,
        messages: finalMessagesList
      };

      setCurrentSession(finalSessionState);

      const refreshedList = sessions.map(s => s.id === currentSession.id ? finalSessionState : s);
      saveSessions(refreshedList);

      if (isVoiceOutputActive) {
        speakText(agentMessage.text);
      }
    } catch (err: any) {
      console.error(err);
      showCustomAlert("API Error", "Encountered API limits or connectivity errors. Recovering state.");
    } finally {
      setIsEvaluating(false);
      setIsLoadingNext(false);
    }
  };

  const handleSkipQuestion = async () => {
    setUserAnswerInput("Skip Question. Proceed to the next parameter.");
    setTimeout(() => {
      handleSubmitAnswer();
    }, 150);
  };

  const calculateSessionAverages = (scores: { technical: number[]; communication: number[]; confidence: number[] }) => {
    const avg = (arr: number[]) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
    return {
      technical: avg(scores.technical) || 72,
      communication: avg(scores.communication) || 72,
      confidence: avg(scores.confidence) || 72
    };
  };

  const handleDeleteSession = (id: string) => {
    showCustomConfirm(
      "Confirm Deletion",
      "Are you sure you want to delete this session permanently?",
      () => {
        const filtered = sessions.filter(s => s.id !== id);
        saveSessions(filtered);
        if (currentSession?.id === id) {
          setCurrentSession(null);
          setActiveTab("landing");
        }
      }
    );
  };

  const handleSelectLoadedSession = (session: InterviewSession) => {
    setCurrentSession(session);
    if (session.status === "completed") {
      setActiveTab("report");
    } else {
      setActiveTab("workspace");
    }
  };

  const handleMuteToggle = () => {
    setIsVoiceOutputActive(!isVoiceOutputActive);
    if (isVoiceOutputActive) {
      cancelSpeak();
    }
  };

  const handleMicrophoneListen = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(() => {});
    }
  };

  const handleBackToEntrance = () => {
    cancelSpeak();
    setActiveTab("landing");
  };

  const handleClearSessionsCache = () => {
    showCustomConfirm(
      "Purge Saved Sessions",
      "Do you want to wipe all session history stored on this client? This process cannot be undone.",
      () => {
        localStorage.removeItem(STORAGE_KEY);
        setSessions([]);
        setCurrentSession(null);
        showCustomAlert("Core Cache Cleared", "Local session catalog cleared permanently.");
      }
    );
  };

  // Setup sample history calculations for landing HUD
  const completedSessions = sessions.filter(s => s.status === "completed" && s.overallFeedback);
  const totalCompleted = completedSessions.length;
  const currentAvgScore = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + (s.overallFeedback?.overallScore || 0), 0) / totalCompleted)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-slate-800 font-sans selection:bg-blue-100" id="simulator-universal-frame">
      
      {/* Top Professional Navigation Bar */}
      <header className="h-14 border-b border-slate-200 bg-white sticky top-0 z-50 px-6 md:px-8 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleBackToEntrance}>
            <div className="w-7 h-7 bg-slate-900 rounded flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-sm font-bold uppercase tracking-wider text-slate-900 font-sans">
              Agentic<span className="text-blue-600">Sim</span>
            </h1>
          </div>

          {/* Top Tabs */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-medium">
            <button
              onClick={() => setActiveTab("landing")}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                activeTab === "landing"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                activeTab === "history"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Interview History
            </button>
            <button
              onClick={() => {
                if (currentSession && currentSession.status === "completed") {
                  setActiveTab("report");
                } else if (completedSessions.length > 0) {
                  setCurrentSession(completedSessions[0]);
                  setActiveTab("report");
                } else {
                  showCustomAlert("Metrics Unavailable", "No completed assessment matrix available to display. Finish a simulation first.");
                }
              }}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                activeTab === "report"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Reports
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                activeTab === "settings"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              Settings
            </button>
          </nav>
        </div>

        {/* Global Action Tools */}
        <div className="flex items-center gap-3">
          {/* Active Status Mode Box */}
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 border border-slate-200 bg-slate-50 text-[10px] font-mono font-bold text-slate-600 rounded">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            OFFLINE PERSISTENCE
          </div>

          {/* Voice Speech Indicator Toggle */}
          <button
            onClick={handleMuteToggle}
            className={`p-2 rounded border transition-all cursor-pointer ${
              isVoiceOutputActive
                ? "bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100"
                : "bg-slate-100 text-slate-400 border-slate-200 hover:text-slate-600"
            }`}
            title={isVoiceOutputActive ? "Mute question audio" : "Enable spoken question audio"}
            type="button"
          >
            {isVoiceOutputActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Workspace Frame container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col min-h-0 bg-transparent" id="main-content-canvas">
        
        {/* VIEW 1: SaaS DASHBOARD (Landing) */}
        {activeTab === "landing" && (
          <div className="space-y-8 animate-fade-in" id="lander-root">
            
            {/* SaaS Banner Header Block */}
            <div className="space-y-2 border-b border-slate-200 pb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Mock Assessment Center Dashboard
              </h2>
              <p className="text-sm text-slate-500 max-w-3xl leading-relaxed">
                Connect specialized Multi-Agent interviewers to your technical profile. Upload your CV resume to personalize scenarios, receive detailed diagnostic score logs, model answers, and performance telemetry.
              </p>
            </div>

            {/* Dashboard Content Grid: Left Input parameters vs Right historical charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Form: Profile configurations */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Section Cards */}
                <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-xs space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <span className="w-4 h-4 bg-slate-900 text-white rounded-full flex items-center justify-center text-[10px] font-bold font-mono">1</span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Candidate Specifications</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] uppercase font-mono font-bold text-slate-500 block mb-1.5 text-left">Your Profile Name</label>
                      <input
                        type="text"
                        placeholder="Enter full name for custom greetings..."
                        value={candidateName}
                        onChange={(e) => setCandidateName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-slate-400 focus:bg-white rounded px-3 py-2 text-xs text-slate-800 outline-hidden transition-all duration-200 font-sans"
                      />
                    </div>

                    <div className="pt-2">
                      <p className="text-[10px] uppercase font-mono font-bold text-slate-500 mb-2 text-left">Resume Parser Context</p>
                      <ResumeUpload
                        onParsed={(text, parsed) => {
                          setResumeText(text);
                          if (parsed.name) setCandidateName(parsed.name);
                          setResumeFileName("Parsed Resume Record");
                        }}
                        onSkip={() => {
                          setResumeText("");
                          setResumeFileName("");
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Track Selector Grid */}
                <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-xs space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <span className="w-4 h-4 bg-slate-900 text-white rounded-full flex items-center justify-center text-[10px] font-bold font-mono">2</span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">Select Assessment Curriculum</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5" id="modes-selection-grid">
                    {INTERVIEW_MODES.map((mode) => {
                      const isSelected = selectedModeId === mode.id;
                      return (
                        <button
                          key={mode.id}
                          onClick={() => setSelectedModeId(mode.id)}
                          className={`text-left p-4 rounded-lg border transition-all duration-200 flex items-start gap-3 relative cursor-pointer ${
                            isSelected
                              ? "bg-slate-900 border-slate-900 text-white shadow-md shadow-slate-900/10 scale-[1.005]"
                              : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
                          }`}
                          type="button"
                        >
                          <div className={`p-2 rounded border transition-colors ${
                            isSelected ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-500"
                          }`}>
                            {renderModeIcon(mode.id, "w-4.5 h-4.5")}
                          </div>

                          <div className="space-y-0.5">
                            <h4 className={`text-xs font-bold uppercase tracking-tight ${isSelected ? "text-white" : "text-slate-800"}`}>{mode.label}</h4>
                            <p className={`text-[10px] leading-normal ${isSelected ? "text-slate-300" : "text-slate-500"}`}>{mode.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button
                      onClick={handleStartInterview}
                      disabled={isLoadingNext}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-3 text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer border border-blue-600"
                      type="button"
                    >
                      {isLoadingNext ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                          Assembling Interviewer Panel Agents...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-white" />
                          Initialize Simulation Session
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right panel: Statistics & Active panel list */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Stats Counter Widget */}
                <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-xs space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono border-b border-slate-100 pb-3">Performance Indices</h3>
                  {sessions.length > 0 ? (
                    <div className="grid grid-cols-2 gap-4 pb-2">
                      <div>
                        <span className="text-[9px] uppercase font-mono font-bold tracking-wider text-slate-400 block">Logged Tracks</span>
                        <span className="text-3xl font-black text-slate-850 font-sans tracking-tight">{sessions.length}</span>
                      </div>
                      <div>
                        <span className="text-[9px] uppercase font-mono font-bold tracking-wider text-slate-400 block">Avg Composite Score</span>
                        <span className="text-3xl font-black text-blue-600 font-sans tracking-tight">{currentAvgScore}<span className="text-xs font-mono text-slate-400">/100</span></span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 leading-relaxed italic">No historical score diagnostics cached. Complete your first session to populate telemetry graphs.</p>
                  )}

                  {sessions.length > 0 && (
                    <button
                      onClick={() => setActiveTab("history")}
                      className="w-full text-center bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded py-2 text-xs font-medium font-mono transition-colors"
                    >
                      Analyze Interactive Graphs →
                    </button>
                  )}
                </div>

                {/* Consultation Panel Roster */}
                <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-xs space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono border-b border-slate-100 pb-2">Assigned Interview Panel</h3>
                  <div className="space-y-3 pt-1">
                    {Object.values(AGENTS).map((agent) => (
                      <div key={agent.id} className="bg-slate-50 p-3.5 rounded border border-slate-200 flex items-start gap-3">
                        <div className="text-xl shrink-0 p-1 bg-white border border-slate-150 rounded-md shadow-xs">{agent.avatar}</div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-xs font-bold text-slate-800">{agent.name}</h4>
                            <span className="text-[9px] px-1.5 py-0.5 bg-slate-200 border border-slate-300 text-slate-700 font-mono rounded font-bold uppercase">
                              {agent.id}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 font-medium font-sans mt-0.5">{agent.role}</p>
                          <p className="text-[10px] text-slate-600 font-sans mt-1 leading-normal">{agent.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: INTERVIEW WORKSPACE (Three column SaaS layout) */}
        {activeTab === "workspace" && currentSession && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1 min-h-0 relative select-none animate-fade-in" id="workspace-interactive-root">
            
            {/* Left Panel: Active Interviewer and Progress Tracker (Col span 3) */}
            <aside className="lg:col-span-3 space-y-5 flex flex-col shrink-0">
              <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-xs space-y-4 flex flex-col h-full justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono border-b border-slate-100 pb-2 mb-3">Interviewer Status</div>
                  
                  {/* Featured Agent details */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-slate-900 flex items-center justify-center text-xl shadow-xs shrink-0 text-white font-mono">
                        {AGENTS[currentSession.currentAgentId].avatar}
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-900 leading-tight font-sans">{AGENTS[currentSession.currentAgentId].name}</h4>
                        <div className="text-[9px] text-blue-600 uppercase font-mono font-bold mt-1 leading-none">
                          {AGENTS[currentSession.currentAgentId].role}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-b border-slate-100 py-3">
                      <span className="text-[9px] uppercase tracking-wider font-mono font-bold text-slate-400 block mb-1">Perspective Tone</span>
                      <p className="text-xs leading-relaxed text-slate-700 font-sans italic">
                        "{AGENTS[currentSession.currentAgentId].personality}"
                      </p>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-500 font-sans mt-2">
                      {AGENTS[currentSession.currentAgentId].description}
                    </p>
                  </div>
                </div>

                {/* CV Segment */}
                <div className="mt-auto pt-4 border-t border-slate-100">
                  <span className="text-[9px] uppercase font-mono tracking-wider font-bold text-slate-400 mb-1.5 block">Session Meta context</span>
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {currentSession.resumeFileName || "Baseline No-CV Mode"}
                  </p>
                  <div className="text-[9px] text-slate-400 font-mono mt-0.5 uppercase leading-none">
                    Local Indexed Parser
                  </div>
                </div>
              </div>
            </aside>

            {/* Center Panel (Col span 6): Live stream, questions, responses */}
            <section className="lg:col-span-6 flex flex-col saas-card bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden relative">
              
              {/* Header inside Panel */}
              <div className="px-5 py-3.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 z-10 w-full shrink-0">
                <div className="flex items-center gap-3">
                  <span className="bg-slate-900 text-white border border-slate-900 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider">
                    {INTERVIEW_MODES.find(m => m.id === currentSession.modeId)?.label || "Interview Track"}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    STEP: {currentSession.scores.technical.length + 1} OF 6
                  </div>
                </div>

                <button
                  onClick={handleBackToEntrance}
                  className="rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 px-2.5 py-1 text-xs font-mono font-bold transition-all cursor-pointer"
                  type="button"
                >
                  Quit Grid
                </button>
              </div>

              {/* Conversation list area */}
              <div
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[350px] max-h-[500px]"
                id="interactive-chat-log"
              >
                {currentSession.messages.map((msg) => {
                  const isCandidate = msg.sender === "candidate";
                  const agentAvatar = !isCandidate ? AGENTS[msg.sender as AgentID]?.avatar : null;
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3.5 ${isCandidate ? "flex-row-reverse" : "flex-row"}`}
                    >
                      {/* Avatar Square Icon */}
                      <div className={`w-8 h-8 rounded shrink-0 flex items-center justify-center text-sm shadow-xs border ${
                        isCandidate
                          ? "bg-slate-900 border-slate-900 text-white font-mono font-black"
                          : "bg-slate-100 border-slate-205 text-slate-600"
                      }`}>
                        {isCandidate ? "C" : agentAvatar}
                      </div>

                      {/* Msg block */}
                      <div className={`flex flex-col space-y-1 max-w-[82%] ${isCandidate ? "items-end" : "items-start"}`}>
                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                          <strong className={isCandidate ? "text-slate-800" : "text-blue-600 font-bold"}>
                            {msg.senderName}
                          </strong>
                          <span>•</span>
                          <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <div className={`p-3.5 rounded-lg border text-xs leading-relaxed whitespace-pre-wrap ${
                          isCandidate
                            ? "bg-blue-50/50 border-blue-200 text-slate-800 rounded-tr-none"
                            : "bg-slate-50/50 border-slate-200 text-slate-800 rounded-tl-none shadow-xs"
                        }`}>
                          {msg.text}
                        </div>

                        {/* Evaluation statistics beneath candidate replies */}
                        {isCandidate && msg.score && (
                          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 mt-1.5 space-y-1.5 max-w-lg text-left shadow-xs">
                            <span className="text-[9px] font-mono font-bold tracking-wider text-slate-400 block uppercase">Real-Time Evaluation</span>
                            <p className="text-xs text-slate-600 leading-relaxed font-sans italic">
                              "{msg.score.feedback}"
                            </p>
                            <div className="flex gap-4 pt-1.5 border-t border-slate-150 text-[10px] text-slate-500 font-mono">
                              <span>Tech Index: <strong className="text-blue-600">{msg.score.technical}%</strong></span>
                              <span>STAR Flow: <strong className="text-emerald-600">{msg.score.communication}%</strong></span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Simulated Thinking queues */}
                {isEvaluating && (
                  <div className="flex gap-3 flex-row animate-pulse">
                    <div className="w-8 h-8 rounded border border-slate-200 bg-slate-50 flex shrink-0 items-center justify-center text-xs text-slate-400 font-mono">
                      ...
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                      Evaluating response STAR structure...
                    </div>
                  </div>
                )}

                {isLoadingNext && !isEvaluating && (
                  <div className="flex gap-3 flex-row animate-pulse">
                    <div className="w-8 h-8 rounded border border-slate-200 bg-slate-50 flex shrink-0 items-center justify-center text-xs text-slate-400 font-mono">
                      ...
                    </div>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                      Interviewer is structuring upcoming query context...
                    </div>
                  </div>
                )}
              </div>

              {/* Chat controllers input bar */}
              <div className="p-4 border-t border-slate-250 bg-slate-50/50 space-y-3 shrink-0">
                
                {speechSupported && isListening && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded border border-emerald-200 text-xs text-emerald-800 shadow-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                    <span className="font-mono flex-1">Microphone Active... Speak clearly.</span>
                    <button
                      onClick={stopListening}
                      className="text-[9px] uppercase font-mono font-bold bg-white border border-emerald-200 px-2 py-0.5 rounded text-emerald-800 cursor-pointer hover:bg-emerald-100"
                    >
                      Stop Input
                    </button>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1 bg-white border border-slate-200 rounded-md px-3.5 py-1.5 flex items-center gap-2">
                    <input
                      type="text"
                      value={userAnswerInput}
                      onChange={(e) => setUserAnswerInput(e.target.value)}
                      placeholder="Type your explanation using STAR methodology format..."
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleSubmitAnswer();
                        }
                      }}
                      className="flex-1 bg-transparent border-none outline-hidden text-xs md:text-sm text-slate-800 placeholder:text-slate-400 font-sans"
                      disabled={isEvaluating || isLoadingNext}
                    />

                    <button
                      onClick={handleSubmitAnswer}
                      disabled={isEvaluating || isLoadingNext || !userAnswerInput.trim()}
                      className="w-8 h-8 rounded bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-350 text-white flex items-center justify-center transition-all cursor-pointer border border-slate-800"
                      title="Submit answer"
                      type="button"
                    >
                      {isEvaluating ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-white" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 justify-end sm:justify-start">
                    {speechSupported && (
                      <button
                        onClick={handleMicrophoneListen}
                        className={`w-9 h-9 rounded border flex items-center justify-center transition-all cursor-pointer ${
                          isListening
                            ? "bg-rose-50 border-rose-300 text-rose-600 animate-pulse"
                            : "bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                        }`}
                        title={isListening ? "Stop voice engine" : "Dictate using browser SpeechRecognition"}
                        type="button"
                      >
                        {isListening ? <MicOff className="w-4 h-4 text-rose-500" /> : <Mic className="w-4 h-4" />}
                      </button>
                    )}

                    <button
                      onClick={handleSkipQuestion}
                      disabled={isEvaluating || isLoadingNext}
                      className="text-[10px] bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-500 font-mono font-bold uppercase rounded border border-slate-200 h-9 px-3.5 transition-all cursor-pointer shadow-xs"
                      type="button"
                    >
                      Skip
                    </button>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-mono">
                  Press <strong>Enter</strong> to direct-submit your response.
                </p>
              </div>
            </section>

            {/* Right Panel (Col span 3): Live feedback, notes, tips */}
            <aside className="lg:col-span-3 space-y-5 flex flex-col shrink-0">
              
              {/* Telemetry insight widget */}
              <DifficultyDashboard
                currentAgentId={currentSession.currentAgentId}
                difficulty={currentSession.difficulty}
                latestScore={
                  currentSession.messages.length > 0 &&
                  currentSession.messages[currentSession.messages.length - 2]?.sender === "candidate"
                    ? currentSession.messages[currentSession.messages.length - 2].score
                    : undefined
                }
                averageScores={calculateSessionAverages(currentSession.scores)}
              />

              {/* STAR Methodology Tips Guide */}
              <div className="saas-card p-5 bg-white border border-slate-200 rounded-lg shadow-xs space-y-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono border-b border-slate-100 pb-2">STAR Structural Tips</div>
                <div className="space-y-3 font-sans text-slate-600 text-xs">
                  <div>
                    <span className="font-bold text-slate-800 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-150 mr-1.5">S</span>
                    <strong>SITUATION:</strong> Outline the specific challenge or architectural parameters.
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-150 mr-1.5">T</span>
                    <strong>TASK:</strong> Define the core objectives or expectations required.
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-150 mr-1.5">A</span>
                    <strong>ACTION:</strong> Illustrate your concrete engineering contributions.
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-150 mr-1.5">R</span>
                    <strong>RESULT:</strong> Compile the performance metrics achieved.
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* VIEW 3: ARCHIVES HISTORY ANALYTICS */}
        {activeTab === "history" && (
          <HistoryList
            onLoadSession={handleSelectLoadedSession}
            onNewInterview={() => setActiveTab("landing")}
            sessions={sessions}
            onDeleteSession={handleDeleteSession}
          />
        )}

        {/* VIEW 4: COMPILATION FINAL REPORT */}
        {activeTab === "report" && currentSession && (
          <FinalReportView
            session={currentSession}
            onRestart={() => setActiveTab("landing")}
            onBackToHome={() => setActiveTab("landing")}
          />
        )}

        {/* VIEW 5: SETTINGS & RESET CONTROL */}
        {activeTab === "settings" && (
          <div className="saas-card p-6 bg-white border border-slate-200 rounded-lg shadow-sm max-w-2xl mx-auto space-y-6 animate-fade-in" id="settings-interface">
            <div className="border-b border-slate-150 pb-4">
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-slate-700" />
                Browser API Diagnostics & Configuration
              </h2>
              <p className="text-xs text-slate-500 font-sans mt-0.5">Diagnose features, speech synthesis buffers, and manage localized cache files.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg space-y-2 text-xs">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider font-mono text-[10px]">Speech Recognition Capability</h3>
                <p className="text-slate-600">Extract voice transcripts using internal Web Speech API models.</p>
                <div className="flex items-center gap-1.5 pt-1">
                  <span className={`w-2 h-2 rounded-full ${speechSupported ? "bg-emerald-500" : "bg-rose-500"}`} />
                  <span className="font-mono text-[11px] font-semibold text-slate-700">
                    {speechSupported ? "COMPATIBLE / ONLINE" : "BROWSER RESTRICTED / OFFLINE"}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg space-y-2 text-xs">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider font-mono text-[10px]">Speech Synthesis Engine</h3>
                <p className="text-slate-600">Enunciates adaptive interview questions during active session phases.</p>
                <div className="flex items-center gap-1.5 pt-1">
                  <span className={`w-2 h-2 rounded-full ${synthesisSupported ? "bg-emerald-500" : "bg-rose-500"}`} />
                  <span className="font-mono text-[11px] font-semibold text-slate-700">
                    {synthesisSupported ? "COMPATIBLE / ONLINE" : "RESTRICTED / OFFLINE"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-slate-100 pt-5">
              <div className="text-xs">
                <h3 className="font-bold text-slate-800 uppercase tracking-wider font-mono text-[10px]">Clear Database Cache</h3>
                <p className="text-slate-500 mt-1 leading-normal">
                  Erasing cache deletes total locally indexed history records, cv parsing streams, and current evaluations. This action cannot be undone.
                </p>
              </div>

              <button
                onClick={handleClearSessionsCache}
                className="bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-rose-600 font-bold text-xs py-2 px-4 rounded transition-all cursor-pointer shadow-xs font-mono"
                type="button"
              >
                Clear SQLite Local Cache Wiped
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Global minimal footer */}
      <footer className="py-4 border-t border-slate-200 bg-white relative z-10 mt-auto select-none font-sans shadow-xs">
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest flex items-center justify-center gap-2">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
            Offline Consolidated Cache Sync Certified
          </p>
          <p className="text-[10px] text-slate-400 font-mono tracking-wide uppercase font-bold">
            Performance Core Console v2.1
          </p>
        </div>
      </footer>

      {/* Premium UI Dialog for sandbox iframe safety */}
      <CustomDialog
        isOpen={dialogState.isOpen}
        type={dialogState.type}
        title={dialogState.title}
        message={dialogState.message}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
        onConfirm={dialogState.onConfirm}
        onCancel={dialogState.onCancel}
      />
    </div>
  );
}
