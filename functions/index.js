/**
 * Firebase Cloud Function: AI Resume Backend
 * Reads PDF from /functions/docs folder, extracts text,
 * and serves an AI-powered /ask endpoint using Groq.
 */

const { onRequest } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const pdf = require("pdf-parse");
const Groq = require("groq-sdk");
require("dotenv").config();

// Initialize Express App
const app = express();
app.use(cors());
app.use(express.json());

// ✅ Load PDF file
const pdfPath = path.join(__dirname, "docs", "sachin_proffessional.pdf");
let pdfText = "";

try {
  const buffer = fs.readFileSync(pdfPath);
  pdf(buffer).then((data) => {
    pdfText = data.text;
    logger.info("✅ PDF loaded successfully");
  }).catch((err) => {
    logger.error("❌ Failed to parse PDF:", err);
  });
} catch (err) {
  logger.error("❌ PDF file not found at:", pdfPath);
}

// ✅ Initialize Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ✅ POST /ask endpoint
app.post("/ask", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Question is required" });
  }

  const prompt = `
You are an AI assistant. Use the following resume content to answer questions.

Resume Content:
${pdfText.slice(0, 15000)}

Question: ${question}
`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama3-70b-8192",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 512,
    });

    const answer = completion.choices[0].message.content || "No answer generated.";
    res.json({ answer });
  } catch (err) {
    logger.error("❌ Groq API Error:", err);
    res.status(500).json({ error: "Failed to generate response" });
  }
});

// ✅ Export as Firebase Function
exports.api = onRequest(app);
