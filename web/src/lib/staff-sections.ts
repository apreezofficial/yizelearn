export type StaffArea = 'instructor' | 'admin';
export type StaffSection = {
  title: string;
  description: string;
  endpoint: string;
  columns: {label: string; path: string}[];
  detail?: string;
  idPath?: string;
  create?: 'course' | 'invitation' | 'category';
  /** Buttons for a record: on its detail page, or in the row when there is no detail page. */
  actions?: 'refund' | 'privacy' | 'user' | 'certificate' | 'invitation' | 'category' | 'payment';
};
export const staffSections: Record<StaffArea, Record<string, StaffSection>> = {
  instructor: {
    courses: {
      title: 'My courses',
      description: 'Your courses, from first draft to published learning.',
      endpoint: '/instructor/courses',
      columns: [
        {label: 'Course', path: 'title'},
        {label: 'Status', path: 'status'},
        {label: 'Lessons', path: 'lessonCount'},
        {label: 'Learners', path: 'learnersCount'},
      ],
      detail: '/instructor/courses',
      create: 'course',
    },
    students: {
      title: 'Learners',
      description: 'Follow the people learning in your courses.',
      endpoint: '/instructor/students',
      columns: [
        {label: 'Learner', path: 'learner.fullName'},
        {label: 'Course', path: 'course.title'},
        {label: 'Progress', path: 'progressPct'},
        {label: 'Status', path: 'status'},
      ],
    },
    submissions: {
      title: 'Grading queue',
      description: 'Review submitted work and give useful feedback.',
      endpoint: '/instructor/submissions',
      columns: [
        {label: 'Learner', path: 'learner.fullName'},
        {label: 'Assignment', path: 'title'},
        {label: 'Status', path: 'status'},
        {label: 'Submitted', path: 'submittedAt'},
      ],
      detail: '/instructor/submissions',
    },
    'live-sessions': {
      title: 'Live classes',
      description: 'Your scheduled sessions and learner attendance.',
      endpoint: '/instructor/live-sessions',
      columns: [
        {label: 'Session', path: 'title'},
        {label: 'Provider', path: 'provider'},
        {label: 'Starts', path: 'startsAt'},
        {label: 'Status', path: 'status'},
      ],
      detail: '/instructor/live-sessions',
    },
    discussions: {
      title: 'Discussions',
      description: 'Questions and conversations from your courses.',
      endpoint: '/instructor/discussions',
      columns: [
        {label: 'Question', path: 'title'},
        {label: 'Lesson', path: 'lessonTitle'},
        {label: 'Replies', path: 'replyCount'},
        {label: 'Asked', path: 'createdAt'},
      ],
      detail: '/instructor/discussions',
    },
    announcements: {
      title: 'Announcements',
      description: 'Messages you have shared with your learners.',
      endpoint: '/instructor/announcements',
      columns: [
        {label: 'Announcement', path: 'title'},
        {label: 'Status', path: 'status'},
        {label: 'Created', path: 'createdAt'},
      ],
      detail: '/instructor/announcements',
    },
  },
  admin: {
    users: {
      title: 'People',
      description: 'Manage learner and staff accounts across the platform.',
      endpoint: '/admin/users',
      columns: [
        {label: 'Name', path: 'fullName'},
        {label: 'Email', path: 'email'},
        {label: 'Role', path: 'role'},
        {label: 'Status', path: 'status'},
      ],
      detail: '/admin/users',
      actions: 'user',
    },
    courses: {
      title: 'Course reviews',
      description: 'Keep course quality high and publishing clear.',
      endpoint: '/admin/courses',
      columns: [
        {label: 'Course', path: 'title'},
        {label: 'Instructor', path: 'instructor.fullName'},
        {label: 'Status', path: 'status'},
        {label: 'Enrollments', path: 'enrollmentCount'},
      ],
      detail: '/admin/courses',
    },
    categories: {
      title: 'Categories',
      description: 'Organise the skills learners can discover.',
      endpoint: '/admin/categories',
      columns: [
        {label: 'Category', path: 'name'},
        {label: 'Courses', path: 'courseCount'},
      ],
      create: 'category',
      actions: 'category',
    },
    invitations: {
      title: 'Invitations',
      description: 'Invite the right people into your learning platform.',
      endpoint: '/admin/invitations',
      columns: [
        {label: 'Email', path: 'email'},
        {label: 'Role', path: 'role'},
        {label: 'Status', path: 'status'},
        {label: 'Created', path: 'createdAt'},
      ],
      create: 'invitation',
      actions: 'invitation',
    },
    payments: {
      title: 'Payments',
      description: 'Review transactions and payment-provider results.',
      endpoint: '/admin/payments',
      columns: [
        {label: 'Reference', path: 'providerReference'},
        {label: 'Amount', path: 'amount'},
        {label: 'Status', path: 'status'},
        {label: 'Created', path: 'createdAt'},
      ],
      detail: '/admin/payments',
      actions: 'payment',
    },
    refunds: {
      title: 'Refunds',
      description: 'Review refund requests and their current status.',
      endpoint: '/admin/refunds',
      columns: [
        {label: 'Order', path: 'orderNumber'},
        {label: 'Course', path: 'courseTitle'},
        {label: 'Reason', path: 'reason'},
        {label: 'Amount', path: 'amount'},
        {label: 'Status', path: 'status'},
        {label: 'Requested', path: 'requestedAt'},
      ],
      actions: 'refund',
    },
    'privacy-requests': {
      title: 'Privacy requests',
      description: 'People asking for a copy of their data, or to have their account deleted. Answer within 30 days.',
      endpoint: '/admin/privacy-requests',
      columns: [
        {label: 'Person', path: 'user.fullName'},
        {label: 'Request', path: 'type'},
        {label: 'Status', path: 'status'},
        {label: 'Outcome', path: 'outcome'},
        {label: 'Due', path: 'dueAt'},
      ],
      actions: 'privacy',
    },
    certificates: {
      title: 'Certificates',
      description: 'Monitor issued credentials and their validity.',
      endpoint: '/admin/certificates',
      columns: [
        {label: 'Certificate', path: 'code'},
        {label: 'Learner', path: 'learner.fullName'},
        {label: 'Course', path: 'course.title'},
        {label: 'Status', path: 'status'},
      ],
      detail: '/admin/certificates',
      actions: 'certificate',
    },
    'support/tickets': {
      title: 'Support inbox',
      description: 'Help people get back to learning.',
      endpoint: '/admin/support/tickets',
      columns: [
        {label: 'Subject', path: 'subject'},
        {label: 'Status', path: 'status'},
        {label: 'Priority', path: 'priority'},
        {label: 'Last activity', path: 'lastActivityAt'},
      ],
      detail: '/admin/support/tickets',
    },
    integrations: {
      title: 'Integrations',
      description: 'See the services connected to your platform.',
      endpoint: '/admin/integrations',
      columns: [
        {label: 'Service', path: 'name'},
        {label: 'Status', path: 'status'},
        {label: 'Last checked', path: 'lastCheckAt'},
        {label: 'Last error', path: 'lastError'},
      ],
      detail: '/admin/integrations',
      idPath: 'key',
    },
    'audit-logs': {
      title: 'Audit trail',
      description: 'A record of important platform actions.',
      endpoint: '/admin/audit-logs',
      columns: [
        {label: 'Action', path: 'action'},
        {label: 'Actor', path: 'actor.fullName'},
        {label: 'Category', path: 'category'},
        {label: 'When', path: 'createdAt'},
      ],
      detail: '/admin/audit-logs',
    },
  },
};
