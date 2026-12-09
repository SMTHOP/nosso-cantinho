export interface Couple {
  id: string;
  name: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  couple_id: string;
  display_name: string;
  created_at: string;
}
