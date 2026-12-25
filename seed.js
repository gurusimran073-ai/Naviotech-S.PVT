const { db, ensureDefaultCategories } = require('./db');
const { hashPasswordSync } = require('./security');
const { formatLocalDate } = require('./utils/tasks');

function addDays(baseDate, offsetDays) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return formatLocalDate(d);
}

function isoAtOffset(baseDate, offsetDays, hour = 14) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays, hour, 30, 0);
  return d.toISOString();
}

function sqlDateAtOffset(baseDate, offsetDays, hour = 10) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays, hour, 0, 0);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function seedDemoData({ reset = false } = {}) {
  const demoEmail = 'demo@taskflow.app';
  let demoUser = db.prepare('SELECT * FROM users WHERE email = ?').get(demoEmail);

  if (!demoUser) {
    const hash = hashPasswordSync('Demo@1234');
    const result = db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role_title, bio, theme, notify_in_app, reminder_days)
         VALUES (?, ?, ?, ?, ?, 'light', 1, 3)`
      )
      .run(
        'Aarav Sharma',
        demoEmail,
        hash,
        'Software Engineering Intern',
        'Building full-stack SaaS apps and managing sprint deliverables.'
      );
    demoUser = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid));
  }

  ensureDefaultCategories(demoUser.id);

  const existingCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM tasks WHERE user_id = ?')
    .get(demoUser.id).cnt;

  if (existingCount > 0 && !reset) {
    return { user: demoUser, seeded: false, taskCount: existingCount };
  }

  if (reset) {
    db.prepare('DELETE FROM tasks WHERE user_id = ?').run(demoUser.id);
  }

  const now = new Date();
  const sampleTasks = [
    // Overdue tasks (2)
    {
      title: 'Submit API security checklist to mentor',
      description: 'Review password hashing, JWT expiry, input validation, and CORS configuration notes before sending.',
      category: 'Work',
      priority: 'Urgent',
      status: 'In Progress',
      start_offset: -5,
      due_offset: -2,
      due_time: '17:00',
      created_offset: -6,
    },
    {
      title: 'Update SQLite schema ER diagram',
      description: 'Add foreign key cardinality labels and index annotations for the internship project report.',
      category: 'Projects',
      priority: 'High',
      status: 'Pending',
      start_offset: -4,
      due_offset: -1,
      due_time: '18:30',
      created_offset: -5,
    },

    // Due today (2)
    {
      title: 'Finalize dashboard responsive layout QA',
      description: 'Verify KPI cards, sidebar drawer, and Recharts sizing across desktop (1440px), tablet (768px), and mobile (390px).',
      category: 'Projects',
      priority: 'Urgent',
      status: 'In Progress',
      start_offset: -2,
      due_offset: 0,
      due_time: '22:30',
      created_offset: -3,
    },
    {
      title: 'Weekly sprint sync with engineering team',
      description: 'Demo completed calendar view, deadline grouping, and dark mode toggle during Friday stand-up.',
      category: 'Work',
      priority: 'High',
      status: 'Pending',
      start_offset: -1,
      due_offset: 0,
      due_time: '23:00',
      created_offset: -2,
    },

    // Approaching deadlines (next 1-3 days)
    {
      title: 'Prepare PowerPoint slides for final review',
      description: 'Include system architecture diagram, database design table, live screenshots, and QA test matrix.',
      category: 'Education',
      priority: 'High',
      status: 'In Progress',
      start_offset: -1,
      due_offset: 1,
      due_time: '16:00',
      created_offset: -2,
    },
    {
      title: 'Proofread 15-page project documentation',
      description: 'Check table of contents numbering, cover placeholders, margins, and PDF pagination output.',
      category: 'Education',
      priority: 'Medium',
      status: 'Pending',
      start_offset: 0,
      due_offset: 2,
      due_time: '20:00',
      created_offset: -1,
    },
    {
      title: 'Backup laptop workspace to cloud drive',
      description: 'Archive source code zip, database snapshot, presentation deck, and final exported PDFs.',
      category: 'Personal',
      priority: 'Low',
      status: 'Pending',
      start_offset: 0,
      due_offset: 3,
      due_time: '19:00',
      created_offset: 0,
    },

    // Upcoming later (next 4-14 days)
    {
      title: 'Refactor analytics tooltip formatting',
      description: 'Ensure crisp contrast in dark mode and human-readable percentage labels across all bar charts.',
      category: 'Projects',
      priority: 'Medium',
      status: 'Pending',
      start_offset: 2,
      due_offset: 5,
      due_time: '17:00',
      created_offset: -1,
    },
    {
      title: 'Study React performance optimization notes',
      description: 'Review useMemo, useCallback, and virtualization patterns for large task tables.',
      category: 'Education',
      priority: 'Low',
      status: 'Pending',
      start_offset: 1,
      due_offset: 7,
      due_time: '21:00',
      created_offset: -3,
    },
    {
      title: 'Plan Q1 personal learning roadmap',
      description: 'Outline goals for TypeScript, PostgreSQL indexing, Docker containers, and CI/CD pipelines.',
      category: 'Personal',
      priority: 'Medium',
      status: 'Pending',
      start_offset: 3,
      due_offset: 9,
      due_time: '18:00',
      created_offset: -2,
    },
    {
      title: 'Renew domain and SSL notes for portfolio',
      description: 'Verify DNS records and deployment pipeline credentials for hosting the showcase app.',
      category: 'Other',
      priority: 'Low',
      status: 'Pending',
      start_offset: 4,
      due_offset: 12,
      due_time: '12:00',
      created_offset: -4,
    },
    {
      title: 'Draft post-internship retrospective summary',
      description: 'Document key lessons learned, bug fixes, and architectural trade-offs for portfolio write-up.',
      category: 'Work',
      priority: 'Medium',
      status: 'In Progress',
      start_offset: 0,
      due_offset: 6,
      due_time: '15:00',
      created_offset: -2,
    },

    // Completed tasks (spread across the last 7 days for rich weekly analytics!)
    {
      title: 'Initialize React + Vite + Tailwind project',
      description: 'Configured Tailwind CSS theme tokens, Inter typography, Lucide icons, and Vite API proxy.',
      category: 'Projects',
      priority: 'High',
      status: 'Completed',
      start_offset: -7,
      due_offset: -6,
      due_time: '18:00',
      created_offset: -6,
      completed_offset: -6,
    },
    {
      title: 'Design SQLite schema and indexes',
      description: 'Created users, categories, and tasks tables with foreign keys, WAL mode, and query indexes.',
      category: 'Projects',
      priority: 'High',
      status: 'Completed',
      start_offset: -6,
      due_offset: -5,
      due_time: '17:00',
      created_offset: -5,
      completed_offset: -5,
    },
    {
      title: 'Implement scrypt password hashing & JWT auth',
      description: 'Built register, login, profile, password update, and token verification middleware with Node crypto.',
      category: 'Work',
      priority: 'Urgent',
      status: 'Completed',
      start_offset: -5,
      due_offset: -4,
      due_time: '20:00',
      created_offset: -4,
      completed_offset: -4,
    },
    {
      title: 'Build Task CRUD and filtering REST endpoints',
      description: 'Added search, priority/status/category filters, sorting, and CSV/JSON export endpoints.',
      category: 'Work',
      priority: 'High',
      status: 'Completed',
      start_offset: -4,
      due_offset: -3,
      due_time: '19:00',
      created_offset: -3,
      completed_offset: -3,
    },
    {
      title: 'Complete REST API testing seminar slides',
      description: 'Presented Postman/cURL automated status code checks and payload validation patterns.',
      category: 'Education',
      priority: 'Medium',
      status: 'Completed',
      start_offset: -3,
      due_offset: -2,
      due_time: '14:00',
      created_offset: -3,
      completed_offset: -2,
    },
    {
      title: 'Organize internship reference papers',
      description: 'Bookmarked official MDN, React, Express, and SQLite documentation links for bibliography.',
      category: 'Education',
      priority: 'Low',
      status: 'Completed',
      start_offset: -2,
      due_offset: -1,
      due_time: '16:00',
      created_offset: -2,
      completed_offset: -1,
    },
    {
      title: 'Verify dark mode color contrast ratios',
      description: 'Checked slate/indigo surface elevation tokens and priority badge readability across themes.',
      category: 'Personal',
      priority: 'Medium',
      status: 'Completed',
      start_offset: -1,
      due_offset: 0,
      due_time: '15:00',
      created_offset: -1,
      completed_offset: 0,
    },
    {
      title: 'Set up workspace directory structure',
      description: 'Prepared dedicated folders for web app source, presentation deck, documentation, screenshots, and QA.',
      category: 'Other',
      priority: 'Medium',
      status: 'Completed',
      start_offset: -1,
      due_offset: 0,
      due_time: '11:00',
      created_offset: -1,
      completed_offset: 0,
    },
  ];

  const insert = db.prepare(`
    INSERT INTO tasks
      (user_id, title, description, category, priority, status, start_date, due_date, due_time, completed_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of sampleTasks) {
    const startDate = addDays(now, t.start_offset);
    const dueDate = addDays(now, t.due_offset);
    const createdAt = sqlDateAtOffset(now, t.created_offset, 9);
    const completedAt = t.status === 'Completed' ? isoAtOffset(now, t.completed_offset ?? t.due_offset, 16) : null;
    const updatedAt = completedAt ? completedAt.replace('T', ' ').slice(0, 19) : createdAt;

    insert.run(
      demoUser.id,
      t.title,
      t.description,
      t.category,
      t.priority,
      t.status,
      startDate,
      dueDate,
      t.due_time,
      completedAt,
      createdAt,
      updatedAt
    );
  }

  return { user: demoUser, seeded: true, taskCount: sampleTasks.length };
}

if (require.main === module) {
  const forceReset = process.argv.includes('--reset');
  const res = seedDemoData({ reset: forceReset });
  console.log(
    res.seeded
      ? `Seeded demo account (demo@taskflow.app / Demo@1234) with ${res.taskCount} tasks.`
      : `Demo account already has ${res.taskCount} tasks. Use --reset to recreate sample tasks.`
  );
}

module.exports = { seedDemoData };

