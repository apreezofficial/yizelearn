import {useFirebaseNotifications} from './src/realtime/useFirebaseNotifications';
import {usePusherNotifications} from './src/realtime/usePusherNotifications';
import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, useColorScheme, View} from 'react-native';
import {useGlass} from './src/theme/system';
import {ApiConnectionBanner} from './src/components/ApiConnectionBanner';
import {SwipeBack} from './src/components/SwipeBack';
import {InstructorDashboardScreen} from './src/screens/instructor/InstructorDashboardScreen';
import {CoursesScreen} from './src/screens/instructor/CoursesScreen';
import {
  InstructorAnnouncementsScreen,
  InstructorDiscussionsScreen,
  InstructorLiveSessionsScreen,
  InstructorStudentsScreen,
} from './src/screens/instructor/InstructorEngagementScreens';
import {StudentHomeScreen} from './src/screens/student/StudentHomeScreen';
import {AdminDashboardScreen} from './src/screens/admin/AdminDashboardScreen';
import {CurriculumScreen, GradingScreen} from './src/screens/flows/CoreFlowScreens';
import type {Course, User} from './src/api/types';
import {TabBar, type TabItem} from './src/components/Catalog';
import {EmptyState} from './src/components/States';
import {TitleBar} from './src/components/Layout';
import {LogoutSheet} from './src/components/LogoutSheet';
import {ReportIssueSheet} from './src/components/ReportIssueSheet';
import RNShake from 'react-native-shake';
import {captureScreen} from 'react-native-view-shot';
import {learnerName, setLearner} from './src/data/learning';
import {defaultBrowse, type Browse} from './src/screens/public/browse';
import {CourseScreen, CourseUnavailableScreen} from './src/screens/public/CourseScreen';
import {ExploreScreen} from './src/screens/public/ExploreScreen';
import {LandingScreen} from './src/screens/public/LandingScreen';
import {ForgotPasswordScreen, LoginScreen, SsoScreen, SignUpScreen, VerifyCodeScreen} from './src/screens/auth/AuthScreens';
import {authApi, cartApi, instructorApi, wishlistApi, type InstructorCourseItem, type OrderResult} from './src/api/endpoints';
import {toCart, toCourse, type CartView} from './src/api/mappers';
import {useCatalog} from './src/hooks/useCatalog';
import {useCourseDetail} from './src/hooks/useCourseDetail';
import {useLearning} from './src/hooks/useLearning';
import {session} from './src/api/session';
import {MyCourseScreen} from './src/screens/student/MyCourseScreen';
import {CoursePlayerScreen} from './src/screens/student/CoursePlayerScreen';
import {QuizQuestionScreen} from './src/screens/student/QuizQuestionScreen';
import {ResultScreen} from './src/screens/student/ResultScreen';
import {AssessmentScreen} from './src/screens/student/AssessmentScreen';
import {GradesScreen} from './src/screens/student/GradesScreen';
import {CertificatesScreen} from './src/screens/student/CertificatesScreen';
import {MessagesScreen} from './src/screens/student/MessagesScreen';
import {ConversationScreen} from './src/screens/student/ConversationScreen';
import {AccountScreen} from './src/screens/student/AccountScreen';
import {NotificationsScreen} from './src/screens/student/NotificationsScreen';
import {HelpCentreScreen} from './src/screens/student/HelpCentreScreen';
import {ConnectedAccountsScreen, PaymentsScreen, PrivacyScreen, ProfileScreen, SecuritySettingsScreen} from './src/screens/student/SettingsScreens';
import {BiometricLockGate} from './src/components/BiometricLockGate';
import {restoreBiometricLock} from './src/security/biometrics';
import {restoreThemeMode} from './src/theme/preferences';
import {OnboardingScreen} from './src/screens/public/OnboardingScreen';
import {CartScreen} from './src/screens/public/CartScreen';
import {PaymentCheckoutScreen} from './src/screens/public/PaymentCheckoutScreen';
import {PaymentReceivedScreen} from './src/screens/public/PaymentReceivedScreen';
import {cartTotals} from './src/screens/public/cart';
import {useScreenCapturePolicy, type CapturePolicy} from './src/native/screenSecurity';
import {initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors} from './src/theme/tokens';
import {LaunchIntro} from './src/components/LaunchIntro';
import {ScreenTransition} from './src/components/ScreenTransition';
import {FloatingAiTutor} from './src/components/AiTutorPanel';

const C = {bg: '#FBFBF9', blue50: '#EFF5FC', blue100: '#DFEBF9', blue600: '#4F8BCD', blue700: '#2F6DB5', blue900: '#17335A', ink: '#242A36', muted: '#6F7785', line: '#E6E7E5', white: '#FFFFFF', yellow: '#F0B74A'};
type Tab = 'Dashboard' | 'Courses' | 'Students' | 'Messages' | 'More';
type Page = Tab | 'Setup' | 'Curriculum' | 'Lesson' | 'Player' | 'Quiz' | 'Result' | 'Checkout' | 'Receipt' | 'Grading' | 'Grade' | 'Certificates' | 'Notifications' | 'Landing' | 'Explore' | 'Course' | 'LessonPreview' | 'Cart' | 'Login' | 'SignUp' | 'Verify' | 'Forgot' | 'Sso' | 'Assessment' | 'Grades' | 'Conversation' | 'Help' | 'Soon' | 'Learning' | 'Inbox' | 'Account' | 'Onboarding' | 'Profile' | 'Payments' | 'Privacy' | 'Connected' | 'Security' | 'InstructorDiscussions' | 'InstructorAnnouncements' | 'InstructorLiveSessions';
// Account rows that open their own settings page.
const settingsPages: Record<string, Page> = {'Profile': 'Profile', 'Edit profile': 'Profile', 'Payments and receipts': 'Payments', 'Privacy and data': 'Privacy', 'Connected accounts': 'Connected', 'Settings & security': 'Security'};
type Role = 'Guest' | 'Instructor' | 'Student' | 'Administrator';
const tabs: Array<{label: Tab; icon: string}> = [{label: 'Dashboard', icon: 'D'}, {label: 'Courses', icon: 'C'}, {label: 'Students', icon: 'S'}, {label: 'Messages', icon: 'M'}, {label: 'More', icon: '...'}];

function Header({title, back, onBack}: {title: string; back?: boolean; onBack?: () => void}) { return <View style={s.header}>{back && <Pressable onPress={onBack} style={s.back}><Text style={s.backText}>{'<'} </Text></Pressable>}<View><Text style={s.eyebrow}>INSTRUCTOR</Text><Text style={s.title}>{title}</Text></View><View style={s.avatar}><Text style={s.avatarText}>SA</Text></View></View>; }
function Button({label, onPress, outline = false}: {label: string; onPress?: () => void; outline?: boolean}) { return <Pressable onPress={onPress} style={[s.button, outline && s.buttonOutline]}><Text style={[s.buttonText, outline && s.buttonOutlineText]}>{label}</Text></Pressable>; }
function Metric({label, value, note}: {label: string; value: string; note: string}) { return <View style={s.metric}><Text style={s.metricLabel}>{label}</Text><Text style={s.metricValue}>{value}</Text><Text style={s.metricNote}>{note}</Text></View>; }
function CardRow({title, detail, badge, onPress}: {title: string; detail: string; badge?: string; onPress?: () => void}) { return <Pressable onPress={onPress} style={s.row}><View style={s.rowIcon}><Text style={s.rowIconText}>{title.slice(0, 1)}</Text></View><View style={s.rowCopy}><Text style={s.rowTitle}>{title}</Text><Text style={s.rowDetail}>{detail}</Text></View>{badge && <Text style={s.badge}>{badge}</Text>}<Text style={s.chevron}>{'>'}</Text></Pressable>; }

function Dashboard({onGrading}: {onGrading: () => void}) { return <InstructorDashboardScreen onOpenGrading={onGrading} />; }

function Courses({onSetup}: {onSetup: () => void}) { return <CoursesScreen onSetup={onSetup} />; }

function Setup({title, status, onBack, onCurriculum}: {title?: string; status?: string; onBack: () => void; onCurriculum: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title={title || 'Course studio'} back onBack={onBack} /><Text style={s.intro}>Status: {(status || 'draft').replaceAll('_', ' ')}</Text>{[['Curriculum', 'Manage sections and lessons'], ['Course details, cover & pricing', 'Manage full settings on web studio']].map((x, i) => <CardRow key={i} title={x[0]} detail={x[1]} badge={i === 0 ? 'Open' : 'Web'} onPress={i === 0 ? onCurriculum : undefined} />)}<View style={s.spacer} /><Button label="Open curriculum" onPress={onCurriculum} /></ScrollView>; }

function Lesson({moduleId, onBack}: {moduleId?: string; onBack: () => void}) {
  const [lessonType, setLessonType] = useState<'video' | 'document' | 'quiz' | 'assignment'>('video');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!moduleId) { onBack(); return; }
    setBusy(true);
    try {
      await instructorApi.addLesson(moduleId, {title: `New ${lessonType} lesson`, type: lessonType});
      onBack();
    } catch (e) {
      Alert.alert('Could not create lesson', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };
  return <ScrollView contentContainerStyle={s.content}><Header title="Add lesson" back onBack={onBack} /><Text style={s.intro}>Choose a lesson type</Text>{(['video', 'document', 'quiz', 'assignment'] as const).map(t => <Pressable key={t} style={[s.lessonChoice, lessonType === t && s.optionActive]} onPress={() => setLessonType(t)}><Text style={s.lessonTitle}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text><Text style={s.chevron}>{lessonType === t ? '✓' : '>'}</Text></Pressable>)}<View style={s.spacer} /><Button label={busy ? 'Saving…' : 'Create lesson'} onPress={() => void save()} /></ScrollView>;
}

function Students() { return <ScrollView contentContainerStyle={s.content}><Header title="Students" /><View style={s.search}><Text style={s.muted}>Search students</Text></View>{[['Mercy Ibe', 'Excel course, 64%'], ['Chi Eze', 'Excel course, 22%'], ['Tunde Bello', 'Python, 90%'], ['Ada Obi', 'Excel course, 100%']].map(x => <CardRow key={x[0]} title={x[0]} detail={x[1]} />)}</ScrollView>; }
function Messages() { return <ScrollView contentContainerStyle={s.content}><Header title="Messages" /><View style={s.search}><Text style={s.muted}>Search messages</Text></View>{['Sunday Nwachukwu', 'Victor Bello', 'Precious Bello', 'Mercy Dara'].map((x, i) => <CardRow key={x} title={x} detail={i ? 'Your assignment is graded.' : 'Thanks, I will check the file.'} />)}</ScrollView>; }
function Checkout({onReceipt}: {onReceipt: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title="Checkout" /><Text style={s.intro}>Payment method</Text>{['Card', 'Bank transfer', 'Wallet'].map((x, i) => <Pressable key={x} style={[s.option, i === 0 && s.optionActive]}><Text style={s.radio}>{i === 0 ? 'O' : 'o'}</Text><Text style={s.optionText}>{x}</Text></Pressable>)}<View style={s.card}><Text style={s.cardTitle}>Order summary</Text><View style={s.sectionHead}><Text style={s.muted}>Data analysis in Excel</Text><Text style={s.muted}>₦15,000</Text></View><View style={s.sectionHead}><Text style={s.rowTitle}>Total</Text><Text style={s.rowTitle}>₦15,000</Text></View></View><Button label="Pay ₦15,000" onPress={onReceipt} /></ScrollView>; }
function Receipt({onHome}: {onHome: () => void}) { return <View style={s.receipt}><View style={s.receiptCheck}><Text>OK</Text></View><Text style={s.resultTitle}>Payment received</Text><Text style={s.muted}>A receipt was sent to your email.</Text><View style={s.card}><Text style={s.muted}>Order #10482</Text><Text style={s.muted}>Date · 20 Oct 2026</Text><Text style={s.muted}>Total · ₦15,000</Text></View><Button label="Start learning" onPress={onHome} /><Button label="Download receipt" outline /></View>; }
function AdminHome({onInstructor}: {onInstructor: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title="Dashboard" /><Text style={s.intro}>ADMINISTRATOR</Text><View style={s.grid}><Metric label="Total users" value="12,480" note="+8% this month" /><Metric label="Active courses" value="312" note="14 in review" /><Metric label="Revenue" value="₦48.2k" note="This month" /><Metric label="Open tickets" value="14" note="2 urgent" /></View><View style={s.sectionHead}><Text style={s.sectionTitle}>Recent activity</Text><Text style={s.link}>View all</Text></View><CardRow title="New user invite" detail="Mercy Ibe joined 4m ago" badge="New" /><CardRow title="Course submitted" detail="Data analysis in Excel" badge="Review" /><CardRow title="Payment received" detail="Order #10482 · ₦15,000" badge="Paid" /><View style={s.sectionHead}><Text style={s.sectionTitle}>Quick actions</Text></View><Button label="Invite user" /><Button label="Switch to Instructor preview" outline onPress={onInstructor} /></ScrollView>; }
function Grading({onBack, onGrade}: {onBack: () => void; onGrade: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title="Grading" back onBack={onBack} /><View style={s.chips}><Text style={[s.chip, s.chipActive, s.chipTextActive]}>Pending</Text><Text style={s.chip}>Graded</Text></View>{[['Assignment 1', 'Mercy Ibe, 2h ago', 'Pending'], ['Assignment 1', 'Chi Eze, 5h ago', 'Pending'], ['Assignment 1', 'Tunde Bello, 1d ago', 'Overdue'], ['Module 2 quiz', 'Ada Okafor, 2d ago', 'Graded']].map(x => <CardRow key={x[1]} title={x[0]} detail={x[1]} badge={x[2]} onPress={x[2] === 'Graded' ? undefined : onGrade} />)}</ScrollView>; }
function Grade({onBack}: {onBack: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title="Grade submission" back onBack={onBack} /><View style={s.card}><Text style={s.cardTitle}>dashboard-final.xlsx</Text><Text style={s.muted}>Mercy Ibe · 2.4 MB</Text></View><View style={s.card}><Text style={s.cardTitle}>Similarity report</Text><Text style={s.resultScore}>12%</Text><Text style={s.muted}>View report</Text></View><Text style={s.intro}>Score</Text><View style={s.option}><Text style={s.optionText}>85 / 100</Text></View><Text style={s.intro}>Feedback</Text><View style={[s.card, s.feedback]}><Text style={s.muted}>Write feedback for the learner</Text></View><Button label="Save grade" onPress={onBack} /></ScrollView>; }
function Notifications({onBack}: {onBack: () => void}) { return <ScrollView contentContainerStyle={s.content}><Header title="Notifications" back onBack={onBack} />{['Assignment 1 was graded', 'New lesson in Excel course', 'Your certificate is ready', 'Payment received'].map((x, i) => <CardRow key={x} title={x} detail={i + 1 + ' hours ago'} badge="New" />)}</ScrollView>; }
function More({
  onStudent,
  onAdmin,
  onDiscussions,
  onAnnouncements,
  onLiveSessions,
}: {
  onStudent: () => void;
  onAdmin: () => void;
  onDiscussions: () => void;
  onAnnouncements: () => void;
  onLiveSessions: () => void;
}) {
  const rows: Array<{title: string; detail: string; onPress?: () => void}> = [
    {title: 'Discussions', detail: 'Answer learner questions', onPress: onDiscussions},
    {title: 'Announcements', detail: 'Send or schedule course updates', onPress: onAnnouncements},
    {title: 'Live sessions', detail: 'Schedule and manage live classes', onPress: onLiveSessions},
    {title: 'Certificate designer', detail: 'Manage certificates on web'},
    {title: 'Profile', detail: 'Manage teaching profile'},
    {title: 'Help centre', detail: 'Get support'},
  ];
  return (
    <ScrollView contentContainerStyle={s.content}>
      <Header title="More" />
      {rows.map(x => (
        <CardRow key={x.title} title={x.title} detail={x.detail} onPress={x.onPress} />
      ))}
      <Button label="Preview Student experience" onPress={onStudent} />
      <Button label="Preview Administrator experience" outline onPress={onAdmin} />
    </ScrollView>
  );
}

const guestTabs: TabItem<Page>[] = [{key: 'Landing', label: 'Home', icon: 'home'}, {key: 'Explore', label: 'Explore', icon: 'search'}, {key: 'Cart', label: 'Cart', icon: 'cart'}, {key: 'Login', label: 'Log in', icon: 'user'}];
const studentTabs: TabItem<Page>[] = [{key: 'Dashboard', label: 'Home', icon: 'home'}, {key: 'Learning', label: 'Learning', icon: 'book'}, {key: 'Explore', label: 'Explore', icon: 'search'}, {key: 'Inbox', label: 'Messages', icon: 'message'}, {key: 'Account', label: 'Account', icon: 'user'}];

function Pending({title, message, actionLabel, onAction, onBack}: {title: string; message: string; actionLabel?: string; onAction?: () => void; onBack?: () => void}) { return <View style={s.pending}>{onBack && <TitleBar title="" onBack={onBack} />}<EmptyState title={title} message={message} actionLabel={actionLabel} onAction={onAction} /></View>; }

// Screens people may screenshot or record. Checkout is allowed but warns, because it shows card details.
// Every other screen blocks capture. Onboarding is the screen behind the splash, so it stays capturable too.
const capturePolicies: Partial<Record<Page, CapturePolicy>> = {Onboarding: 'allow', Landing: 'allow', Explore: 'allow', Cart: 'allow', Checkout: 'warn'};

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><AppContent /></SafeAreaProvider>;
}

// Screens with a pinned bottom bar; the bottom inset takes the bar colour so it reads as one surface.
const barPages: Page[] = ['Course', 'Cart', 'Checkout'];

function AppContent() {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState<Page>('Onboarding');
  const [role, setRole] = useState<Role>('Guest');
  const [notificationUserId,setNotificationUserId]=useState<string>();
  usePusherNotifications(notificationUserId);
  const [browse, setBrowse] = useState<Browse>(defaultBrowse);
  const catalog = useCatalog();
  const learning = useLearning(role === 'Student');
  const courses = catalog.courses;
  const [instructorCourse, setInstructorCourse] = useState<InstructorCourseItem>();
  const [instructorModuleId, setInstructorModuleId] = useState<string>();
  const [courseId, setCourseId] = useState('');
  const [openedCourse, setOpenedCourse] = useState<Course>();
  const [serverCart, setServerCart] = useState<CartView>();
  const [wishCourses, setWishCourses] = useState<Course[]>([]);
  const [courseFrom, setCourseFrom] = useState<Page>('Explore');
  const [saved, setSaved] = useState<string[]>([]);
  const [cart, setCart] = useState<string[]>([]);
  const [cartFrom, setCartFrom] = useState<Page>('Course');
  const [promo, setPromo] = useState<string>();
  const [order, setOrder] = useState<OrderResult>();
  // Guests sign in by email code; afterAuth is where they land once verified.
  const [afterAuth, setAfterAuth] = useState<Page>('Dashboard');
  const [pending, setPending] = useState<{email: string; name?: string; challenge?: string}>({email: ''});
  const [thread, setThread] = useState('sn');
  const [activeQuizId, setActiveQuizId] = useState<string>();
  const [activeAssignmentId, setActiveAssignmentId] = useState<string>();
  const [soonTitle, setSoonTitle] = useState('');
  // Pages visited since the last tab or fresh start, so Android's back button retraces them.
  const history = useRef<Page[]>([]);
  const isTab = (p: Page) => (role === 'Guest' ? guestTabs : role === 'Student' ? studentTabs : []).some(t => t.key === p) || p === 'Onboarding';
  const nav = (p: Page) => {
    if (p === page) return;
    history.current = isTab(p) ? [] : [...history.current.filter(h => h !== p), page];
    setPage(p);
  };
  useEffect(() => {
    void restoreThemeMode();
    void restoreBiometricLock();
  }, []);
  useFirebaseNotifications(notificationUserId, () => nav('Notifications'));
  const reset = (p: Page) => { history.current = []; setPage(p); };
  // Returns to whichever page opened this one, skipping duplicates so Back never loops.
  const goBack = (fallback: Page) => {
    while (history.current.length > 0) {
      const prev = history.current.pop()!;
      if (prev !== page) {
        setPage(prev);
        return;
      }
    }
    setPage(fallback);
  };
  useScreenCapturePolicy(capturePolicies[page] || 'block', () => Alert.alert('Screenshot taken', 'This screen can show sensitive payment details, like your card number. Keep the screenshot private, or delete it if you do not need it.'));
  // The course on screen: the one just opened, then the rich version the API sends for its page.
  const base = (openedCourse?.id === courseId ? openedCourse : undefined) ?? courses.find(c => c.id === courseId) ?? courses[0];
  const detail = useCourseDetail(page === 'Course' ? base?.id : undefined);
  const course = detail.course ?? base;
  const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const isSaved = !!course && saved.includes(course.id);
  const serverCall = (job: () => Promise<unknown>) => { job().catch((e: Error) => Alert.alert('Something went wrong', e.message)); };
  // Saved courses sync with the account once signed in; the change shows at once and rolls back if the server says no.
  const toggleSave = () => {
    if (!course) return;
    const id = course.id;
    const was = saved.includes(id);
    setSaved(list => (was ? list.filter(x => x !== id) : [...list, id]));
    setWishCourses(list => (was ? list.filter(c => c.id !== id) : [...list.filter(c => c.id !== id), course]));
    if (role !== 'Guest' && isUuid(id)) (was ? wishlistApi.remove(id) : wishlistApi.add(id)).catch((e: Error) => { setSaved(list => (was ? [...list, id] : list.filter(x => x !== id))); Alert.alert('Could not update your wishlist', e.message); });
  };
  const openCourse = (c: Course) => {
    setOpenedCourse(c);
    setCourseId(c.id);
    if (page !== 'Course' && page !== 'Player') setCourseFrom(page);
    nav('Course');
  };
  const explore = (patch: Partial<Browse>) => { setBrowse({...defaultBrowse, ...patch}); nav('Explore'); };
  // Signed in, the cart lives on the server (with its own totals and promo check); as a guest it stays on the device.
  const applyCart = (view: CartView) => { setServerCart(view); setCart(view.items.map(c => c.id)); setPromo(view.promo); };
  const cartItems = serverCart ? serverCart.items : courses.filter(c => cart.includes(c.id));
  const savedForLater = serverCart ? serverCart.savedForLater : courses.filter(c => saved.includes(c.id) && !cart.includes(c.id));
  const totals = serverCart ? {subtotal: serverCart.subtotal, discount: serverCart.discount, total: serverCart.total} : cartTotals(cartItems, promo);
  // Flow A1: buying needs an account, so guests sign in first; signed-in learners add to cart.
  const activeEnrollment = course ? learning.enrolments.find(e => e.course.id === course.id) : undefined;
  const isEnrolled = !!activeEnrollment;
  const enrol = () => {
    if (!course) return;
    if (isEnrolled) {
      nav('Player');
      return;
    }
    if (role === 'Instructor' || role === 'Administrator') {
      Alert.alert(
        'Learner account required',
        `You are signed in as ${role === 'Instructor' ? 'an instructor' : 'an administrator'}. Course enrolment and cart are for learner accounts.`,
      );
      return;
    }
    setCartFrom(page);
    if (role === 'Guest') { setCart(list => (list.includes(course.id) ? list : [...list, course.id])); needSignIn('Cart'); return; }
    if (!isUuid(course.id)) { setCart(list => (list.includes(course.id) ? list : [...list, course.id])); nav('Cart'); return; }
    serverCall(async () => { applyCart(toCart(await cartApi.add(course.id))); nav('Cart'); });
  };
  // The courses behind the saved ids: the ones the account returned, then anything already loaded in the catalogue.
  const wishlist = saved.map(id => wishCourses.find(c => c.id === id) ?? courses.find(c => c.id === id)).filter((c): c is Course => !!c);
  const resumeLearning = () => {
    const current = learning.enrolments.find(e => e.status === 'in-progress') ?? learning.enrolments[0];
    if (current) {
      setOpenedCourse(current.course);
      setCourseId(current.course.id);
      nav('Player');
    } else {
      nav('Explore');
    }
  };
  const removeFromCart = (c: Course) => { setCart(list => list.filter(id => id !== c.id)); if (serverCart) serverCall(async () => applyCart(toCart(await cartApi.remove(c.id)))); };
  const applyPromo = serverCart ? async (code: string) => { try { applyCart(toCart(await cartApi.applyPromo(code))); return undefined; } catch (e) { return (e as Error).message; } } : undefined;
  const changePromo = (code?: string) => { if (code) { setPromo(code); return; } setPromo(undefined); if (serverCart) serverCall(async () => applyCart(toCart(await cartApi.removePromo()))); };
  const startCheckout = () => {
    if (role === 'Guest') { needSignIn('Checkout'); return; }
    nav('Checkout');
  };
  const paymentConfirmed = async (paidOrder: OrderResult) => {
    setOrder(paidOrder);
    nav('Receipt');
    await syncAccount();
  };
  const needSignIn = (next: Page) => { setAfterAuth(next); nav('Login'); };
  // The account decides the role: learners get the student app; instructor and admin accounts get theirs.
  // After signing in, fold what you saved and carted as a guest into your account and load what was already there.
  const syncAccount = async () => {
    const ids = (list: string[]) => list.filter(isUuid);
    try {
      await Promise.all(ids(saved).map(id => wishlistApi.add(id).catch(() => undefined)));
      const [wish, merged] = await Promise.all([wishlistApi.list(), cartApi.merge(ids(cart), [], promo)]);
      setSaved(wish.data.map(c => c.id));
      setWishCourses(wish.data.map(c => toCourse(c)));
      applyCart(toCart(merged));
    } catch { /* keep the lists on this device */ }
  };
  const applyUser = (user: User) => {
    setNotificationUserId(user.id);
    setLearner(user.name, user.email);
    setRole(user.role === 'student' ? 'Student' : user.role === 'instructor' ? 'Instructor' : 'Administrator');
    if (user.role === 'student') void syncAccount();
  };
  const signedIn = (user: User) => { applyUser(user); reset(afterAuth); };
  const signOut = () => { setOrder(undefined); setNotificationUserId(undefined); setLogoutOpen(false); authApi.logout(); setRole('Guest'); setServerCart(undefined); setSaved([]); setWishCourses([]); setCart([]); setPromo(undefined); reset('Landing'); };
  // A saved session (once storage is connected) signs the person straight back in; an expired one signs them out.
  useEffect(() => {
    let live = true;
    session.restore().then(tokens => { if (tokens) authApi.me().then(user => { if (live) { applyUser(user); setPage(p => (p === 'Onboarding' ? 'Dashboard' : p)); } }).catch(() => {}); });
    const off = session.subscribe(signedInNow => { if (!signedInNow && live) { setOrder(undefined); setNotificationUserId(undefined); setRole('Guest'); history.current = []; setPage(p => (p === 'Onboarding' ? p : 'Landing')); } });
    return () => { live = false; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shakeEnabled, setShakeEnabled] = useState(true);
  const [screenshot, setScreenshot] = useState<string | undefined>();
  // Grab the screen behind before the sheet covers it, so the report shows what the user was looking at.
  const openReport = async () => {
    if (reportOpen) return;
    try { setScreenshot(await captureScreen({format: 'jpg', quality: 0.7})); } catch { setScreenshot(undefined); }
    setReportOpen(true);
  };
  useEffect(() => {
    if (!shakeEnabled) return;
    const subscription = RNShake.addListener(() => { openReport(); });
    return () => subscription.remove();
  });

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // After paying, back closes the receipt instead of returning to the payment form.
      if (page === 'Receipt') { reset('Dashboard'); return true; }
      const prev = history.current.pop();
      if (prev) { setPage(prev); return true; }
      if (role === 'Student' && page !== 'Dashboard') { setPage('Dashboard'); return true; }
      return false;
    });
    return () => sub.remove();
  });
  const courseGone = page === 'Course' && (detail.notFound || (!!course && course.status !== 'published'));
  const courseLoading = page === 'Course' && !course && !courseGone;
  const loadingView = <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}><ActivityIndicator color={colors.blue700} /></View>;
  const publicScreen = page === 'Onboarding' ? <OnboardingScreen onBrowse={() => nav('Landing')} onLogin={() => needSignIn('Dashboard')} />
    : (page === 'Landing' || page === 'Explore') && catalog.loading ? loadingView
    : page === 'Landing' ? <LandingScreen courses={courses} categories={catalog.categories} onLogin={() => needSignIn('Dashboard')} onSearch={query => explore({query})} onCategory={category => explore({category})} onSeeAll={() => explore({})} onCourse={openCourse} />
    : page === 'Explore' ? <ExploreScreen courses={courses} categories={catalog.categories} browse={browse} onRefresh={catalog.refresh} onBrowse={setBrowse} onCourse={openCourse} />
    : courseGone ? <CourseUnavailableScreen onBack={() => goBack(courseFrom)} onBrowse={() => nav('Explore')} onSupport={openReport} />
    : courseLoading ? loadingView
    : page === 'Course' && course ? <CourseScreen key={course.id} course={course} modules={detail.modules} reviews={detail.reviews} breakdown={detail.breakdown} loading={detail.loading} saved={isSaved} enrolled={isEnrolled} onRefresh={() => Promise.all([detail.refresh(), learning.refresh()])} onBack={() => goBack(courseFrom)} onToggleSave={toggleSave} onPreview={() => {}} onEnrol={enrol} onSelectCourse={openCourse} />
    : page === 'Cart' && (role === 'Instructor' || role === 'Administrator') ? <Pending title="Learner section" message={`You are signed in as ${role === 'Instructor' ? 'an instructor' : 'an administrator'}, so you cannot access the learner cart here.`} actionLabel="Return to workspace" onAction={() => reset('Dashboard')} onBack={() => reset('Dashboard')} />
    : page === 'Cart' ? <CartScreen items={cartItems} savedForLater={savedForLater} promo={promo} totals={serverCart ? totals : undefined} hasTabBar={role === 'Guest'} onApplyPromo={applyPromo} onPromo={changePromo} onRemove={removeFromCart} onCourse={openCourse} onCheckout={startCheckout} onBrowse={() => nav('Explore')} onBack={role === 'Guest' ? undefined : () => nav(cartFrom)} />
      : page === 'Login' ? <LoginScreen onBack={() => nav(afterAuth === 'Dashboard' ? 'Landing' : 'Cart')} onSignUp={() => nav('SignUp')} onSso={() => nav('Sso')} onForgot={() => nav('Forgot')} onSignedIn={signedIn} onNeedsEmailCode={email => { setPending({email}); nav('Verify'); }} onTwoStep={challenge => { setPending({email: '', challenge}); nav('Verify'); }} />
    : page === 'SignUp' ? <SignUpScreen onBack={() => nav('Login')} onLogin={() => nav('Login')} onSent={(email, name) => { setPending({email, name}); nav('Verify'); }} onSignedIn={signedIn} onTwoStep={challenge => { setPending({email: '', challenge}); nav('Verify'); }} />
    : page === 'Verify' ? <VerifyCodeScreen key={pending.email + (pending.challenge ?? '')} email={pending.email} challengeToken={pending.challenge} onBack={() => nav(pending.name ? 'SignUp' : 'Login')} onVerified={signedIn} />
    : page === 'Forgot' ? <ForgotPasswordScreen onBack={() => nav('Login')} onDone={() => nav('Login')} />
    : page === 'Sso' ? <SsoScreen onBack={() => nav('Login')} onEmailLogin={() => nav('Login')} onSignedIn={signedIn} onTwoStep={challenge => { setPending({email: '', challenge}); nav('Verify'); }} />
    : page === 'LessonPreview' ? <Pending title="Free preview" message="The preview lesson player is waiting on its design." actionLabel="Back to course" onAction={() => nav('Course')} onBack={() => nav('Course')} />
    : undefined;
  const screen = publicScreen ? publicScreen
    : role === 'Guest' ? <Pending title="Log in to continue" message="Log in with your email to keep going." actionLabel="Log in" onAction={() => needSignIn('Dashboard')} />
    : role === 'Student' ? page === 'Help' ? <HelpCentreScreen onBack={() => goBack('Account')} /> : page === 'Profile' ? <ProfileScreen onBack={() => goBack('Account')} /> : page === 'Payments' ? <PaymentsScreen onBack={() => goBack('Account')} /> : page === 'Privacy' ? <PrivacyScreen onBack={() => goBack('Account')} /> : page === 'Connected' ? <ConnectedAccountsScreen onBack={() => goBack('Account')} /> : page === 'Security' ? <SecuritySettingsScreen onBack={() => goBack('Account')} /> : page === 'Soon' ? <Pending title={soonTitle} message="This section is waiting on its design." actionLabel="Back to account" onAction={() => goBack('Account')} onBack={() => goBack('Account')} /> : page === 'Grades' ? <GradesScreen onBack={() => goBack('Account')} onAssessment={() => { setActiveAssignmentId(undefined); nav('Assessment'); }} onCourses={() => nav('Learning')} /> : page === 'Assessment' ? <AssessmentScreen assignmentId={activeAssignmentId} onBack={() => goBack('Player')} onSubmitted={() => { void detail.refresh(); void learning.refresh(); }} /> : page === 'Conversation' ? <ConversationScreen conversationId={thread} onBack={() => goBack('Inbox')} /> : page === 'Quiz' ? <QuizQuestionScreen quizId={activeQuizId} onBack={() => goBack('Player')} onSubmitted={() => { void detail.refresh(); void learning.refresh(); }} /> : page === 'Checkout' ? <PaymentCheckoutScreen courseCount={cartItems.length} total={totals.total} onBack={() => goBack('Cart')} onPaid={paymentConfirmed} initialOrder={order?.status === 'pending' ? order : undefined} onOrderChange={setOrder} onSupport={openReport} /> : page === 'Notifications' ? <NotificationsScreen onBack={() => goBack('Dashboard')} /> : page === 'Player' ? <CoursePlayerScreen course={course} enrollmentId={activeEnrollment?.id} initialModules={detail.modules} onRefresh={() => Promise.all([detail.refresh(), learning.refresh()])} onProgressChange={() => { void detail.refresh(); void learning.refresh(); }} onCertificates={() => nav('Certificates')} onBack={() => goBack('Dashboard')} onQuiz={qid => { setActiveQuizId(qid); nav('Quiz'); }} onAssignment={aid => { setActiveAssignmentId(aid); nav('Assessment'); }} onReport={openReport} /> : page === 'Result' ? <ResultScreen onBack={() => goBack('Dashboard')} onContinue={() => goBack('Player')} onReview={() => nav('Quiz')} /> : page === 'Receipt' && order ? <PaymentReceivedScreen order={order} onStartLearning={() => reset('Dashboard')} /> : page === 'Certificates' ? <CertificatesScreen onBack={() => goBack('Account')} onLearn={() => nav('Learning')} /> : page === 'Learning' ? <MyCourseScreen enrolments={learning.enrolments} wishlist={wishlist} onRefresh={learning.refresh} onOpen={openCourse} onExplore={() => nav('Explore')} /> : page === 'Inbox' ? <MessagesScreen onOpen={id => { setThread(id); nav('Conversation'); }} onExplore={() => nav('Explore')} /> : page === 'Account' ? <AccountScreen onGrades={() => nav('Grades')} onCertificates={() => nav('Certificates')} onNotifications={() => nav('Notifications')} onHelp={() => nav('Help')} onSoon={title => { if (settingsPages[title]) { nav(settingsPages[title]); return; } setSoonTitle(title); nav('Soon'); }} onLogout={() => setLogoutOpen(true)} onReport={openReport} /> : <StudentHomeScreen recommended={learning.recommended.length ? learning.recommended : courses} categories={catalog.categories} continueLearning={learning.continueLearning} loading={learning.loading} hasUnread={learning.hasUnread} onRefresh={() => Promise.all([learning.refresh(), catalog.refresh()])} onResume={resumeLearning} onExplore={() => nav('Explore')} onCourse={openCourse} onNotifications={() => nav('Notifications')} />
    : role === 'Administrator' ? <AdminDashboardScreen onInstructor={() => {setRole('Instructor'); nav('Dashboard');}} />
    : page === 'Grading' ? <GradingScreen onBack={() => nav('Dashboard')} /> : page === 'Courses' ? <CoursesScreen onSetup={c => { if (c) setInstructorCourse(c); nav('Setup'); }} /> : page === 'Students' ? <InstructorStudentsScreen /> : page === 'Messages' ? <InstructorDiscussionsScreen onBack={() => nav('Dashboard')} /> : page === 'InstructorDiscussions' ? <InstructorDiscussionsScreen onBack={() => nav('More')} /> : page === 'InstructorAnnouncements' ? <InstructorAnnouncementsScreen onBack={() => nav('More')} /> : page === 'InstructorLiveSessions' ? <InstructorLiveSessionsScreen onBack={() => nav('More')} /> : page === 'More' ? <More onStudent={() => {setRole('Student'); nav('Dashboard');}} onAdmin={() => {setRole('Administrator'); nav('Dashboard');}} onDiscussions={() => nav('InstructorDiscussions')} onAnnouncements={() => nav('InstructorAnnouncements')} onLiveSessions={() => nav('InstructorLiveSessions')} /> : page === 'Setup' ? <Setup title={instructorCourse?.title} status={instructorCourse?.status} onBack={() => nav('Courses')} onCurriculum={() => nav('Curriculum')} /> : page === 'Curriculum' ? <CurriculumScreen courseId={instructorCourse?.id} onBack={() => nav('Setup')} onLesson={modId => { setInstructorModuleId(modId); nav('Lesson'); }} /> : page === 'Lesson' ? <Lesson moduleId={instructorModuleId} onBack={() => nav('Curriculum')} /> : <InstructorDashboardScreen onOpenGrading={() => nav('Grading')} />;
  const publicTabs = role === 'Guest' ? guestTabs : role === 'Student' ? studentTabs : undefined;
  const isPublic = publicTabs !== undefined;
  const showPublicTabs = !(['Login', 'SignUp', 'Verify', 'Forgot', 'Sso'] as Page[]).includes(page) && publicTabs?.some(t => t.key === page);
  const tab = tabs.some(x => x.label === page);
  // Edge-to-edge is on, so the app pads itself with the device insets. Each inset takes the colour of what it touches.
  const dark = useColorScheme() === 'dark';
  const glass = useGlass();
  const pageBg = page === 'Onboarding' ? colors.sky : isPublic ? colors.cream : colors.cotton;
  const topBg = page === 'Course' ? colors.sky : pageBg;
  const hasBar = barPages.includes(page) && !(page === 'Cart' && cartItems.length === 0);
  const bottomBg = showPublicTabs && glass ? pageBg : showPublicTabs || page === 'Conversation' ? colors.sand : tab && role === 'Instructor' ? colors.white : hasBar ? colors.barBg : pageBg;
  const canSwipeBack = page !== 'Onboarding' && page !== 'Landing' && !showPublicTabs && !(tab && role === 'Instructor');
  const swipeBack = () => {
    if (page === 'Receipt') { reset('Dashboard'); return; }
    const prev = history.current.pop();
    if (prev && prev !== page) { setPage(prev); return; }
    if (role === 'Student' && page !== 'Dashboard') { setPage('Dashboard'); return; }
    if (role === 'Guest' && page !== 'Landing') { setPage('Landing'); }
  };
  const aiCourse = course ?? learning.enrolments[0]?.course;
  const isEnrolledInAiCourse = !!aiCourse && (page === 'Player' || learning.enrolments.some(e => e.course.id === aiCourse.id));
  const showFloatingAi = role === 'Student' && isEnrolledInAiCourse && (['Dashboard', 'Learning', 'Course', 'Player', 'Grades', 'Certificates'] as Page[]).includes(page);
  return <LaunchIntro><BiometricLockGate signedIn={role !== 'Guest'} onLogout={signOut}><View style={[s.safe, {backgroundColor: pageBg, paddingLeft: insets.left, paddingRight: insets.right}]}><View style={{height: insets.top, backgroundColor: topBg}} /><StatusBar barStyle={dark || page === 'Onboarding' || page === 'Course' ? 'light-content' : 'dark-content'} /><View style={isPublic ? [s.app, s.safePublic] : s.app}><SwipeBack enabled={canSwipeBack} onBack={swipeBack}><ScreenTransition key={`${role}-${page}`}>{screen}</ScreenTransition></SwipeBack>{showFloatingAi && <FloatingAiTutor courseId={aiCourse.id} courseTitle={aiCourse.title} />}{showPublicTabs && publicTabs && <TabBar items={publicTabs} active={page} onSelect={nav} />}{tab && role === 'Instructor' && <View style={s.tabBar}>{tabs.map(t => {const active = page === t.label; return <Pressable key={t.label} style={s.tab} onPress={() => nav(t.label)}><View style={[s.tabIcon, active && s.tabIconActive]}><Text style={[s.tabIconText, active && s.tabIconTextActive]}>{t.icon}</Text></View><Text style={[s.tabLabel, active && s.tabLabelActive]}>{t.label}</Text></Pressable>;})}</View>}</View><View style={{height: showPublicTabs && glass ? 0 : insets.bottom, backgroundColor: bottomBg}} /></View>
    <LogoutSheet visible={logoutOpen} name={learnerName} onCancel={() => setLogoutOpen(false)} onConfirm={signOut} />
    <ReportIssueSheet visible={reportOpen} screenshot={screenshot} page={page} shakeEnabled={shakeEnabled} onShakeEnabled={setShakeEnabled} onContactSupport={() => { setReportOpen(false); if (role === 'Student') nav('Help'); }} onClose={() => setReportOpen(false)} />
  </BiometricLockGate></LaunchIntro>;
}

const s = StyleSheet.create({
  video: {height: 200, borderRadius: 12, backgroundColor: C.blue900, alignItems: 'center', justifyContent: 'center', marginBottom: 16},
  videoPlay: {color: C.white, fontSize: 18, fontWeight: '700'},
  playerTitle: {fontSize: 22, color: C.ink, fontWeight: '800', marginBottom: 8},
  progress: {height: 8, borderRadius: 4, backgroundColor: C.blue100, marginVertical: 16, overflow: 'hidden'},
  progressFill: {height: '100%', width: '30%', backgroundColor: C.blue700},
  question: {fontSize: 22, lineHeight: 30, fontWeight: '700', color: C.ink, marginBottom: 20},
  option: {minHeight: 56, flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderColor: C.line, borderRadius: 12, marginBottom: 12, backgroundColor: C.white},
  optionActive: {borderColor: C.blue700, backgroundColor: C.blue50},
  radio: {fontSize: 20, color: C.blue700, marginRight: 12},
  optionText: {fontSize: 15, color: C.ink, flex: 1},
  resultCircle: {width: 120, height: 120, borderRadius: 60, backgroundColor: C.blue100, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 24},
  resultScore: {fontSize: 32, color: C.blue700, fontWeight: '800'},
  resultTitle: {fontSize: 26, color: C.ink, fontWeight: '800', marginBottom: 12},
  receipt: {flex: 1, padding: 24, justifyContent: 'center'},
  receiptCheck: {width: 72, height: 72, borderRadius: 36, backgroundColor: C.blue100, alignItems: 'center', justifyContent: 'center', marginBottom: 24},
  feedback: {minHeight: 120},
  badgeBox: {padding: 20, borderRadius: 12, backgroundColor: C.blue100},
  safe: {flex: 1, backgroundColor: C.bg}, app: {flex: 1, backgroundColor: C.bg}, content: {padding: 16, paddingBottom: 32}, header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20}, back: {marginRight: 8, padding: 8}, backText: {fontSize: 24, color: C.ink}, eyebrow: {fontSize: 11, letterSpacing: 1.2, color: C.blue700, fontWeight: '700', marginBottom: 4}, title: {fontSize: 27, lineHeight: 34, color: C.ink, fontWeight: '800'}, avatar: {width: 44, height: 44, borderRadius: 22, backgroundColor: C.blue100, alignItems: 'center', justifyContent: 'center'}, avatarText: {color: C.blue900, fontWeight: '800'}, welcome: {backgroundColor: C.blue100, borderRadius: 14, padding: 18, marginBottom: 24}, welcomeTitle: {fontSize: 24, color: C.ink, fontWeight: '800', marginBottom: 5}, grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24}, metric: {width: '47.8%', minHeight: 92, padding: 12, borderRadius: 12, backgroundColor: C.white, borderWidth: 1, borderColor: C.line}, metricLabel: {fontSize: 12, color: C.muted, marginBottom: 8}, metricValue: {fontSize: 24, color: C.ink, fontWeight: '800'}, metricNote: {fontSize: 11, color: C.blue700, marginTop: 4}, card: {backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 24}, cardTitle: {fontSize: 14, color: C.ink, fontWeight: '700'}, chart: {height: 112, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 18}, track: {height: 84, width: 26, justifyContent: 'flex-end', backgroundColor: C.blue50, borderRadius: 5}, bar: {width: '100%', backgroundColor: C.blue600, borderRadius: 5}, days: {flexDirection: 'row', justifyContent: 'space-around', marginTop: 8}, day: {fontSize: 11, color: C.muted}, sectionHead: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8}, sectionTitle: {fontSize: 18, color: C.ink, fontWeight: '800'}, link: {fontSize: 12, color: C.blue700, fontWeight: '700'}, row: {minHeight: 64, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingVertical: 8}, rowIcon: {width: 36, height: 36, borderRadius: 18, backgroundColor: C.blue100, alignItems: 'center', justifyContent: 'center'}, rowIconText: {color: C.blue700, fontWeight: '800'}, rowCopy: {flex: 1, marginLeft: 12}, rowTitle: {fontSize: 14, color: C.ink, fontWeight: '700'}, rowDetail: {fontSize: 11, color: C.muted, marginTop: 3}, badge: {fontSize: 10, color: C.blue700, backgroundColor: C.blue50, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10}, chevron: {fontSize: 17, color: C.muted, marginLeft: 8}, chips: {flexDirection: 'row', gap: 8, marginBottom: 16}, chip: {borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: C.white}, chipActive: {backgroundColor: C.ink, borderColor: C.ink}, chipText: {fontSize: 12, color: C.ink}, chipTextActive: {color: C.white}, button: {height: 52, borderRadius: 10, backgroundColor: C.blue700, alignItems: 'center', justifyContent: 'center', marginTop: 16}, buttonOutline: {backgroundColor: C.white, borderWidth: 1, borderColor: C.blue700}, buttonText: {fontSize: 15, color: C.white, fontWeight: '700'}, buttonOutlineText: {color: C.blue700}, spacer: {height: 24}, intro: {fontSize: 16, color: C.muted, marginBottom: 14}, module: {backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginBottom: 16}, moduleTitle: {fontSize: 14, color: C.ink, fontWeight: '800', marginBottom: 4}, addLesson: {height: 44, borderWidth: 1, borderStyle: 'dashed', borderColor: C.blue600, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 10}, lessonChoice: {height: 56, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 10}, lessonTitle: {fontSize: 15, color: C.ink, fontWeight: '700'}, search: {height: 48, borderWidth: 1, borderColor: C.line, borderRadius: 24, justifyContent: 'center', paddingHorizontal: 16, marginBottom: 12}, muted: {color: C.muted, fontSize: 13}, tabBar: {height: 72, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white, flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8}, tab: {alignItems: 'center', minWidth: 56}, tabIcon: {width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 3}, tabIconActive: {backgroundColor: C.blue700}, tabIconText: {fontSize: 12, color: C.muted, fontWeight: '800'}, tabIconTextActive: {color: C.white}, tabLabel: {fontSize: 10, color: C.muted}, tabLabelActive: {color: C.blue700, fontWeight: '700'}, pending: {flex: 1, justifyContent: 'center', backgroundColor: colors.cream}, safePublic: {backgroundColor: colors.cream}, safeOnboarding: {backgroundColor: colors.sky}});
