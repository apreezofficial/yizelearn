// Delay native module loading until realtime has real configuration and an authenticated user.
export const loadPusher = () => import('@pusher/pusher-websocket-react-native');
