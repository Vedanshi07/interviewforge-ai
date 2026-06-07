import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Initialize environment variables
dotenv.config();

// Lazy initialize Google Gen AI
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Using fallback mock/empty key.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

const app = express();
const PORT = 3000;

// Standard middlewares
app.use(express.json({ limit: "15mb" }));

// HELPER: Generate prompts
function getAgentPersona(agentId: string, modeId: string, difficulty: string, resumeText?: string): { name: string; instruction: string } {
  const modes: Record<string, string> = {
    frontend: "Frontend Developer (including HTML/CSS, React, modern JavaScript/TypeScript, UI styling, and browser APIs)",
    java: "Java Developer (including Core Java, Spring Boot, multithreading, microservices, and JVM internals)",
    fullstack: "Full Stack Developer (including frontend frameworks, server development, databases, API integration, and system pipelines)",
    dsa: "Data Structures & Algorithms (including complexity analysis, trees, graphs, sorting, searching, and dynamic programming)",
    "system-design": "System Design (including scalability, load balancers, caching, databases, messaging queues, microservices, and high-availability systems)",
    pm: "Product Manager (including feature scoping, metrics, roadmapping, user-centric design, prioritizing, and stakeholder management)",
    hr: "General HR Professional (including work environment, alignment with corporate values, soft skills, and growth mindset)"
  };

  const modeString = modes[modeId] || modeId;
  const resumeContext = resumeText ? `\nCandidate Resume Context:\n${resumeText}\n` : "\nNo resume uploaded. Judge based on standard developer profile.\n";

  switch (agentId) {
    case 'technical':
      return {
        name: "Technical Interviewer",
        instruction: `You are a Senior Software Engineer acting as a technical interviewer checking knowledge for a ${modeString} position.
Your personality is rigorous but welcoming.
${resumeContext}
Current difficulty requested for this question: ${difficulty.toUpperCase()}.
Your goal is to ask ONE single technical question appropriate for this difficulty.
If there are previous messages, pay close attention to what was answered and ask a logical next question or a follow-up about their answers. Do not repeat previous questions.
Make the question highly relevant, natural, and highly professional.`
      };
    case 'hr':
      return {
        name: "HR Interviewer",
        instruction: `You are an experienced, empathetic HR Director assessing fit for a ${modeString} position.
Your personality is encouraging, professional, and observant.
${resumeContext}
Assess cooperation, leadership, conflict resolution, work-life balance, and alignment.
Ask ONE clear question at a time to examine their personal skills, history of teamwork, or project collaboration context. Make it conversational, polite, and realistic.`
      };
    case 'behavioral':
      return {
        name: "Behavioral Interviewer",
        instruction: `You are a Behavioral Interview Coach and Assessor.
Your personality is analytic, focusing on objective evidence of capability.
${resumeContext}
Evaluate responses using the STAR method (Situation, Task, Action, Result).
Ask ONE question that prompts the candidate to describe a real situation in their career related to problem-solving, overcoming failure, or making difficult engineering trade-offs. Keep it crisp, prompting a detailed retelling.`
      };
    default:
      return {
        name: "Interviewer",
        instruction: "You are an interviewer. Ask a professional question."
      };
  }
}

// 1. API Endpoint: Get next question
app.post("/api/gemini/next-question", async (req, res) => {
  try {
    const { agentId, modeId, difficulty, resumeText, history } = req.body;
    if (!agentId || !modeId) {
      return res.status(400).json({ error: "Missing agentId or modeId." });
    }

    const { name, instruction } = getAgentPersona(agentId, modeId, difficulty, resumeText);
    const client = getGeminiClient();

    // Compile chat history into textual content
    let chatHistoryPrompt = "Conversation history so far:\n";
    if (history && history.length > 0) {
      history.forEach((msg: any) => {
        chatHistoryPrompt += `[${msg.senderName}]: ${msg.text}\n`;
      });
    } else {
      chatHistoryPrompt += "[No previous messages. This is the start of the interview!]\n";
    }

    const systemPrompt = `
${instruction}

Guidelines:
- Generate ONE single interview question.
- Do not add preambles, extra commentary, or conversational filler like "Great! Let's move on to the next section...". Just output the question directly.
- Ensure the question is aligned with the requested difficulty of: ${difficulty.toUpperCase()}.
- If the resume is available, reference projects or libraries in their resume directly where possible and relevant.
`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `${chatHistoryPrompt}\n\nAsk the next question:`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    const questionText = response.text || "Could you tell me a bit about your background and recent projects?";
    return res.json({ question: questionText.trim() });
  } catch (error: any) {
    console.error("Error in next-question API:", error);
    return res.status(500).json({ error: error.message || "Failed to generate question" });
  }
});

// 2. API Endpoint: Score candidate response
app.post("/api/gemini/score-response", async (req, res) => {
  try {
    const { question, answer, agentId, modeId, difficulty } = req.body;
    if (!question || !answer) {
      return res.status(400).json({ error: "Missing question or answer to evaluate" });
    }

    const client = getGeminiClient();

    const prompt = `
Question Asked: "${question}"
Candidate Answer: "${answer}"
Interviewer Role: "${agentId}" (Mode: "${modeId}", Current Difficulty: "${difficulty}")

Analyze the answer and provide an objective scoring:
1. Technical Score (0 to 100): Evaluate correctness of the concepts, coding practices, or problem-solving approaches. If it's a non-technical question, evaluate logic and structural reasoning.
2. Communication Score (0 to 100): Check how articulate, clear, structured, and easy-to-follow the response is.
3. Confidence Score (0 to 100): Measure conviction, lack of filler words, directness, and professional stance.
4. Feedback (1-2 sentences): Provide constructive, encouraging feedback targeting the candidates reply.

Output MUST be a single JSON object matching this schema:
{
  "technical": number,
  "communication": number,
  "confidence": number,
  "feedback": string
}
`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            technical: { type: Type.INTEGER, description: "Score from 0 to 100" },
            communication: { type: Type.INTEGER, description: "Score from 0 to 100" },
            confidence: { type: Type.INTEGER, description: "Score from 0 to 100" },
            feedback: { type: Type.STRING, description: "Constructive feedback sentence" }
          },
          required: ["technical", "communication", "confidence", "feedback"]
        },
        temperature: 0.2,
      }
    });

    const dataText = response.text || "{}";
    try {
      const parsedData = JSON.parse(dataText.trim());
      return res.json(parsedData);
    } catch {
      // Fallback response if JSON parsing went sideways
      return res.json({
        technical: 75,
        communication: 75,
        confidence: 75,
        feedback: "Good response. Try to structure your answers with concrete examples."
      });
    }
  } catch (error: any) {
    console.error("Error in score-response API:", error);
    return res.status(500).json({ error: error.message || "Failed to score answer" });
  }
});

// 3. API Endpoint: Generate final report
app.post("/api/gemini/final-report", async (req, res) => {
  try {
    const { modeId, resumeText, history } = req.body;
    if (!history || history.length === 0) {
      return res.status(400).json({ error: "Missing interview history to evaluate" });
    }

    const client = getGeminiClient();

    let transcript = "";
    history.forEach((msg: any) => {
      transcript += `[${msg.senderName}]: ${msg.text}\n`;
      if (msg.score) {
        transcript += `  (Scoring Details -> Tech: ${msg.score.technical}, Comm: ${msg.score.communication}, Conf: ${msg.score.confidence})\n`;
      }
    });

    const prompt = `
You are the Feedback Evaluator Agent. Evaluate this overall interview simulation transcript for a candidate applying for a position in '${modeId}'.
Candidate Resume: ${resumeText || "None specified."}

Interview Transcript so far:
${transcript}

Analyze the entire interaction objectively and generate a full feedback report. Including and specifying:
- Technical Score (0 to 100)
- Communication Score (0 to 100)
- Confidence Score (0 to 100)
- Overall Score (0 to 100)
- Strengths (List of key strengths demonstrated in their answers - at least 3)
- Weaknesses (List of main technical gaps or soft skill issues - at least 3)
- Suggested Better Answers (Choose 2 questions and provide the recommended model answer or improvement)
- Recommended Learning Path (Specific target topics, patterns, tools or designs they should practice)
- Hiring Recommendation: choose exactly one of 'Strong Hire', 'Hire', 'Borderline', 'No Hire'

Output MUST be a single clean JSON matching the specified schema:
`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER, description: "Average rating weighted from 0 to 100" },
            technicalScore: { type: Type.INTEGER },
            communicationScore: { type: Type.INTEGER },
            confidenceScore: { type: Type.INTEGER },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            betterAnswers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  suggestedAnswer: { type: Type.STRING }
                },
                required: ["question", "suggestedAnswer"]
              }
            },
            learningPath: { type: Type.ARRAY, items: { type: Type.STRING } },
            hiringRecommendation: { type: Type.STRING, description: "MUST be one of: 'Strong Hire', 'Hire', 'Borderline', 'No Hire'" }
          },
          required: [
            "overallScore",
            "technicalScore",
            "communicationScore",
            "confidenceScore",
            "strengths",
            "weaknesses",
            "betterAnswers",
            "learningPath",
            "hiringRecommendation"
          ]
        },
        temperature: 0.3,
      }
    });

    const reportText = response.text || "{}";
    const reportData = JSON.parse(reportText.trim());
    return res.json(reportData);
  } catch (error: any) {
    console.error("Error in final-report API:", error);
    return res.status(500).json({ error: error.message || "Failed to generate report" });
  }
});

// Setup Vite & static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Setting up Express static content for in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Interview Simulator Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
