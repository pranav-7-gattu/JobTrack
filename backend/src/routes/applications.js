import express from 'express';
import { query } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import {
  VALID_STATUSES,
  isValidUUID,
  validateApplicationInput,
} from '../utils/validation.js';

const router = express.Router();

const APPLICATION_SELECT = `
  id,
  user_id,
  company_name,
  job_role,
  location,
  salary,
  TO_CHAR(application_date, 'YYYY-MM-DD') AS application_date,
  job_status,
  created_at,
  updated_at
`;

const ALLOWED_SORT_COLUMNS = {
  application_date: 'application_date',
  company_name: 'LOWER(company_name)',
  job_role: 'LOWER(job_role)',
  created_at: 'created_at',
  job_status: 'job_status',
};

router.use(authenticate);

// GET /api/applications/stats
router.get('/stats', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT
         COUNT(*)::int AS total,
         COALESCE(SUM(CASE WHEN job_status = 'Applied' THEN 1 ELSE 0 END), 0)::int AS applied,
         COALESCE(SUM(CASE WHEN job_status = 'Interview' THEN 1 ELSE 0 END), 0)::int AS interviews,
         COALESCE(SUM(CASE WHEN job_status = 'Offer' THEN 1 ELSE 0 END), 0)::int AS offers,
         COALESCE(SUM(CASE WHEN job_status = 'Rejected' THEN 1 ELSE 0 END), 0)::int AS rejections
       FROM job_applications
       WHERE user_id = $1`,
      [req.user.id]
    );

    return res.status(200).json({
      stats: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/applications
router.get('/', async (req, res, next) => {
  try {
    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const sortByParam =
      typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : '';
    const sortOrderParam =
      typeof req.query.sortOrder === 'string'
        ? req.query.sortOrder.trim().toUpperCase()
        : 'DESC';

    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    if (status && status !== 'All') {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `Invalid status filter. Must be one of: All, ${VALID_STATUSES.join(', ')}.`,
        });
      }
      params.push(status);
      conditions.push(`job_status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(company_name ILIKE $${idx} OR job_role ILIKE $${idx} OR location ILIKE $${idx})`
      );
    }

    const sortColumn =
      ALLOWED_SORT_COLUMNS[sortByParam] || ALLOWED_SORT_COLUMNS.application_date;
    const sortOrder = sortOrderParam === 'ASC' ? 'ASC' : 'DESC';

    const sql = `
      SELECT ${APPLICATION_SELECT}
      FROM job_applications
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${sortColumn} ${sortOrder}, created_at DESC
    `;

    const result = await query(sql, params);

    return res.status(200).json({
      applications: result.rows,
      count: result.rows.length,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/applications/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidUUID(id)) {
      return res.status(400).json({ message: 'Invalid application ID format.' });
    }

    const result = await query(
      `SELECT ${APPLICATION_SELECT}
       FROM job_applications
       WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Job application not found.' });
    }

    return res.status(200).json({ application: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

// POST /api/applications
router.post('/', async (req, res, next) => {
  try {
    const { isValid, errors, data } = validateApplicationInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        message: Object.values(errors)[0],
        errors,
      });
    }

    const result = await query(
      `INSERT INTO job_applications (
         user_id,
         company_name,
         job_role,
         location,
         salary,
         application_date,
         job_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${APPLICATION_SELECT}`,
      [
        req.user.id,
        data.company_name,
        data.job_role,
        data.location,
        data.salary,
        data.application_date,
        data.job_status,
      ]
    );

    return res.status(201).json({
      message: 'Job application added successfully.',
      application: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/applications/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidUUID(id)) {
      return res.status(400).json({ message: 'Invalid application ID format.' });
    }

    const { isValid, errors, data } = validateApplicationInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        message: Object.values(errors)[0],
        errors,
      });
    }

    const result = await query(
      `UPDATE job_applications
       SET
         company_name = $1,
         job_role = $2,
         location = $3,
         salary = $4,
         application_date = $5,
         job_status = $6,
         updated_at = NOW()
       WHERE id = $7 AND user_id = $8
       RETURNING ${APPLICATION_SELECT}`,
      [
        data.company_name,
        data.job_role,
        data.location,
        data.salary,
        data.application_date,
        data.job_status,
        id,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Job application not found.' });
    }

    return res.status(200).json({
      message: 'Job application updated successfully.',
      application: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/applications/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidUUID(id)) {
      return res.status(400).json({ message: 'Invalid application ID format.' });
    }

    const result = await query(
      `DELETE FROM job_applications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Job application not found.' });
    }

    return res.status(200).json({
      message: 'Job application deleted successfully.',
      id: result.rows[0].id,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
