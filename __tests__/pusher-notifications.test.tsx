import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AppState } from 'react-native';
import { usePusherNotifications } from '../src/realtime/usePusherNotifications';
import { PUSHER_CONFIG } from '../src/realtime/config';
import { subscribeNotifications } from '../src/realtime/notification-events';

const mockInit = jest.fn<Promise<void>, [unknown]>(async () => undefined);
const mockClient = {
  init: mockInit,
  subscribe: jest.fn(async () => undefined),
  connect: jest.fn(async () => undefined),
  unsubscribe: jest.fn(async () => undefined),
  disconnect: jest.fn(async () => undefined),
  reset: jest.fn(async () => undefined),
};
let mockSessionEnded: () => void = () => undefined;
const mockAuthorize = jest.fn<Promise<{ auth: string }>, unknown[]>(
  async () => ({ auth: 'unit-key:signature' }),
);
jest.mock('../src/realtime/load-pusher', () => ({
  loadPusher: async () => ({ Pusher: { getInstance: () => mockClient } }),
}));
jest.mock('../src/realtime/config', () => ({
  PUSHER_CONFIG: {
    enabled: true,
    appKey: 'unit-key',
    cluster: 'eu',
    authorizationPath: '/realtime/pusher/auth',
  },
}));
jest.mock('../src/realtime/session-adapter', () => ({
  canUseRealtimeSession: () => true,
  authorizeNotificationChannel: (...args: unknown[]) => mockAuthorize(...args),
  onSessionEnded: (fn: () => void) => {
    mockSessionEnded = fn;
    return () => undefined;
  },
}));
const user = '11111111-1111-4111-8111-111111111111';
function Harness({ id }: { id?: string }) {
  usePusherNotifications(id);
  return null;
}
async function settle() {
  for (let i = 0; i < 20; i++) {
    await Promise.resolve();
  }
}
let tree: renderer.ReactTestRenderer;
beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(AppState, 'currentState', {
    value: 'active',
    configurable: true,
  });
  jest.clearAllMocks();
  PUSHER_CONFIG.enabled = true;
});
afterEach(async () => {
  if (tree) {
    await act(async () => {
      tree.unmount();
      await settle();
    });
  }
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});
it('does not initialize a socket before public configuration is enabled', async () => {
  PUSHER_CONFIG.enabled = false;
  await act(async () => {
    tree = renderer.create(<Harness id={user} />);
    await settle();
  });
  expect(mockInit).not.toHaveBeenCalled();
});
it('authorizes only the signed-in private channel and invalidates REST once for an event burst', async () => {
  await act(async () => {
    tree = renderer.create(<Harness id={user} />);
    await settle();
  });
  await act(settle);
  expect(mockClient.subscribe).toHaveBeenCalledWith({
    channelName: `private-user.${user}`,
  });
  expect(mockClient.connect).toHaveBeenCalledTimes(1);
  const options = mockInit.mock.calls[0][0] as unknown as {
    onAuthorizer: (channel: string, socket: string) => Promise<unknown>;
    onEvent: (event: { channelName: string; eventName: string }) => void;
  };
  await expect(
    options.onAuthorizer('private-user.someone-else', '1.2'),
  ).rejects.toThrow();
  expect(mockAuthorize).not.toHaveBeenCalled();
  await options.onAuthorizer(`private-user.${user}`, '1.2');
  expect(mockAuthorize).toHaveBeenCalledWith(
    '/realtime/pusher/auth',
    '1.2',
    `private-user.${user}`,
  );
  jest.runOnlyPendingTimers();
  const listener = jest.fn();
  const off = subscribeNotifications(listener);
  options.onEvent({
    channelName: 'private-user.other',
    eventName: 'notification.created',
  });
  jest.advanceTimersByTime(250);
  expect(listener).not.toHaveBeenCalled();
  options.onEvent({
    channelName: `private-user.${user}`,
    eventName: 'notification.created',
  });
  options.onEvent({
    channelName: `private-user.${user}`,
    eventName: 'notification.updated',
  });
  jest.advanceTimersByTime(250);
  expect(listener).toHaveBeenCalledTimes(1);
  off();
  await act(async () => {
    mockSessionEnded();
    await settle();
  });
  expect(mockClient.unsubscribe).toHaveBeenCalledWith({
    channelName: `private-user.${user}`,
  });
  expect(mockClient.disconnect).toHaveBeenCalled();
  await expect(
    options.onAuthorizer(`private-user.${user}`, '1.3'),
  ).rejects.toThrow();
});
it('closes a subscription when the app backgrounds', async () => {
  let change: (state: string) => void = () => undefined;
  const spy = jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_, fn) => {
      change = fn as typeof change;
      return { remove: jest.fn() };
    });
  await act(async () => {
    tree = renderer.create(<Harness id={user} />);
    await settle();
  });
  await act(settle);
  await act(async () => {
    change('background');
    await settle();
  });
  expect(mockClient.disconnect).toHaveBeenCalled();
  spy.mockRestore();
});
