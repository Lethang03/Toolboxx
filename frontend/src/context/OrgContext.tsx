import React, { createContext, useContext, useState, useEffect } from 'react';
import { Organization } from '../types';
import { orgService } from '../services';

interface OrgContextType {
  organizations: Organization[];
  currentOrg: Organization | null;
  setCurrentOrg: (org: Organization) => void;
  refreshOrgs: () => Promise<void>;
}

const OrgContext = createContext<OrgContextType | undefined>(undefined);

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null);

  const refreshOrgs = async () => {
    try {
      const list = await orgService.getOrganizations();
      setOrganizations(list || []);
      if (list && list.length > 0 && !currentOrg) {
        setCurrentOrg(list[0]);
      }
    } catch {
      setOrganizations([]);
    }
  };

  useEffect(() => {
    refreshOrgs();
  }, []);

  return (
    <OrgContext.Provider value={{ organizations, currentOrg, setCurrentOrg, refreshOrgs }}>
      {children}
    </OrgContext.Provider>
  );
};

export const useOrg = () => {
  const context = useContext(OrgContext);
  if (!context) throw new Error('useOrg must be used within OrgProvider');
  return context;
};

