import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import applicationApi from '../api/applicationApi.js';
import ApplicationForm from '../components/applications/ApplicationForm.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { ArrowLeftIcon } from '../components/common/Icons.jsx';
import { applicationToFormValues } from '../utils/validation.js';

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const listSearch = location.state?.listSearch || '';
  const detailState = listSearch ? { listSearch } : undefined;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await applicationApi.getById(id);
      setApplication(data);
    } catch (err) {
      setError(err.message || 'Could not load the application.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (payload) => {
    await applicationApi.update(id, payload);
    navigate(`/applications/${id}`, {
      replace: true,
      state: { message: 'Application updated successfully', listSearch },
    });
  };

  if (loading) return <LoadingState label="Loading application..." />;

  if (error || !application) {
    return (
      <div className="page-stack">
        <Link to={`/applications${listSearch}`} className="back-link">
          <ArrowLeftIcon size={16} />
          Back to applications
        </Link>
        <ErrorState message={error || 'Application not found.'} onRetry={load} />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <Link to={`/applications/${id}`} state={detailState} className="back-link">
        <ArrowLeftIcon size={16} />
        Back to application details
      </Link>
      <div className="page-heading">
        <div>
          <h2>Edit Application</h2>
          <p>
            Update {application.companyName} &middot; {application.jobRole}
          </p>
        </div>
      </div>
      <div className="card form-card">
        <ApplicationForm
          initialValues={applicationToFormValues(application)}
          onSubmit={handleSubmit}
          submitLabel="Save Changes"
          cancelTo={`/applications/${id}`}
          cancelState={detailState}
        />
      </div>
    </div>
  );
}
