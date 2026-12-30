import { Link, useParams } from 'react-router-dom';
import { ROUTES } from '../../../../router/routes';
import { useAppSelector } from '../../../../store/hooks';
import { useAdminPageHeader } from '../../hooks/useAdminPageHeader';
import { buildCompanyDetailsPath } from './companyDetails.data';

export const CompanyJobsPage = () => {
  const { companyId } = useParams<{ companyId: string }>();
  const company = useAppSelector((state) =>
    companyId
      ? (state.adminCompanies.companies.find((c) => c.id === companyId) ?? null)
      : null,
  );

  useAdminPageHeader({
    title: 'Company job listings',
    subtitle: company
      ? `Job listings posted by ${company.name}.`
      : 'Review company job listings.',
  });

  const backToDetails = companyId
    ? buildCompanyDetailsPath(companyId)
    : ROUTES.ADMIN_COMPANIES;

  return (
    <div className="space-y-6">
      <Link
        to={backToDetails}
        className="inline-flex text-xs font-semibold text-[#5b4bd6] hover:underline"
      >
        ← Back to company details
      </Link>

      <section className="rounded-2xl bg-[#ffffff] px-6 py-12 text-center shadow-sm">
        <p className="text-sm font-semibold text-[#101b35]">
          No job listings yet
        </p>
        <p className="mt-1 text-xs text-[#64748b]">
          Job listings will appear here once the Jobs Service is connected.
        </p>
      </section>
    </div>
  );
};

export default CompanyJobsPage;
