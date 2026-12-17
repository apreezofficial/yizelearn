import {
  AcademicCapIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BellIcon,
  BookOpenIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  Cog6ToothIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  ShoppingCartIcon,
  Squares2X2Icon,
  UserCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';

import { CookieIcon } from './SolidIcon';

const icons = {
  grid: Squares2X2Icon,
  book: BookOpenIcon,
  users: UserGroupIcon,
  bell: BellIcon,
  check: CheckIcon,
  shield: ShieldCheckIcon,
  heart: HeartIcon,
  cart: ShoppingCartIcon,
  award: AcademicCapIcon,
  message: ChatBubbleLeftRightIcon,
  profile: UserCircleIcon,
  settings: Cog6ToothIcon,
  arrow: ArrowRightIcon,
  logout: ArrowRightOnRectangleIcon,
  menu: Bars3Icon,
  lock: LockClosedIcon,
  alert: ExclamationTriangleIcon,
  loading: ArrowPathIcon,
  chart: ChartBarIcon,
  mail: EnvelopeIcon,
  cookie: CookieIcon,
};

export function WorkspaceIcon({ kind = 'grid' }: { kind?: string }) {
  const Icon = icons[kind as keyof typeof icons] ?? icons.grid;
  return <Icon aria-hidden="true" focusable="false" />;
}
