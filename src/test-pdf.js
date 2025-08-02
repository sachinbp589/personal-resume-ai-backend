import fs from "fs";
import path from "path";
import pkg from "pdf-parse";  // ✅ Import CommonJS default as `pkg`
const pdf = pkg.default || pkg; // ✅ Handle both cases

const pdfPath = path.join(
  process.cwd(),
  "src",
  "docs",
  "sachin_Android_Angular_Mobile_Web.pdf"
);

console.log("Looking for:", pdfPath);

if (!fs.existsSync(pdfPath)) {
  console.error("❌ File not found at:", pdfPath);
  process.exit(1);
}

const buffer = fs.readFileSync(pdfPath);

pdf(buffer)
  .then((data) => {
    console.log("✅ PDF text (first 500 chars):\n", data.text.slice(0, 500));
  })
  .catch((err) => {
    console.error("Error parsing PDF:", err);
  });
