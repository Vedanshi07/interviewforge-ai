import { InterviewMode, Agent } from "../types";

export const INTERVIEW_MODES: InterviewMode[] = [
  {
    id: 'frontend',
    label: "Frontend Developer",
    description: "React, modern TypeScript, CSS layouts, state management, performance, and responsive design systems.",
    icon: "Layout",
    gradient: "from-blue-500 to-indigo-600"
  },
  {
    id: 'java',
    label: "Java Developer",
    description: "Core Java, JVM internals, multithreading, spring boot, Hibernate, and design patterns.",
    icon: "Coffee",
    gradient: "from-orange-500 to-amber-600"
  },
  {
    id: 'fullstack',
    label: "Full Stack Developer",
    description: "Database queries, node APIs, client systems, server performance, and general integrations.",
    icon: "Database",
    gradient: "from-emerald-500 to-teal-600"
  },
  {
    id: 'dsa',
    label: "Data Structures & Algorithms",
    description: "Complexity analysis, graphs, trees, search optimization, and dynamic algorithmic problems.",
    icon: "Binary",
    gradient: "from-violet-500 to-purple-600"
  },
  {
    id: 'system-design',
    label: "System Design",
    description: "Scalability architectures, cache management, load balancing, message queues, and replication systems.",
    icon: "GitBranch",
    gradient: "from-rose-500 to-orange-600"
  },
  {
    id: 'pm',
    label: "Product Manager",
    description: "Analytics, prioritization frameworks, stakeholder synchronization, launch strategies, and product design.",
    icon: "Briefcase",
    gradient: "from-cyan-500 to-sky-600"
  },
  {
    id: 'hr',
    label: "General HR Interview",
    description: "Culture alignment, motivation, growth mentality, soft communication, and personal achievements.",
    icon: "Users",
    gradient: "from-fuchsia-500 to-pink-600"
  }
];

export const AGENTS: Record<string, Agent> = {
  technical: {
    id: 'technical',
    name: "Alex Mercer",
    role: "Technical Lead Interviewer",
    avatar: "💻",
    color: "text-blue-400 bg-blue-500/10 border-blue-500/30",
    description: "A seasoned Principal Architect with zero tolerance for fluff. Focuses on execution depth and concepts.",
    personality: "Analytical, precise, and direct. Adjusts the interview difficulty based on performance."
  },
  hr: {
    id: 'hr',
    name: "Claire Bennett",
    role: "HR Director",
    avatar: "👩‍💼",
    color: "text-amber-400 bg-amber-500/10 border-amber-500/30",
    description: "Empathetic Human Resources coach looking for collaborative team players who communicate beautifully.",
    personality: "Warm, polite, observant, and deeply interested in teamwork, career trajectory, and resilience."
  },
  behavioral: {
    id: 'behavioral',
    name: "Dr. Marcus Vance",
    role: "Behavioral Analyst & Coach",
    avatar: "🧠",
    color: "text-purple-400 bg-purple-500/10 border-purple-500/30",
    description: "STAR methodology expert. Digs into how you managed tough conflict, feedback, and past failures.",
    personality: "Objective, query-driven, structured. Focuses on actions and measurable results."
  },
  feedback: {
    id: 'feedback',
    name: "EVM Engine v1.0",
    role: "AI Feedback Evaluator",
    avatar: "⚙️",
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    description: "Aggregates interview stats and generates comprehensive reports, suggested improvements, and hiring metrics.",
    personality: "Rigorous, metric-driven, encouraging, and detailed."
  }
};
