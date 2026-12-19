// Safe-area insets come from native measurements, which Jest doesn't have; use the library's mock.
jest.mock('@react-native-community/netinfo', () => ({addEventListener: () => () => {}, fetch: () => Promise.resolve({isConnected: true})}));
jest.mock('@react-native-documents/picker', () => ({pick: jest.fn(), types: {}, errorCodes: {}, isErrorWithCode: () => false}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
// Shake detection and screen capture are native-only; stub them so the app renders in Jest.
jest.mock('react-native-shake', () => ({__esModule: true, default: {addListener: () => ({remove: jest.fn()})}}));
jest.mock('react-native-view-shot', () => ({captureScreen: jest.fn(() => Promise.resolve('file://screenshot.png'))}));
// Liquid Glass and haptics are native-only; render plain views and skip the taps in Jest.
jest.mock('react-native-biometrics', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      isSensorAvailable: jest.fn(() => Promise.resolve({available: true, biometryType: 'FaceID'})),
      simplePrompt: jest.fn(() => Promise.resolve({success: true})),
    })),
    BiometryTypes: {FaceID: 'FaceID', TouchID: 'TouchID', Biometrics: 'Biometrics'},
  };
});
jest.mock('@callstack/liquid-glass', () => {
  const {View} = require('react-native');
  return {LiquidGlassView: View, LiquidGlassContainerView: View, isLiquidGlassSupported: false};
});
jest.mock('react-native-haptic-feedback', () => ({__esModule: true, default: {trigger: jest.fn()}, HapticFeedbackTypes: {}}));
// Tests never reach the real backend: any request fails as if offline, unless a test installs its own fetch.
global.fetch = jest.fn(() => Promise.reject(new Error('offline')));

jest.mock('react-native-inappbrowser-reborn', () => ({InAppBrowser: {isAvailable: jest.fn(async () => true), open: jest.fn(async () => ({type: 'dismiss'})), close: jest.fn()}}));
jest.mock('@react-native-clipboard/clipboard', () => ({__esModule:true,default:{getString:jest.fn(async()=> '')}}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async k => (store.has(k) ? store.get(k) : null)),
      setItem: jest.fn(async (k, v) => { store.set(k, v); }),
      removeItem: jest.fn(async k => { store.delete(k); }),
    },
  };
});
jest.mock('react-native-video', () => {
  const {View} = require('react-native');
  return {__esModule: true, default: View};
});
