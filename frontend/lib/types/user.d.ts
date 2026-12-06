// User and session interfaces

export interface User {
  id: string;
  email?: string;
  name?: string;
  persona_preference?: 'senior' | 'aspirant';
  created_at?: string;
}

export interface Session {
  user: User | null;
  access_token: string | null;
  is_authenticated: boolean;
  is_demo_mode: boolean;
}

export interface AuthState {
  session: Session;
  isLoading: boolean;
  error: string | null;
}
