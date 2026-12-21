import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Notice from '../common/Notice.jsx';
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  SALARY_CURRENCIES,
  SALARY_PERIODS,
  WORK_MODES,
} from '../../utils/constants.js';
import {
  emptyApplicationForm,
  formValuesToPayload,
  validateApplicationForm,
} from '../../utils/validation.js';

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      {message}
    </p>
  );
}

export default function ApplicationForm({
  initialValues,
  onSubmit,
  submitLabel = 'Save Application',
  cancelTo = '/applications',
  cancelState,
}) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => ({ ...emptyApplicationForm(), ...initialValues }));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => {
      const next = { ...current, [name]: value };
      // A time only makes sense together with a follow-up date.
      if (name === 'followUpDate' && !value) next.followUpTime = '';
      return next;
    });
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');

    const validationErrors = validateApplicationForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(formValuesToPayload(values));
    } catch (error) {
      setServerError(error.message || 'Could not save the application. Please try again.');
      if (Array.isArray(error.fieldErrors) && error.fieldErrors.length > 0) {
        const mapped = {};
        for (const item of error.fieldErrors) {
          if (item.field && item.field !== 'body') mapped[item.field] = item.message;
        }
        if (Object.keys(mapped).length > 0) setErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="app-form" onSubmit={handleSubmit} noValidate>
      {serverError && <Notice type="error">{serverError}</Notice>}

      <div className="form-section">
        <h3 className="form-section-title">Company &amp; role</h3>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="companyName">
              Company name <span className="required">*</span>
            </label>
            <input
              id="companyName"
              name="companyName"
              type="text"
              value={values.companyName}
              onChange={handleChange}
              placeholder="e.g. Frigga Cloud Labs"
              className={errors.companyName ? 'has-error' : ''}
              aria-invalid={Boolean(errors.companyName)}
              autoComplete="organization"
            />
            <FieldError message={errors.companyName} />
          </div>

          <div className="form-field">
            <label htmlFor="jobRole">
              Job role <span className="required">*</span>
            </label>
            <input
              id="jobRole"
              name="jobRole"
              type="text"
              value={values.jobRole}
              onChange={handleChange}
              placeholder="e.g. Software Developer Intern"
              className={errors.jobRole ? 'has-error' : ''}
              aria-invalid={Boolean(errors.jobRole)}
              autoComplete="off"
            />
            <FieldError message={errors.jobRole} />
          </div>

          <div className="form-field">
            <label htmlFor="jobType">
              Job type <span className="required">*</span>
            </label>
            <select
              id="jobType"
              name="jobType"
              value={values.jobType}
              onChange={handleChange}
              className={errors.jobType ? 'has-error' : ''}
              aria-invalid={Boolean(errors.jobType)}
            >
              {JOB_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <FieldError message={errors.jobType} />
          </div>

          <div className="form-field">
            <label htmlFor="workMode">
              Work mode <span className="required">*</span>
            </label>
            <select
              id="workMode"
              name="workMode"
              value={values.workMode}
              onChange={handleChange}
              className={errors.workMode ? 'has-error' : ''}
              aria-invalid={Boolean(errors.workMode)}
            >
              {WORK_MODES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <FieldError message={errors.workMode} />
          </div>

          <div className="form-field">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              type="text"
              value={values.location}
              onChange={handleChange}
              placeholder="e.g. Pune, India"
              className={errors.location ? 'has-error' : ''}
              aria-invalid={Boolean(errors.location)}
            />
            <FieldError message={errors.location} />
          </div>

          <div className="form-field form-field-salary">
            <label htmlFor="salary">Salary or stipend</label>
            <div className="salary-row">
              <select
                id="salaryCurrency"
                name="salaryCurrency"
                value={values.salaryCurrency}
                onChange={handleChange}
                aria-label="Salary currency"
                className={errors.salaryCurrency ? 'has-error' : ''}
              >
                <option value="">Currency</option>
                {SALARY_CURRENCIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <input
                id="salary"
                name="salary"
                type="text"
                value={values.salary}
                onChange={handleChange}
                placeholder="e.g. 25,000"
                className={errors.salary ? 'has-error' : ''}
                aria-invalid={Boolean(errors.salary)}
              />
              <select
                id="salaryPeriod"
                name="salaryPeriod"
                value={values.salaryPeriod}
                onChange={handleChange}
                aria-label="Salary pay period"
                className={errors.salaryPeriod ? 'has-error' : ''}
              >
                <option value="">Pay period</option>
                {SALARY_PERIODS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <FieldError message={errors.salary} />
            <FieldError message={errors.salaryCurrency} />
            <FieldError message={errors.salaryPeriod} />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3 className="form-section-title">Dates &amp; status</h3>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="applicationDate">
              Application date <span className="required">*</span>
            </label>
            <input
              id="applicationDate"
              name="applicationDate"
              type="date"
              value={values.applicationDate}
              onChange={handleChange}
              className={errors.applicationDate ? 'has-error' : ''}
              aria-invalid={Boolean(errors.applicationDate)}
            />
            <FieldError message={errors.applicationDate} />
          </div>

          <div className="form-field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={values.status}
              onChange={handleChange}
              className={errors.status ? 'has-error' : ''}
              aria-invalid={Boolean(errors.status)}
            >
              {APPLICATION_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <FieldError message={errors.status} />
          </div>

          <div className="form-field">
            <label htmlFor="followUpDate">Follow-up date</label>
            <input
              id="followUpDate"
              name="followUpDate"
              type="date"
              value={values.followUpDate}
              onChange={handleChange}
              className={errors.followUpDate ? 'has-error' : ''}
              aria-invalid={Boolean(errors.followUpDate)}
            />
            <FieldError message={errors.followUpDate} />
            <p className="field-hint">Leave empty if no follow-up is needed yet.</p>
          </div>

          <div className="form-field">
            <label htmlFor="followUpTime">Follow-up time (optional)</label>
            <input
              id="followUpTime"
              name="followUpTime"
              type="time"
              value={values.followUpTime}
              onChange={handleChange}
              disabled={!values.followUpDate}
              className={errors.followUpTime ? 'has-error' : 'input-disabled-soft'}
              aria-invalid={Boolean(errors.followUpTime)}
            />
            <FieldError message={errors.followUpTime} />
            <p className="field-hint">
              {values.followUpDate
                ? 'For interviews and calendar reminders. Leave empty for an all-day follow-up.'
                : 'Add a follow-up date first.'}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="sourceUrl">Application source URL</label>
            <input
              id="sourceUrl"
              name="sourceUrl"
              type="url"
              value={values.sourceUrl}
              onChange={handleChange}
              placeholder="https://company.com/careers/role"
              className={errors.sourceUrl ? 'has-error' : ''}
              aria-invalid={Boolean(errors.sourceUrl)}
            />
            <FieldError message={errors.sourceUrl} />
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3 className="form-section-title">Details &amp; notes</h3>
        <div className="form-grid form-grid-single">
          <div className="form-field">
            <label htmlFor="jobDescription">Job description</label>
            <textarea
              id="jobDescription"
              name="jobDescription"
              rows={4}
              value={values.jobDescription}
              onChange={handleChange}
              placeholder="Paste or summarize the role description"
              className={errors.jobDescription ? 'has-error' : ''}
              aria-invalid={Boolean(errors.jobDescription)}
            />
            <FieldError message={errors.jobDescription} />
          </div>

          <div className="form-field">
            <label htmlFor="notes">Personal notes</label>
            <textarea
              id="notes"
              name="notes"
              rows={4}
              value={values.notes}
              onChange={handleChange}
              placeholder="Recruiter name, interview rounds, reminders..."
              className={errors.notes ? 'has-error' : ''}
              aria-invalid={Boolean(errors.notes)}
            />
            <FieldError message={errors.notes} />
          </div>
        </div>
      </div>

      <div className="form-sticky-bar">
        <Link to="/applications" className="text-link form-back-link">
          Back to applications
        </Link>
        <div className="form-sticky-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate(cancelTo, cancelState ? { state: cancelState } : undefined)}
            disabled={submitting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            {submitting ? 'Saving...' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
