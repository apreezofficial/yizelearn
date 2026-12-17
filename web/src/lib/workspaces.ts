export type WorkspaceArea = 'learner' | 'instructor' | 'admin' | 'manager';
export type WorkspaceLink = { href: string; label: string; icon: string; group?: string };

const link = (href: string, label: string, icon: string, group?: string): WorkspaceLink => ({
  href,
  label,
  icon,
  group,
});

export const workspaceLinks: Record<WorkspaceArea, WorkspaceLink[]> = {
  learner: [
    link('/dashboard', 'Overview', 'grid'),
    link('/dashboard/courses', 'My courses', 'book', 'Learning'),
    link('/dashboard/live', 'Live classes', 'chart', 'Learning'),
    link('/dashboard/wishlist', 'Wishlist', 'heart', 'Learning'),
    link('/checkout', 'Cart & checkout', 'cart', 'Orders & Awards'),
    link('/dashboard/orders', 'Orders', 'chart', 'Orders & Awards'),
    link('/dashboard/certificates', 'Certificates', 'award', 'Orders & Awards'),
    link('/dashboard/notifications', 'Notifications', 'bell', 'Orders & Awards'),
    link('/dashboard/account', 'My profile', 'profile', 'Account'),
    link('/teach/start', 'Apply to teach', 'book', 'Account'),
    link('/dashboard/feedback', 'Share feedback', 'message', 'Account'),
    link('/dashboard/support', 'Help & support', 'shield', 'Account'),
  ],
  instructor: [
    link('/instructor', 'Overview', 'grid'),
    link('/instructor/courses', 'My courses', 'book', 'Management'),
    link('/instructor/students', 'Learners', 'users', 'Management'),
    link('/instructor/submissions', 'Grading queue', 'check', 'Management'),
    link('/instructor/live-sessions', 'Live classes', 'chart', 'Engagement'),
    link('/instructor/discussions', 'Discussions', 'message', 'Engagement'),
    link('/instructor/announcements', 'Announcements', 'bell', 'Engagement'),
    link('/instructor/profile', 'Teaching profile', 'profile', 'Account'),
  ],
  manager: [link('/manager', 'My cohorts', 'users', 'Management')],
  admin: [
    link('/admin', 'Overview', 'grid'),
    link('/admin/users', 'People', 'users', 'Management'),
    link('/admin/courses', 'Course reviews', 'book', 'Management'),
    link('/admin/categories', 'Categories', 'grid', 'Management'),
    link('/admin/invitations', 'Invitations', 'mail', 'Management'),
    link('/admin/instructor-applications', 'Applications', 'users', 'Management'),
    link('/admin/cohorts', 'Cohorts', 'users', 'Operations'),
    link('/admin/payments', 'Payments', 'cart', 'Operations'),
    link('/admin/refunds', 'Refunds', 'chart', 'Operations'),
    link('/admin/certificates', 'Certificates', 'award', 'Operations'),
    link('/admin/support/tickets', 'Support inbox', 'message', 'Support & System'),
    link('/admin/privacy-requests', 'Privacy requests', 'shield', 'Support & System'),
    link('/admin/integrations', 'Integrations', 'settings', 'Support & System'),
    link('/admin/audit-logs', 'Audit trail', 'lock', 'Support & System'),
  ],
};

export function landingForRole(role: string) {
  return role === 'admin'
    ? '/admin'
    : role === 'instructor'
    ? '/instructor'
    : role === 'manager'
    ? '/manager'
    : '/dashboard';
}
