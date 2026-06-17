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
      model: 'gemini-3.1-pro-preview',
      contents: 'Say hello',
    });
    console.log("PRO SUCCESS:", response.text);

    const response2 = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: 'A robot holding a red skateboard.',
      config: {
        imageConfig: {
            aspectRatio: "1:1",
            imageSize: "1K"
        }
      }
    });

    for (const part of response2.candidates[0].content.parts) {
      if (part.inlineData) {
        console.log("IMAGE SUCCESS!");
        break;
      }
    }
  } catch(e) {
    console.error("FAILED IMAGE/PRO:", e);
  }
}
test();
