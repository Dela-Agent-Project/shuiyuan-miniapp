export interface AuthState {
  connected: boolean;
  canWrite: boolean;
  boundAt: string | null;
  username: string | null;
  storage: 'windows-encrypted' | 'session';
  warning?: string;
  pending: AuthRequest | null;
}

export interface AuthRequest {
  mode: 'device' | 'manual';
  scopes: ('read' | 'write')[];
  url: string;
  userCode?: string;
  expiresAt: number;
  interval: number;
}
