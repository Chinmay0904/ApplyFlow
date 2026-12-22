import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import ApplicationForm from '../components/applications/ApplicationForm.jsx';
import { ArrowLeftIcon } from '../components/common/Icons.jsx';

export default function AddApplication() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const company = (searchParams.get('company') || '').trim();

  const handleSubmit = async (payload) => {
    const response = await applicationApi.create(payload);
    navigate(`/applications/${response.data._id}`, {
      replace: true,
      state: { message: 'Application created successfully' },
    });
  };

  return (
    <div className="page-stack">
      <Link to="/applications" className="back-link">
        <ArrowLeftIcon size={16} />
        Back to applications
      </Link>
      <div className="page-heading">
        <div>
          <h2>Add Application</h2>
          <p>Record a new internship or job application.</p>
        </div>
      </div>
      <div className="card form-card">
        <ApplicationForm
          key={company}
          initialValues={company ? { companyName: company } : undefined}
          onSubmit={handleSubmit}
          submitLabel="Add Application"
        />
      </div>
    </div>
  );
}
