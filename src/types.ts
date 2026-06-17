export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  photoURL: string;
  createdAt: any; // Firestore Timestamp or Date
}

export interface ChatSession {
  chatId: string;
  userId: string;
  title: string;
  folder?: string;
  createdAt: any;
  updatedAt: any;
  model: string;
  searchGroundingEnabled: boolean;
  highThinkingEnabled: boolean;
}

export interface ChatMessage {
  messageId: string;
  chatId: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: any;
  imageUrl?: string;
  isImageResult?: boolean;
  groundingSources?: string; // Serialized string of search links or sources
}

export interface GroundingSourceItem {
  title: string;
  uri: string;
}

export interface ImageGeneratorOptions {
  prompt: string;
  aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
  imageSize: "512px" | "1K" | "2K" | "4K";
}
