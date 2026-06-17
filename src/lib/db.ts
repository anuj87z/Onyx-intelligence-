import { auth } from "./firebase";
import { ChatSession, ChatMessage, UserProfile } from "../types";

enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

// Check if we are operating in offline sandbox mode
function isSandbox() {
  return !auth.currentUser;
}

function getLocalDB() {
  try {
    const data = localStorage.getItem("onyx_sandbox_db");
    return data ? JSON.parse(data) : { sessions: [], messages: [] };
  } catch (e) {
    return { sessions: [], messages: [] };
  }
}

function saveLocalDB(data: any) {
  localStorage.setItem("onyx_sandbox_db", JSON.stringify(data));
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
  };
}

// MANDATED permission-error handling wrapper
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid
    },
    operationType,
    path
  };
  console.error("Database or Cloud SQL Integration Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to assemble headers with the current ID Token
async function getAuthHeaders() {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };
}

// User Profiles CRUD
export async function saveUserProfile(user: UserProfile): Promise<void> {
  if (isSandbox()) return;
  try {
    const headers = await getAuthHeaders();
    const res = await fetch("/api/users/profile", {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: user.name,
        email: user.email,
        photoUrl: user.photoURL
      })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.userId}`);
  }
}

// Chat Sessions CRUD
export async function createChatSession(session: ChatSession): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    localDB.sessions.push({ ...session, createdAt: session.createdAt.toISOString(), updatedAt: session.updatedAt.toISOString() });
    saveLocalDB(localDB);
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch("/api/chats", {
      method: "POST",
      headers,
      body: JSON.stringify({
        chatId: session.chatId,
        title: session.title,
        model: session.model,
        searchGroundingEnabled: session.searchGroundingEnabled,
        highThinkingEnabled: session.highThinkingEnabled
      })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chats/${session.chatId}`);
  }
}

export async function getChatSessions(userId: string): Promise<ChatSession[]> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    return localDB.sessions.sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).map((s: any) => ({
      ...s,
      createdAt: new Date(s.createdAt),
      updatedAt: new Date(s.updatedAt)
    }));
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch("/api/chats", { headers });
    if (!res.ok) {
      throw new Error(await res.text());
    }
    const data = await res.json();
    return data.map((d: any) => ({
      chatId: d.chatId,
      userId: d.userId,
      title: d.title,
      createdAt: new Date(d.createdAt),
      updatedAt: new Date(d.updatedAt),
      model: d.model || "gemini-3.5-flash",
      searchGroundingEnabled: !!d.searchGroundingEnabled,
      highThinkingEnabled: !!d.highThinkingEnabled
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "chats");
    return [];
  }
}

export async function updateChatSessionTitle(chatId: string, title: string): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    const session = localDB.sessions.find((s: any) => s.chatId === chatId);
    if (session) {
      session.title = title;
      session.updatedAt = new Date().toISOString();
      saveLocalDB(localDB);
    }
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ title })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function updateChatSessionFolder(chatId: string, folder: string): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    const session = localDB.sessions.find((s: any) => s.chatId === chatId);
    if (session) {
      session.folder = folder;
      session.updatedAt = new Date().toISOString();
      saveLocalDB(localDB);
    }
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ folder })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function updateChatSessionSettings(chatId: string, searchGroundingEnabled: boolean, highThinkingEnabled: boolean): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    const session = localDB.sessions.find((s: any) => s.chatId === chatId);
    if (session) {
      session.searchGroundingEnabled = searchGroundingEnabled;
      session.highThinkingEnabled = highThinkingEnabled;
      session.updatedAt = new Date().toISOString();
      saveLocalDB(localDB);
    }
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ searchGroundingEnabled, highThinkingEnabled })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function updateChatSessionModel(chatId: string, model: string): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    const session = localDB.sessions.find((s: any) => s.chatId === chatId);
    if (session) {
      session.model = model;
      session.updatedAt = new Date().toISOString();
      saveLocalDB(localDB);
    }
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ model })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chats/${chatId}`);
  }
}

export async function deleteChatSession(chatId: string): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    localDB.sessions = localDB.sessions.filter((s: any) => s.chatId !== chatId);
    localDB.messages = localDB.messages.filter((m: any) => m.chatId !== chatId);
    saveLocalDB(localDB);
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}`, {
      method: "DELETE",
      headers
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `chats/${chatId}`);
  }
}

// Chat Messages CRUD (inside individual ChatSessions)
export async function saveChatMessage(msg: ChatMessage): Promise<void> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    localDB.messages.push({ ...msg, timestamp: msg.timestamp.toISOString() });
    saveLocalDB(localDB);
    return;
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${msg.chatId}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        messageId: msg.messageId,
        sender: msg.sender,
        text: msg.text,
        imageUrl: msg.imageUrl,
        isImageResult: msg.isImageResult,
        groundingSources: msg.groundingSources
      })
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${msg.chatId}/messages/${msg.messageId}`);
  }
}

export async function getChatMessages(chatId: string): Promise<ChatMessage[]> {
  if (isSandbox()) {
    const localDB = getLocalDB();
    const chatMsgs = localDB.messages.filter((m: any) => m.chatId === chatId);
    return chatMsgs.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()).map((m: any) => ({
      ...m,
      timestamp: new Date(m.timestamp)
    }));
  }
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/chats/${chatId}/messages`, { headers });
    if (!res.ok) {
      throw new Error(await res.text());
    }
    const data = await res.json();
    return data.map((m: any) => ({
      messageId: m.messageId,
      chatId: m.chatId,
      sender: m.sender as "user" | "assistant",
      text: m.text,
      timestamp: new Date(m.timestamp),
      imageUrl: m.imageUrl || undefined,
      isImageResult: !!m.isImageResult,
      groundingSources: m.groundingSources || undefined
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
    return [];
  }
}
