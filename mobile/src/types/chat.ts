export interface PeerContact {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  city: string | null;
  family_relation: string | null;
  verification_status: string;
}

export interface SharedContactConversation {
  id: string;
  peer_id: string;
  peer_name: string;
  peer_mobile: string;
  peer_email: string | null;
  peer_city: string | null;
  peer_family_relation: string | null;
  peer_verified: "Verified" | "Pending" | "Not Submitted" | string;
  created_at?: string;
}

export interface ContactExchangeResponse {
  conversation: Record<string, unknown>;
  peer: PeerContact | null;
  readOnly: boolean;
}