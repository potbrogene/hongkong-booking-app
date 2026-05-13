export interface SalesRecord {
  lead_name: string;
  email: string;
  facebook_profile: string;
  sales_call_date: string | null;
  sales_closer: string | null;
  date_paid: string | null;
  amount_paid: number;
  payment_screenshot: string[];
  payment_link_used: string;
  cluster_name: string;
  cluster_id: string;
  payment_status: 'PAID' | 'PENDING' | 'FAILED' | string;
  payment_option_used: string[];
  account_status: 'ACTIVATED' | 'PENDING' | 'DEACTIVATED' | string;
  package_avail: string | null;
}

export type UserType = 'internal' | 'external' | 'admin';

export interface UserProfile {
  id: string;
  email: string | null;
  user_type: UserType;
  created_at: string;
}

export interface ApiResponse {
  status: boolean;
  code: number;
  message: string;
  data: SalesRecord[];
}
