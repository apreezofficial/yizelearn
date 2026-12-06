/** Public Pusher Channels settings. Never put an app secret here. Enable after backend authorization is deployed. */
export const PUSHER_CONFIG = {
  enabled: false,
  appKey: '',
  cluster: '',
  authorizationPath: '/realtime/pusher/auth',
};
