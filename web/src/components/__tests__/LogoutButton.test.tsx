import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {LogoutButton} from '../LogoutButton';
import {logOut} from '@/lib/session';

const mockReplace = jest.fn();
const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({useRouter: () => ({replace: mockReplace, refresh: mockRefresh})}));
jest.mock('@/lib/session', () => ({logOut: jest.fn()}));
jest.mock('../WorkspaceIcon', () => ({WorkspaceIcon: () => null}));
jest.mock('react-dom', () => ({createPortal: (children: unknown) => children}));

let tree: ReactTestRenderer;
const focus = jest.fn();
const showModal = jest.fn();
const close = jest.fn();
const button = (label: string) => tree.root.findAllByType('button').find(b => b.children.join('') === label)!;
beforeEach(async () => {
  jest.clearAllMocks();
  Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true, document: {body: {}}});
  await act(async () => {
    tree = create(<LogoutButton />, {createNodeMock: node => node.type === 'dialog' ? {showModal, close, open: false} : {focus}});
  });
});
afterEach(async () => {await act(async () => tree.unmount());});
const open = async () => {await act(async () => button('Log out').props.onClick());};

test('opening and cancelling preserves the session and returns focus', async () => {
  await open();
  expect(showModal).toHaveBeenCalled();
  expect(logOut).not.toHaveBeenCalled();
  await act(async () => button('Stay logged in').props.onClick());
  expect(logOut).not.toHaveBeenCalled();
  expect(tree.root.findAllByType('dialog')).toHaveLength(0);
  expect(focus).toHaveBeenCalled();
});

test('Escape cancels without signing out', async () => {
  await open();
  const preventDefault = jest.fn();
  await act(async () => tree.root.findByType('dialog').props.onCancel({preventDefault}));
  expect(preventDefault).toHaveBeenCalled();
  expect(logOut).not.toHaveBeenCalled();
});

test('confirm signs out once, blocks repeat clicks and redirects', async () => {
  let finish!: () => void;
  jest.mocked(logOut).mockImplementationOnce(() => new Promise<void>(resolve => {finish = resolve;}));
  await open();
  const confirm = tree.root.findAllByType('button').at(-1)!;
  await act(async () => {confirm.props.onClick(); confirm.props.onClick();});
  expect(logOut).toHaveBeenCalledTimes(1);
  expect(button('Stay logged in').props.disabled).toBe(true);
  await act(async () => {finish();});
  expect(mockReplace).toHaveBeenCalledWith('/login');
  expect(mockRefresh).toHaveBeenCalled();
});

test('a failed sign-out leaves a retryable error', async () => {
  jest.mocked(logOut).mockRejectedValueOnce(new Error('storage unavailable'));
  await open();
  await act(async () => tree.root.findAllByType('button').at(-1)!.props.onClick());
  expect(tree.root.findByProps({role: 'alert'}).children.join('')).toContain('Please try again');
  expect(button('Stay logged in').props.disabled).toBe(false);
  expect(mockReplace).not.toHaveBeenCalled();
});
