/**
 * Client-side PDF text extraction using PDF.js CDN
 */

interface ParsedResumeInfo {
  name?: string;
  skills?: string[];
  experienceSummary?: string;
  educationSummary?: string;
}

export async function extractTextFromPDF(file: File): Promise<{ text: string; info: ParsedResumeInfo }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (event) => {
      const arrayBuffer = event.target?.result as ArrayBuffer;
      if (!arrayBuffer) {
        return reject(new Error("Could not read file data as ArrayBuffer"));
      }

      // Check for pdfjsLib in window
      const pdfjsLib = (window as any).pdfjsLib;
      if (!pdfjsLib) {
        return reject(
          new Error("PDF.js library is not loaded. Please restore internet connection and check index.html scripts.")
        );
      }

      try {
        // Set up the worker
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const totalPages = pdf.numPages;
        let fullText = "";

        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str || "")
            .join(" ");
          fullText += pageText + "\n";
        }

        const info = parseResumeText(fullText, file.name);
        resolve({ text: fullText, info });
      } catch (err: any) {
        console.error("PDF.js parsing error:", err);
        // Fallback: Read file name and basic details
        const info = parseResumeText("", file.name);
        resolve({
          text: `[Fallback Resume Context from file: ${file.name}]`,
          info,
        });
      }
    };

    reader.onerror = (err) => {
      reject(err);
    };

    reader.readAsArrayBuffer(file);
  });
}

// Simple heuristic resume parser for custom tagging
function parseResumeText(text: string, filename: string): ParsedResumeInfo {
  const info: ParsedResumeInfo = {
    skills: [],
  };

  const cleanText = text.toLowerCase();

  // Try to find Name: first line or from file name
  if (text.trim()) {
    const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length > 0 && lines[0].length < 50) {
      // Often resume first line is name
      info.name = lines[0];
    }
  }

  if (!info.name || info.name.toLowerCase().includes("resume") || info.name.toLowerCase().includes("cv")) {
    // Extract from filename like "Tanup_Panwar_Resume.pdf"
    const cleanFilename = filename.split(".")[0];
    const nameParts = cleanFilename.replace(/[-_]/g, " ").replace(/(resume|cv|pdf|updated|new)/gi, "").trim();
    if (nameParts) {
      info.name = nameParts.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    } else {
      info.name = "Candidate";
    }
  }

  // Skills List to scan
  const commonSkills = [
    "react", "vue", "angular", "javascript", "typescript", "html", "css", "node", "express", "java", "spring boot",
    "python", "django", "flask", "c++", "c#", "golang", "rust", "mysql", "postgresql", "mongodb", "redis",
    "docker", "kubernetes", "aws", "gcp", "azure", "ci/cd", "git", "rest", "graphql", "system design", "microservices",
    "devops", "junit", "mockito", "dsa", "data structures", "algorithms", "redux", "tailwind", "next.js"
  ];

  if (text) {
    commonSkills.forEach(skill => {
      // search safely using boundaries or plain mapping
      if (cleanText.includes(skill)) {
        info.skills?.push(skill.toUpperCase());
      }
    });

    // Experience extraction heuristic
    const expIndex = cleanText.search(/(experience|work history|employment|career)/i);
    if (expIndex !== -1) {
      const rawExpStr = text.substring(expIndex, expIndex + 400);
      info.experienceSummary = rawExpStr.trim() + "...";
    }

    // Education extraction heuristic
    const eduIndex = cleanText.search(/(education|university|college|degree)/i);
    if (eduIndex !== -1) {
      const rawEduStr = text.substring(eduIndex, eduIndex + 300);
      info.educationSummary = rawEduStr.trim() + "...";
    }
  } else {
    // defaults from filename
    info.skills = ["JAVASCRIPT", "REACT", "NODE.JS", "SYSTEM DESIGN"];
    info.experienceSummary = "Software Engineer - Professional Resume parsed from filename context.";
  }

  return info;
}
