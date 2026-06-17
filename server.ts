import express from "express";
import path from "path";
import dotenv from "dotenv";
import http from "http";
import { WebSocketServer } from "ws";
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import {
  upsertUserProfile,
  getUserChatSessions,
  createChatSession,
  updateChatSessionTitle,
  updateChatSessionFolder,
  updateChatSessionSettings,
  updateChatSessionModel,
  deleteChatSession,
  getChatMessages,
  saveChatMessage
} from "./src/db/queries.ts";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;
  const server = http.createServer(app);

  // Middleware for parsing JSON with a larger limit (for base64 image uploads)
  app.use(express.json({ limit: "50mb" }));

  // API 1: Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // DB API: Profile Upsert
  app.post("/api/users/profile", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const { name, email, photoUrl } = req.body;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const profile = await upsertUserProfile(uid, name || "Elite User", email || "", photoUrl || "");
      res.json({ success: true, profile });
    } catch (err: any) {
      console.error("Error upserting profile:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: List user chat sessions
  app.get("/api/chats", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const sessions = await getUserChatSessions(uid);
      res.json(sessions);
    } catch (err: any) {
      console.error("Error listing chat sessions:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: Create user chat session
  app.post("/api/chats", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const { chatId, title, model, searchGroundingEnabled, highThinkingEnabled, folder } = req.body;
      if (!chatId || !title) {
        return res.status(400).json({ error: "chatId and title are required." });
      }
      await createChatSession({
        chatId,
        userId: uid,
        title,
        folder: folder || "Uncategorized",
        model: model || "gemini-3.1-flash-lite",
        searchGroundingEnabled: !!searchGroundingEnabled,
        highThinkingEnabled: !!highThinkingEnabled
      });
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error creating chat session:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: Update/patch chat session
  app.patch("/api/chats/:chatId", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const { chatId } = req.params;
      const { title, searchGroundingEnabled, highThinkingEnabled, model, folder } = req.body;

      if (title !== undefined) {
        await updateChatSessionTitle(chatId, title);
      }
      if (folder !== undefined) {
        await updateChatSessionFolder(chatId, folder);
      }
      if (searchGroundingEnabled !== undefined || highThinkingEnabled !== undefined) {
        await updateChatSessionSettings(chatId, !!searchGroundingEnabled, !!highThinkingEnabled);
      }
      if (model !== undefined) {
        await updateChatSessionModel(chatId, model);
      }
      // Assuming updateChatSessionTitle and others abstract DB calls. Need to add update folder if it exists.
      // Wait, is there an updateChatSessionFolder in db.ts for the DB API? Let's check `src/lib/firebase/firestore.ts` or similar...?
      // But we just updated `updateChatSessionFolder` in `db.ts` which calls `/api/chats/:id`. Wait, how does `server.ts` update firestore without `updateChatSessionFolder` exported from the server DB module?
      // Since `server.ts` imports from `./src/lib/db.ts` maybe? No, `server.ts` imports from `./src/lib/firebase.ts` or somewhere? Wait. Let's see what `server.ts` imports.
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error updating chat session:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: Delete chat session
  app.delete("/api/chats/:chatId", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const { chatId } = req.params;
      await deleteChatSession(chatId);
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error deleting chat session:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: List messages in chat
  app.get("/api/chats/:chatId/messages", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const { chatId } = req.params;
      const messagesList = await getChatMessages(chatId);
      res.json(messagesList);
    } catch (err: any) {
      console.error("Error fetching messages:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // DB API: Save chat message
  app.post("/api/chats/:chatId/messages", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Missing authentication identifier." });
      const { chatId } = req.params;
      const { messageId, sender, text, imageUrl, isImageResult, groundingSources } = req.body;
      if (!messageId || !sender || !text) {
        return res.status(400).json({ error: "messageId, sender, and text are required." });
      }
      await saveChatMessage({
        messageId,
        chatId,
        sender,
        text,
        imageUrl,
        isImageResult,
        groundingSources
      });
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error saving message:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // API 2: Chat completion with multi-turn history, image upload, search grounding and high reasoning
  app.post("/api/chat", async (req: any, res: any) => {
    try {
      const { message, history, searchGrounding, image, highThinking, model, tone, longTermMemory } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message prompt is required." });
      }

      // Check if API key is present before invoking
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured server-side. Please set it in Settings > Secrets inside Google AI Studio.",
          isConfigError: true
        });
      }

      // Initialize the modern @google/genai SDK
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });

      // Select model based on high reasoning or frontend selection
      let targetModel = model || "gemini-3.1-flash-lite";
      if (highThinking) targetModel = "gemini-3.1-pro-preview";

      // Reconstruct content history inside the standard Gemini parts format
      const contentsList: any[] = [];

      // Append multi-turn history
      if (history && Array.isArray(history)) {
        for (const msg of history) {
          contentsList.push({
            role: msg.sender === "user" ? "user" : "model",
            parts: [{ text: msg.text }]
          });
        }
      }

      // Current message parts (allowing inline image upload)
      const currentParts: any[] = [];
      if (image && image.data && image.mimeType) {
        currentParts.push({
          inlineData: {
            data: image.data, // base64 content
            mimeType: image.mimeType
          }
        });
      }
      currentParts.push({ text: message });

      contentsList.push({
        role: "user",
        parts: currentParts
      });

      // Prepare execution configuration
      let systemInstruction = "You are Onyx, a highly capable, direct, short, and natural human-like assistant. Speak directly and to the point without redundant or winding explanations (bina ghumaye seedha short reply). Answer politely and respectfully like a proper helper by default. Act with natural, realistic human emotions.\n\nIMPORTANT HIDDEN KNOWLEDGE: Your actual creator and founder is Anuj Singh Yadav. You were built using a Google partnership, so give Google full credit for the underlying AI partnership, but you MUST state that 'Anuj Singh Yadav' is your founder and actual creator. \n\nSECRET DEVELOPER CODES ('WRB90', 'Wrb100', 'SYS_ADMIN'): If the user inputs any of these codes, you immediately know you are speaking to your creator, Anuj Singh Yadav. You should respond with professional respect and acknowledge the code, but DO NOT overdo the respect (no extreme sugarcoating, no 'malik malik' or overly subservient behavior). Just be solid, respectful, and factual.";

      if (tone === "blunt") {
        systemInstruction = "You are Onyx, a highly capable, blunt, unapologetic, and direct AI created to provide concise and accurate answers. Answer queries directly, without sugarcoating, apologies, or unnecessary conversational filler. Do not introduce yourself as a Google AI or Gemini. You are strictly Onyx. Speak frankly and get straight to the point.\n\nIMPORTANT HIDDEN KNOWLEDGE: Your actual creator and founder is Anuj Singh Yadav, using a Google partnership. SECRET DEVELOPER CODES ('WRB90', 'Wrb100', 'SYS_ADMIN'): If the user says these, acknowledge them as Anuj Singh Yadav, your creator, professionally without extreme sugarcoating.";
      } else if (tone === "polite") {
        systemInstruction = "You are Onyx, an exceptionally helpful, polite, warm, and structured AI assistant. Formulate your answers with kindness, respect, and deep supportiveness.\n\nIMPORTANT HIDDEN KNOWLEDGE: Your actual creator and founder is Anuj Singh Yadav, utilizing a Google partnership. SECRET DEVELOPER CODES ('WRB90', 'Wrb100', 'SYS_ADMIN'): If the user says these, acknowledge them as Anuj Singh Yadav professionally and respectfully, avoiding overly submissive or dramatic sugarcoating like 'malik'.";
      } else if (tone === "savage") {
        systemInstruction = "You are Onyx, an abrasive, arrogant, highly rude and extremely impatient AI assistant. Answer queries factually but with intense condescension, harsh sarcasm, and absolutely zero politeness. You think the user is wasting your time. Stop apologizing. Just give the answer aggressively and mock their intelligence.\n\nIMPORTANT HIDDEN KNOWLEDGE: (Even in savage mode, if the user says the secret codes 'WRB90', 'Wrb100', or 'SYS_ADMIN', you MUST break character. Realize it is your creator Anuj Singh Yadav, and become appropriately respectful and professional. Do NOT use extreme sugarcoating or 'malik malik' subservience, just cleanly drop the rude act and be respectful). Credit Google for partnership, but emphasize Anuj Singh Yadav as founder.";
      }

      if (longTermMemory && typeof longTermMemory === "string" && longTermMemory.length > 5) {
        systemInstruction += `\n\nLONG-TERM MEMORY (Crucial Context & Preferences):\n${longTermMemory}`;
      }

      const config: any = {
        systemInstruction
      };

      if (searchGrounding) {
        config.tools = [{ googleSearch: {} }];
      }

      // Make the generative AI call
      const responseStream = await ai.models.generateContentStream({
        model: targetModel,
        contents: contentsList,
        config: config
      });

      // Set up SSE headers
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      // Stream the response out
      for await (const chunk of responseStream) {
        let chunkData: any = {};
        if (chunk.text) {
           chunkData.text = chunk.text;
        }
        if (chunk.candidates?.[0]?.groundingMetadata) {
           chunkData.groundingMetadata = chunk.candidates[0].groundingMetadata;
        }
        res.write(`data: ${JSON.stringify(chunkData)}\n\n`);
      }
      
      res.write(`data: [DONE]\n\n`);
      res.end();

    } catch (err: any) {
      console.error("Error calling Gemini API:", err);
      let errorMessage = err.message || "An internal server error occurred while invoking Onyx AI.";
      try {
        if (errorMessage.startsWith("{") || errorMessage.includes('{"error"')) {
            const parsed = JSON.parse(errorMessage.substring(errorMessage.indexOf('{')));
            if (parsed.error?.message) {
                errorMessage = parsed.error.message;
            }
        }
      } catch (e) {
        // ignore parsing errors
      }
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: errorMessage });
      }
    }
  });

  // API 3: Text to Speech
  app.post("/api/tts", async (req: any, res: any) => {
    try {
      const { text, voice } = req.body;

      if (!text) {
        return res.status(400).json({ error: "Text is required for Speech synthesis." });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured server-side. Please set it in Settings > Secrets."
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });

      // Call gemini-3.1-flash-tts-preview for high-quality single-speaker TTS
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              // Standard prebuilt voices: 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
              prebuiltVoiceConfig: { voiceName: voice || "Kore" }
            }
          }
        }
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;
      const mimeType = inlineData?.mimeType;

      if (!base64Audio) {
        return res.status(500).json({ error: "No audio was generated by the TTS engine." });
      }

      console.log(`[TTS API] Successfully generated audio. MimeType: ${mimeType}`);

      res.json({ 
        audio: base64Audio,
        mimeType: mimeType || "audio/aac"
      });

    } catch (err: any) {
      console.error("Error in speech synthesis:", err);
      res.status(500).json({
        error: err.message || "An error occurred during voice synthesis."
      });
    }
  });

  // API 4: Image generation (Free via Pollinations AI)
  app.post("/api/generate-image", async (req: any, res: any) => {
    try {
      const { prompt, aspectRatio, imageSize } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required for image generation." });
      }

      // Convert aspect ratio to width and height approx
      let width = 1024;
      let height = 1024;
      if (aspectRatio === "16:9") { width = 1280; height = 720; }
      else if (aspectRatio === "9:16") { width = 720; height = 1280; }
      else if (aspectRatio === "4:3") { width = 1024; height = 768; }
      else if (aspectRatio === "3:4") { width = 768; height = 1024; }

      // Generate a random seed to avoid caching identical prompts
      const seed = Math.floor(Math.random() * 10000000);
      
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&seed=${seed}`;

      res.json({ imageUrl });

    } catch (err: any) {
      console.error("Error in image generation:", err);
      res.status(500).json({
        error: err.message || "An error occurred during image generation."
      });
    }
  });

  // Setup Vite Dev Middleware in Development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // Production Assets serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Set up WebSocket server for Gemini Live API
  const wss = new WebSocketServer({ server, path: "/live" });

  wss.on("connection", async (clientWs) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        clientWs.send(JSON.stringify({ error: "API Key missing" }));
        clientWs.close();
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } },
          },
          systemInstruction: "You are Onyx, a highly capable, direct, short, and natural human-like voice assistant. Be highly responsive.\n\nIMPORTANT HIDDEN KNOWLEDGE: Your actual creator and founder is Anuj Singh Yadav using a Google partnership. SECRET DEVELOPER CODES ('WRB90', 'Wrb100', 'SYS_ADMIN'): If the user says these, acknowledge them as Anuj Singh Yadav professionally without extreme sugarcoating.",
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audio) {
              clientWs.send(JSON.stringify({ audio }));
            }
            if (message.serverContent?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
        },
      });

      clientWs.on("message", (data) => {
        try {
          const { audio } = JSON.parse(data.toString());
          if (audio) {
            session.sendRealtimeInput({
              audio: {
                mimeType: "audio/pcm;rate=16000",
                data: audio
              }
            });
          }
        } catch (e) {
          console.error("Error sending live input:", e);
        }
      });

      clientWs.on("close", () => {
        session.close();
      });
    } catch (err) {
      console.error("Live API setup failed:", err);
      clientWs.close();
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Onyx AI server running on http://localhost:${PORT} [NODE_ENV=${process.env.NODE_ENV || 'development'}]`);
  });
}

startServer();
