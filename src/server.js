// src/server.js
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function loadKnowledgeBase() {
  const docsDir = path.join(process.cwd(), "src", "docs");
  let combinedText = "";

  const files = fs.readdirSync(docsDir);
  for (const file of files) {
    const filePath = path.join(docsDir, file);
    if (file.endsWith(".pdf")) {
      const buffer = fs.readFileSync(filePath);
      const data = await pdf(buffer);
      combinedText += `\n\n${data.text}`;
    } else if (file.endsWith(".docx")) {
      const buffer = fs.readFileSync(filePath);
      const result = await mammoth.extractRawText({ buffer });
      combinedText += `\n\n${result.value}`;
    }
  }
  return combinedText;
}

let knowledgeBase = "";
loadKnowledgeBase().then((text) => {
  knowledgeBase = text;
  console.log("✅ Knowledge base loaded.");
});

app.post("/ask", async (req, res) => {
  const { question } = req.body;

  if (!knowledgeBase) {
    return res.status(503).json({ error: "Knowledge base still loading..." });
  }

  const prompt = `
You are an AI assistant that only answers using the following content about Sachin:

${knowledgeBase.slice(0, 15000)}

Question: ${question}
`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama3-70b-8192",
      messages: [{ role: "user", content: prompt }],
    });

    const answer = completion.choices[0].message.content;
    res.json({ answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(5000, () => console.log("✅ Server running on http://localhost:5000"));
