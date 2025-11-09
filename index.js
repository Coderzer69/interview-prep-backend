import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";
import buildPrompt from "./prompt.js";

const app = express();

const FRONTEND_URL = "https://interview-prep-seven-jade.vercel.app/";

app.use(
  cors({
    origin: [FRONTEND_URL, "http://localhost:5173"],
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json());

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.post("/api/v1/interview-bit", async (req, res) => {
  const { role, mode, action, answer, previousQuestion } = req.body;

  // Basic validation
  if (!role || !action) {
    return res
      .status(400)
      .json({ error: "Missing required fields: role, action" });
  }

  const prompt = buildPrompt({ role, mode, action, answer, previousQuestion });

  let response;

  if (!GEMINI_API_KEY) {
    return res
      .status(500)
      .json({ error: "GEMINI_API_KEY is not set in environment variables" });
  }

  try {
    const ai = new GoogleGenAI(GEMINI_API_KEY);
    response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
  } catch (error) {
    console.error("Error generating content:", error);
    return res.status(500).json({ error: "Failed to generate content" });
  }

  try {
    const rawText = response?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    const tryParseJson = (text) => {
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    };

    let data = tryParseJson(rawText);

    if (!data) {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) {
        data = tryParseJson(match[0]);
      }
    }

    if (!data || typeof data !== "object") {
      return res.status(502).json({
        error: "Model did not return valid JSON",
        raw: rawText,
      });
    }

    // Basic shape validation per action
    if (action === "start") {
      const { question, topic, difficulty, notes, options } = data;
      return res.json({ question, topic, difficulty, notes, options });
    }

    if (action === "answer") {
      const { was_your_answer_correct, explanation } = data;
      return res.json({ was_your_answer_correct, explanation });
    }

    return res.json(data);
  } catch (err) {
    console.error("Error parsing AI response:", err);
    return res.status(500).json({ error: "Failed to parse AI response" });
  }
});

// Only start server if not in Vercel environment
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export default app;
