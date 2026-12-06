// Response types from the backend decision engine

export type Decision = 'ALLOW' | 'WARN' | 'REFLECT';
export type Persona = 'senior' | 'aspirant';
export type Category = 'food' | 'transport' | 'shopping' | 'entertainment' | 'utilities' | 'health' | 'other';

// Request to the /simulate endpoint
export interface SimulateRequest {
  amount: number;
  category: Category;
  persona: Persona;
  daily_spend_count: number;
  monthly_micro_spend_total: number;
  monthly_income: number;
  hourly_income: number;
  goal_active: boolean;
}

// Response from the /simulate endpoint
export interface SimulateResponse {
  decision: Decision;
  reasons: string[];
  // Optional extended fields from backend
  gold_equivalent?: number;
  work_hours?: number;
}

// Authentication response
export interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Decision log entry for history display
export interface DecisionLogEntry {
  id: string;
  amount: number;
  category: Category;
  decision: Decision;
  created_at: string;
  reasons?: string[];
}
