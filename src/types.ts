/**
 * Multi-Agent Interview Simulator - Shared Types
 */

export type InterviewModeID =
  | 'frontend'
  | 'java'
  | 'fullstack'
  | 'dsa'
  | 'system-design'
  | 'pm'
  | 'hr';

export interface InterviewMode {
  id: InterviewModeID;
  label: string;
  description: string;
  icon: string;
  gradient: string;
}

export type AgentID = 'technical' | 'hr' | 'behavioral' | 'feedback';

export interface Agent {
  id: AgentID;
  name: string;
  role: string;
  avatar: string;
  color: string;
  description: string;
  personality: string;
}

export interface AnswerScore {
  technical: number; // 0-100
  communication: number; // 0-100
  confidence: number; // 0-100
  feedback: string;
}

export interface ChatMessage {
  id: string;
  sender: 'candidate' | AgentID;
  senderName: string;
  text: string;
  timestamp: string; // ISO String
  score?: AnswerScore; // Assigned if user answered
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface InterviewSession {
  id: string;
  modeId: InterviewModeID;
  date: string;
  currentAgentId: AgentID;
  status: 'idle' | 'ongoing' | 'completed';
  difficulty: 'easy' | 'medium' | 'hard';
  messages: ChatMessage[];
  resumeFileName?: string;
  resumeText?: string;
  scores: {
    technical: number[];
    communication: number[];
    confidence: number[];
  };
  overallFeedback?: {
    overallScore: number;
    technicalScore: number;
    communicationScore: number;
    confidenceScore: number;
    strengths: string[];
    weaknesses: string[];
    betterAnswers: { question: string; suggestedAnswer: string }[];
    learningPath: string[];
    hiringRecommendation: 'Strong Hire' | 'Hire' | 'Borderline' | 'No Hire';
  };
}

export interface SessionSummary {
  id: string;
  modeId: InterviewModeID;
  date: string;
  overallScore?: number;
  hiringRecommendation?: 'Strong Hire' | 'Hire' | 'Borderline' | 'No Hire';
  messageCount: number;
  resumeAttached: boolean;
}
