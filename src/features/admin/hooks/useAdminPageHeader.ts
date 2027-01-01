import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

export interface AdminPageHeader {
  title?: string;
  subtitle?: string;
  searchPlaceholder?: string;
}

export interface AdminOutletContext {
  setPageHeader: (header: AdminPageHeader) => void;
  searchQuery?: string;
}

/**
 * Call inside any page rendered under AdminLayout to configure the navbar.
 */
export const useAdminPageHeader = ({
  title,
  subtitle,
  searchPlaceholder,
}: AdminPageHeader) => {
  const context = useOutletContext<AdminOutletContext | null>();
  const setPageHeader = context?.setPageHeader;

  useEffect(() => {
    if (!setPageHeader) {
      return undefined;
    }

    setPageHeader({ title, subtitle, searchPlaceholder });
    return () => {
      setPageHeader({});
    };
  }, [setPageHeader, title, subtitle, searchPlaceholder]);
};
