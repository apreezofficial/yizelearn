export type WorkspaceArea = 'learner' | 'instructor' | 'admin' | 'manager';
export const workspaceLinks: Record<
  WorkspaceArea,
  { href: string; label: string; icon: string }[]
> = {
  learner: [
    ['/dashboard', 'Overview', 'grid'],
    ['/dashboard/courses', 'My courses', 'book'],
    ['/dashboard/live', 'Live classes', 'chart'],
    ['/dashboard/wishlist', 'Wishlist', 'heart'],
    ['/checkout', 'Cart & checkout', 'cart'],
    ['/dashboard/orders', 'Orders', 'chart'],
    ['/dashboard/certificates', 'Certificates', 'award'],
    ['/dashboard/notifications', 'Notifications', 'bell'],
    ['/dashboard/account', 'My profile', 'profile'],
    ['/teach/start', 'Apply to teach', 'book'],
    ['/dashboard/feedback', 'Share feedback', 'message'],
    ['/dashboard/support', 'Help & support', 'message'],
  ].map(([href, label, icon]) => ({ href, label, icon })),
  instructor: [
    ['/instructor/profile', 'Teaching profile', 'profile'],
    ['/instructor', 'Overview', 'grid'],
    ['/instructor/courses', 'My courses', 'book'],
    ['/instructor/students', 'Learners', 'users'],
    ['/instructor/submissions', 'Grading queue', 'check'],
    ['/instructor/live-sessions', 'Live classes', 'chart'],
    ['/instructor/discussions', 'Discussions', 'message'],
    ['/instructor/announcements', 'Announcements', 'bell'],
  ].map(([href, label, icon]) => ({ href, label, icon })),
  manager: [['/manager', 'My cohorts', 'users']].map(([href, label, icon]) => ({
    href,
    label,
    icon,
  })),
  admin: [
    ['/admin', 'Overview', 'grid'],
    ['/admin/cohorts', 'Institutional cohorts', 'users'],
    ['/admin/users', 'People', 'users'],
    ['/admin/courses', 'Course reviews', 'book'],
    ['/admin/categories', 'Categories', 'grid'],
    ['/admin/invitations', 'Invitations', 'message'],
    ['/admin/instructor-applications', 'Instructor applications', 'users'],
    ['/admin/payments', 'Payments', 'cart'],
    ['/admin/refunds', 'Refunds', 'chart'],
    ['/admin/privacy-requests', 'Privacy requests', 'shield'],
    ['/admin/certificates', 'Certificates', 'award'],
    ['/admin/support/tickets', 'Support inbox', 'message'],
    ['/admin/integrations', 'Integrations', 'settings'],
    ['/admin/audit-logs', 'Audit trail', 'shield'],
  ].map(([href, label, icon]) => ({ href, label, icon })),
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
