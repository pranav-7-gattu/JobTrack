export const VALID_STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidUUID(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

function isValidCalendarDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateRegisterInput(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length < 2 || name.length > 100) {
    errors.name = 'Full name must be between 2 and 100 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(email) || email.length > 255) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (password.length > 128) {
    errors.password = 'Password must not exceed 128 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, password },
  };
}

export function validateLoginInput(body = {}) {
  const errors = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}

export function validateApplicationInput(body = {}) {
  const errors = {};
  const company_name =
    typeof body.company_name === 'string' ? body.company_name.trim() : '';
  const job_role = typeof body.job_role === 'string' ? body.job_role.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const salary = typeof body.salary === 'string' ? body.salary.trim() : '';
  const application_date =
    typeof body.application_date === 'string' ? body.application_date.trim() : '';
  const job_status =
    typeof body.job_status === 'string' ? body.job_status.trim() : '';

  if (!company_name) {
    errors.company_name = 'Company name is required.';
  } else if (company_name.length > 150) {
    errors.company_name = 'Company name must not exceed 150 characters.';
  }

  if (!job_role) {
    errors.job_role = 'Job role is required.';
  } else if (job_role.length > 150) {
    errors.job_role = 'Job role must not exceed 150 characters.';
  }

  if (!location) {
    errors.location = 'Location is required.';
  } else if (location.length > 150) {
    errors.location = 'Location must not exceed 150 characters.';
  }

  if (salary.length > 100) {
    errors.salary = 'Salary must not exceed 100 characters.';
  }

  if (!application_date) {
    errors.application_date = 'Application date is required.';
  } else if (!isValidCalendarDate(application_date)) {
    errors.application_date = 'Application date must be a valid YYYY-MM-DD date.';
  }

  if (!job_status) {
    errors.job_status = 'Job status is required.';
  } else if (!VALID_STATUSES.includes(job_status)) {
    errors.job_status = `Job status must be one of: ${VALID_STATUSES.join(', ')}.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      company_name,
      job_role,
      location,
      salary,
      application_date,
      job_status,
    },
  };
}
