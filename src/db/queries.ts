import { eq, desc, asc } from "drizzle-orm";
import { db } from "./index.ts";
import { users, chats, messages } from "./schema.ts";

export async function upsertUserProfile(uid: string, name: string, email: string, photoUrl: string) {
  try {
    const result = await db.insert(users)
      .values({
        uid,
        name,
        email,
        photoUrl: photoUrl || "",
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          name,
          email,
          photoUrl: photoUrl || "",
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database query failed in upsertUserProfile:", error);
    throw new Error("Failed to save or update user profile.", { cause: error });
  }
}

export async function getUserChatSessions(userId: string) {
  try {
    return await db.select()
      .from(chats)
      .where(eq(chats.userId, userId))
      .orderBy(desc(chats.updatedAt));
  } catch (error) {
    console.error("Database query failed in getUserChatSessions:", error);
    throw new Error("Failed to retrieve chat sessions from database.", { cause: error });
  }
}

export async function createChatSession(session: {
  chatId: string;
  userId: string;
  title: string;
  folder?: string;
  model: string;
  searchGroundingEnabled: boolean;
  highThinkingEnabled: boolean;
}) {
  try {
    await db.insert(chats).values({
      chatId: session.chatId,
      userId: session.userId,
      title: session.title,
      folder: session.folder || "Uncategorized",
      model: session.model,
      searchGroundingEnabled: session.searchGroundingEnabled,
      highThinkingEnabled: session.highThinkingEnabled,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error("Database query failed in createChatSession:", error);
    throw new Error("Failed to create chat session in database.", { cause: error });
  }
}

export async function updateChatSessionTitle(chatId: string, title: string) {
  try {
    await db.update(chats)
      .set({ title, updatedAt: new Date() })
      .where(eq(chats.chatId, chatId));
  } catch (error) {
    console.error("Database query failed in updateChatSessionTitle:", error);
    throw new Error("Failed to update chat thread title.", { cause: error });
  }
}

export async function updateChatSessionFolder(chatId: string, folder: string) {
  try {
    await db.update(chats)
      .set({ folder, updatedAt: new Date() })
      .where(eq(chats.chatId, chatId));
  } catch (error) {
    console.error("Database query failed in updateChatSessionFolder:", error);
    throw new Error("Failed to update chat thread folder.", { cause: error });
  }
}

export async function updateChatSessionSettings(chatId: string, searchGroundingEnabled: boolean, highThinkingEnabled: boolean) {
  try {
    await db.update(chats)
      .set({ searchGroundingEnabled, highThinkingEnabled, updatedAt: new Date() })
      .where(eq(chats.chatId, chatId));
  } catch (error) {
    console.error("Database query failed in updateChatSessionSettings:", error);
    throw new Error("Failed to update chat thread settings.", { cause: error });
  }
}

export async function updateChatSessionModel(chatId: string, model: string) {
  try {
    await db.update(chats)
      .set({ model, updatedAt: new Date() })
      .where(eq(chats.chatId, chatId));
  } catch (error) {
    console.error("Database query failed in updateChatSessionModel:", error);
    throw new Error("Failed to update chat session model.", { cause: error });
  }
}

export async function deleteChatSession(chatId: string) {
  try {
    await db.delete(chats).where(eq(chats.chatId, chatId));
  } catch (error) {
    console.error("Database query failed in deleteChatSession:", error);
    throw new Error("Failed to delete chat session from database.", { cause: error });
  }
}

export async function getChatMessages(chatId: string) {
  try {
    return await db.select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(asc(messages.timestamp));
  } catch (error) {
    console.error("Database query failed in getChatMessages:", error);
    throw new Error("Failed to retrieve chat thread messages.", { cause: error });
  }
}

export async function saveChatMessage(msg: {
  messageId: string;
  chatId: string;
  sender: string;
  text: string;
  imageUrl?: string;
  isImageResult?: boolean;
  groundingSources?: string;
}) {
  try {
    await db.insert(messages).values({
      messageId: msg.messageId,
      chatId: msg.chatId,
      sender: msg.sender,
      text: msg.text,
      imageUrl: msg.imageUrl || null,
      isImageResult: !!msg.isImageResult,
      groundingSources: msg.groundingSources || null,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Database query failed in saveChatMessage:", error);
    throw new Error("Failed to record chat message in database.", { cause: error });
  }
}
