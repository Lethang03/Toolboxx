import { apiClient } from './client';

export interface IdpConfigData {
  id?: string;
  organization_id?: string;
  name: string;
  protocol: 'oidc' | 'saml2';
  entity_id: string;
  sso_login_url: string;
  x509_cert?: string;
  client_id?: string;
  client_secret?: string;
  allowed_domains: string[];
  default_role: string;
  is_enabled: boolean;
  jit_provisioning_enabled: boolean;
}

export const ssoService = {
  async getIdpConfig(orgId: string): Promise<IdpConfigData> {
    return apiClient.get<IdpConfigData>(`/organizations/${orgId}/sso/`);
  },

  async saveIdpConfig(orgId: string, data: Partial<IdpConfigData>): Promise<any> {
    return apiClient.put<any>(`/organizations/${orgId}/sso/`, data);
  },

  async initiateSso(domain: string, redirectUri?: string): Promise<{ authorization_url: string; state: string; nonce: string }> {
    return apiClient.post<any>('/sso/initiate/', {
      domain,
      redirect_uri: redirectUri,
    });
  },

  async callbackSso(params: { state: string; code?: string; code_verifier?: string; mock_claims?: any }): Promise<any> {
    return apiClient.post<any>('/sso/callback/', params);
  },
};
