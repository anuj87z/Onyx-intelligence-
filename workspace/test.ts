import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function test() {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: 'A robot holding a red skateboard.',
      config: {
        imageConfig: {
            aspectRatio: "1:1",
            imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        console.log("Success!");
        break;
      }
    }
  } catch(e) {
    console.error("FAILED IMAGE:", e);
  }
}
test();
