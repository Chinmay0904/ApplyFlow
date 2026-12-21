import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  SALARY_CURRENCIES,
  SALARY_PERIODS,
  WORK_MODES,
} from './constants.js';
import { isValidDateOnly, todayUTC } from './dateUtils.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateLoginForm(values) {
  const errors = {};
  if (!values.email?.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Please provide a valid email address';
  }
  if (!values.password) {
    errors.password = 'Password is required';
  }
  return errors;
}

export function validateRegisterForm(values) {
  const errors = {};
  if (!values.name?.trim()) {
    errors.name = 'Name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }

  if (!values.email?.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Please provide a valid email address';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export function emptyApplicationForm() {
  return {
    companyName: '',
    jobRole: '',
    jobType: 'Internship',
    workMode: 'Remote',
    location: '',
    salary: '',
    salaryCurrency: 'INR',
    salaryPeriod: '',
    applicationDate: todayUTC(),
    status: 'Applied',
    followUpDate: '',
    followUpTime: '',
    sourceUrl: '',
    jobDescription: '',
    notes: '',
  };
}

/**
 * Client-side validation for the Add/Edit form. The backend validates again.
 */
export function validateApplicationForm(values) {
  const errors = {};

  if (!values.companyName?.trim()) {
    errors.companyName = 'Company name is required';
  } else if (values.companyName.trim().length > 120) {
    errors.companyName = 'Company name must be at most 120 characters';
  }

  if (!values.jobRole?.trim()) {
    errors.jobRole = 'Job role is required';
  } else if (values.jobRole.trim().length > 120) {
    errors.jobRole = 'Job role must be at most 120 characters';
  }

  if (!JOB_TYPES.includes(values.jobType)) {
    errors.jobType = 'Select a valid job type';
  }

  if (!WORK_MODES.includes(values.workMode)) {
    errors.workMode = 'Select a valid work mode';
  }

  if (!values.applicationDate) {
    errors.applicationDate = 'Application date is required';
  } else if (!isValidDateOnly(values.applicationDate)) {
    errors.applicationDate = 'Application date must be a valid date (YYYY-MM-DD)';
  }

  if (values.status && !APPLICATION_STATUSES.includes(values.status)) {
    errors.status = 'Select a valid status';
  }

  if (values.followUpDate && !isValidDateOnly(values.followUpDate)) {
    errors.followUpDate = 'Follow-up date must be a valid date (YYYY-MM-DD)';
  }

  if (values.followUpTime) {
    if (!values.followUpDate) {
      errors.followUpTime = 'Add a follow-up date before adding a follow-up time';
    } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(values.followUpTime)) {
      errors.followUpTime = 'Follow-up time must be a valid time (HH:mm)';
    }
  }

  if (values.sourceUrl?.trim() && !isValidHttpUrl(values.sourceUrl.trim())) {
    errors.sourceUrl = 'Source URL must be a valid http:// or https:// link';
  }

  if (values.salary && values.salary.trim().length > 100) {
    errors.salary = 'Salary must be at most 100 characters';
  }

  if (
    values.salaryCurrency &&
    !SALARY_CURRENCIES.some((option) => option.value === values.salaryCurrency)
  ) {
    errors.salaryCurrency = 'Select a valid currency';
  }

  if (values.salaryPeriod && !SALARY_PERIODS.some((option) => option.value === values.salaryPeriod)) {
    errors.salaryPeriod = 'Select a valid pay period';
  }

  if (values.location && values.location.trim().length > 120) {
    errors.location = 'Location must be at most 120 characters';
  }

  if (values.notes && values.notes.trim().length > 5000) {
    errors.notes = 'Notes must be at most 5000 characters';
  }

  if (values.jobDescription && values.jobDescription.trim().length > 5000) {
    errors.jobDescription = 'Job description must be at most 5000 characters';
  }

  return errors;
}

/** Convert API application object to form values (YYYY-MM-DD strings). */
export function applicationToFormValues(application) {
  const base = emptyApplicationForm();
  if (!application) return base;
  return {
    ...base,
    companyName: application.companyName || '',
    jobRole: application.jobRole || '',
    jobType: application.jobType || base.jobType,
    workMode: application.workMode || base.workMode,
    location: application.location || '',
    salary: application.salary || '',
    salaryCurrency: application.salaryCurrency || base.salaryCurrency,
    salaryPeriod: application.salaryPeriod || '',
    applicationDate: application.applicationDate ? application.applicationDate.slice(0, 10) : base.applicationDate,
    status: application.status || base.status,
    followUpDate: application.followUpDate ? application.followUpDate.slice(0, 10) : '',
    followUpTime: application.followUpTime || '',
    sourceUrl: application.sourceUrl || '',
    jobDescription: application.jobDescription || '',
    notes: application.notes || '',
  };
}

/** Convert form values to the API payload. */
export function formValuesToPayload(values) {
  return {
    companyName: values.companyName.trim(),
    jobRole: values.jobRole.trim(),
    jobType: values.jobType,
    workMode: values.workMode,
    location: values.location.trim(),
    salary: values.salary.trim(),
    salaryCurrency: values.salary.trim() ? values.salaryCurrency || '' : '',
    salaryPeriod: values.salary.trim() ? values.salaryPeriod || '' : '',
    applicationDate: values.applicationDate,
    status: values.status,
    followUpDate: values.followUpDate || null,
    followUpTime: values.followUpDate && values.followUpTime ? values.followUpTime : null,
    sourceUrl: values.sourceUrl.trim(),
    jobDescription: values.jobDescription.trim(),
    notes: values.notes.trim(),
  };
}
