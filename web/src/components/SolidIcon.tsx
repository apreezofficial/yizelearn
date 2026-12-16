import type { ComponentType, SVGProps } from 'react';

// A single solid icon family for product UI. Brand marks keep their own artwork.
export {
  DocumentDuplicateIcon as Copy01Icon,
  CheckIcon as Tick02Icon,
  LinkIcon as Link01Icon,
  ArrowDownTrayIcon as Download01Icon,
  ArrowRightIcon as ArrowRight01Icon,
  AcademicCapIcon as Award01Icon,
  ChevronDownIcon as ArrowDown01Icon,
  CalendarDaysIcon as Calendar03Icon,
  CheckCircleIcon as CheckmarkCircle02Icon,
  ClockIcon as Clock01Icon,
  HeartIcon as FavouriteIcon,
  GlobeAltIcon as Globe02Icon,
  ArrowPathRoundedSquareIcon as InfinityIcon,
  PlayIcon as PlayIcon,
  DevicePhoneMobileIcon as SmartPhone01Icon,
  StarIcon as StarIcon,
  VideoCameraIcon as VideoReplayIcon,
  QuestionMarkCircleIcon,
  PencilSquareIcon,
  DocumentTextIcon,
  PlusIcon as Add01Icon,
  ArrowLeftIcon as ArrowLeft01Icon,
  Squares2X2Icon as GridViewIcon,
  MagnifyingGlassIcon as Search01Icon,
  EyeIcon as ViewIcon,
  EyeSlashIcon as ViewOffSlashIcon,
  BookOpenIcon as BookOpen01Icon,
  UserGroupIcon as UserGroupIcon,
  VideoCameraIcon as Video01Icon,
  XMarkIcon as Cancel01Icon,
  SparklesIcon as AiBrain01Icon,
  ComputerDesktopIcon as ComputerSettingsIcon,
  CircleStackIcon as DatabaseIcon,
  MegaphoneIcon as Megaphone01Icon,
  CodeBracketIcon as SourceCodeIcon,
  Bars3Icon as Menu01Icon,
} from '@heroicons/react/24/solid';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
export function SolidIcon({
  icon: Icon,
  size = 24,
  strokeWidth,
  ...props
}: SVGProps<SVGSVGElement> & { icon: Icon; size?: number }) {
  void strokeWidth;
  return (
    <Icon
      {...props}
      width={size}
      height={size}
      strokeWidth={0}
      aria-hidden="true"
      focusable="false"
    />
  );
}

export function CookieIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M12 2a10 10 0 1 0 10 10c-2.5 0-4-1.5-4-4-2.5 0-4-1.5-4-4 0-.7.1-1.3.4-1.8A10 10 0 0 0 12 2ZM8.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm-2 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm6-3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm3 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
