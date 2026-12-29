export interface Couple {
  id: string;
  name: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  couple_id: string;
  display_name: string;
  /** Escolhas do avatar (use parseAvatar antes de desenhar). */
  avatar?: unknown;
  created_at: string;
}
