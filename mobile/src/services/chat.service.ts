import { mobileRequest } from "./api";

export interface PeerContact {
  id: string;
  name: string;
  mobile: string;
  form_mobile?: string | null;
  parent_mobile?: string | null;
  email: string | null;
  city: string | null;
  family_relation: string | null;
  verification_status: string;
}

export interface ContactExchangeMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export const chatService = {
  getConversations: () =>
    mobileRequest<{
      conversations: Array<Record<string, unknown>>;
      readOnly: boolean;
    }>("/chat/conversations"),

  getMessages: (conversationId: string) =>
    mobileRequest<{
      conversation: Record<string, unknown>;
      peer: PeerContact | null;
      messages: ContactExchangeMessage[];
      readOnly: boolean;
    }>(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`),
};