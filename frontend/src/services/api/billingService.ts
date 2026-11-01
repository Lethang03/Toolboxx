import { apiClient } from './client';

export interface PlanData {
  id: string;
  name: string;
  tier: 'free' | 'pro' | 'enterprise';
  price_monthly: string;
  price_yearly: string;
  max_projects: number;
  max_submissions_per_month: number;
  max_storage_bytes: number;
  max_members: number;
  features: string[];
}

export interface BillingOverview {
  plan: PlanData;
  current_tier: 'free' | 'pro' | 'enterprise';
  billing_cycle: 'monthly' | 'yearly';
  status: string;
  submissions_used: number;
  submissions_limit: number;
  storage_used_mb: number;
  storage_limit_mb: number;
  projects_used: number;
  projects_limit: number;
  members_used: number;
  members_limit: number;
  quota_alert_threshold: number;
  alert_config: any;
}

export interface InvoiceData {
  id: string;
  organization_id: string;
  amount: string;
  currency: string;
  status: string;
  description: string;
  invoice_pdf_url: string;
  created_at: string;
}

export const billingService = {
  async getPlans(): Promise<PlanData[]> {
    return apiClient.get<PlanData[]>('/billing/plans/');
  },

  async getOrganizationBilling(orgId: string): Promise<BillingOverview> {
    return apiClient.get<BillingOverview>(`/organizations/${orgId}/billing/`);
  },

  async upgradePlan(orgId: string, tier: 'free' | 'pro' | 'enterprise', billingCycle: 'monthly' | 'yearly' = 'monthly'): Promise<any> {
    return apiClient.post<any>(`/organizations/${orgId}/billing/upgrade/`, {
      tier,
      billing_cycle: billingCycle,
    });
  },

  async getInvoices(orgId: string): Promise<InvoiceData[]> {
    return apiClient.get<InvoiceData[]>(`/organizations/${orgId}/billing/invoices/`);
  },

  async saveAlertThreshold(orgId: string, thresholdPercent: number, alertEmail?: string): Promise<any> {
    return apiClient.post<any>(`/organizations/${orgId}/billing/alert-config/`, {
      threshold_percent: thresholdPercent,
      alert_email: alertEmail,
    });
  },
};
