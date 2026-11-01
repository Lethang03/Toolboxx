import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Organization } from '../types';
import { orgService } from '../services';
import { useAuth } from './AuthContext';

interface OrgContextType {
  organizations: Organization[];
  currentOrg: Organization | null;
  isLoading: boolean;
  error: string | null;
  setCurrentOrg: (org: Organization | null) => void;
  refreshOrgs: () => Promise<void>;
}

const OrgContext = createContext<OrgContextType | undefined>(undefined);

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshOrgs = useCallback(async () => {
    if (!isAuthenticated) {
      setOrganizations([]);
      setCurrentOrg(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const list = await orgService.getOrganizations();
      const orgList = list || [];
      setOrganizations(orgList);

      if (orgList.length > 0) {
        const savedOrgId = localStorage.getItem('munashi_current_org_id');
        const found = savedOrgId ? orgList.find(o => String(o.id) === String(savedOrgId)) : null;
        const targetOrg = found || orgList[0];
        setCurrentOrg(targetOrg);
        localStorage.setItem('munashi_current_org_id', String(targetOrg.id));
      } else {
        setCurrentOrg(null);
        localStorage.removeItem('munashi_current_org_id');
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách tổ chức');
      setOrganizations([]);
      setCurrentOrg(null);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshOrgs();
  }, [refreshOrgs, user?.id]);

  const handleSetCurrentOrg = (org: Organization | null) => {
    setCurrentOrg(org);
    if (org) {
      localStorage.setItem('munashi_current_org_id', String(org.id));
    } else {
      localStorage.removeItem('munashi_current_org_id');
    }
  };

  return (
    <OrgContext.Provider
      value={{
        organizations,
        currentOrg,
        isLoading,
        error,
        setCurrentOrg: handleSetCurrentOrg,
        refreshOrgs,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
};

export const useOrg = () => {
  const context = useContext(OrgContext);
  if (!context) throw new Error('useOrg must be used within OrgProvider');
  return context;
};
