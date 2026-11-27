/** Fields every locally stored record carries. */
export interface BaseRecord {
  id: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  sort_order: number;
}
