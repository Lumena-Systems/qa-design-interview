import type { Credential } from './visit-type';

export interface Staff {
  id: string;
  lastName: string;
  firstName: string;
  displayName: string;
  credentials: Credential[];
  disciplines: string[];
  branch: string;
  color: string;
  active: boolean;
  phone?: string;
}
