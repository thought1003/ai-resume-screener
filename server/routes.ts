import type { Express } from "express";
import { createServer, type Server } from "http";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.1-8b-instant";

interface AnalysisResult {
  score: number;
  recommendation: "Strong Fit" | "Moderate Fit" | "Not Fit";
  strengths: string[];
  gaps: string[];
  summary: string;
}

function fallbackResult(): AnalysisResult {
  return {
    score: 0,
    recommendation: "Not Fit",
    strengths: ["Unable to retrieve strengths at this time."],
    gaps: ["Analysis failed — please try again."],
    summary: "The AI analysis could not be completed. Please retry.",
  };
}

function buildPrompt(jd: string, name: string, resume: string): string {
  return `You are an expert technical recruiter. Evaluate the following candidate's resume against the job description.

Candidate Name: ${name}

Job Description:
${jd}

Resume:
${resume}

Respond ONLY with a valid JSON object in this exact format (no markdown, no extra text):
{
  "score": <number 0-100 representing overall match>,
  "recommendation": "<exactly one of: Strong Fit | Moderate Fit | Not Fit>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "gaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
  "summary": "<one concise sentence summarizing the candidate's fit>"
}`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/analyze", async (req, res) => {
    const { jd, name, resume } = req.body ?? {};

    if (!jd || !name || !resume) {
      return res.status(400).json({ message: "jd, name, and resume are required." });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: "GROQ_API_KEY is not configured." });
    }

    try {
      const groqRes = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: buildPrompt(jd, name, resume),
            },
          ],
          temperature: 0.2,
          max_tokens: 800,
        }),
      });

      if (!groqRes.ok) {
        const errText = await groqRes.text();
        console.error("Groq API error:", groqRes.status, errText);
        return res.status(502).json(fallbackResult());
      }

      const groqData = await groqRes.json() as {
        choices?: { message?: { content?: string } }[];
      };

      const content = groqData?.choices?.[0]?.message?.content ?? "";

      let parsed: AnalysisResult;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("No JSON found in response");
        parsed = JSON.parse(jsonMatch[0]);

        parsed.score = Math.max(0, Math.min(100, Number(parsed.score) || 0));

        const validRecs = ["Strong Fit", "Moderate Fit", "Not Fit"];
        if (!validRecs.includes(parsed.recommendation)) {
          parsed.recommendation = "Moderate Fit";
        }
        if (!Array.isArray(parsed.strengths)) parsed.strengths = [];
        if (!Array.isArray(parsed.gaps)) parsed.gaps = [];
        if (typeof parsed.summary !== "string") parsed.summary = "";
      } catch {
        console.error("Failed to parse Groq response:", content);
        return res.json(fallbackResult());
      }

      return res.json(parsed);
    } catch (err) {
      console.error("Unexpected error in /api/analyze:", err);
      return res.status(500).json(fallbackResult());
    }
  });

  return httpServer;
}
