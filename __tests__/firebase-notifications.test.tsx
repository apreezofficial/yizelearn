import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import {PermissionsAndroid, Platform} from 'react-native';
import {request} from '../src/api/client';
import {disconnectPush, useFirebaseNotifications} from '../src/realtime/useFirebaseNotifications';
import * as messaging from '@react-native-firebase/messaging';

jest.mock('../src/realtime/load-firebase', () => ({loadFirebaseMessaging: async () => require('@react-native-firebase/messaging')}));
jest.mock('../src/api/client', () => ({request: jest.fn(async () => ({id: 'device-1'}))}));
jest.mock('../src/api/session', () => ({session: {isSignedIn: () => true}}));
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})), getToken: jest.fn(async () => 'firebase-device-token'),
  deleteToken: jest.fn(async () => {}), getInitialNotification: jest.fn(async () => null),
  onMessage: jest.fn(() => jest.fn()), onNotificationOpenedApp: jest.fn(() => jest.fn()),
  onTokenRefresh: jest.fn(() => jest.fn()),
}));
function Harness({userId}: {userId?: string}) {useFirebaseNotifications(userId, jest.fn()); return null;}
let tree: ReactTestRenderer;
beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(Platform, 'OS', {configurable: true, value: 'android'});
  Object.defineProperty(Platform, 'Version', {configurable: true, value: 36});
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
});
afterEach(async () => {if (tree) {await act(async () => tree.unmount());} jest.restoreAllMocks();});
test('registers a real FCM token after notification permission is granted', async () => {
  await act(async () => {tree = create(<Harness userId="learner-1" />);});
  expect(request).toHaveBeenCalledWith('/me/devices', {method: 'POST', body: {
    platform: 'android', pushToken: 'firebase-device-token', deviceName: 'yizelearn Android',
  }});
  await disconnectPush();
  expect(request).toHaveBeenCalledWith('/me/devices/device-1', {method: 'DELETE'});
  expect(messaging.deleteToken).toHaveBeenCalled();
});
test('does not obtain or register a push token when permission is denied', async () => {
  jest.mocked(PermissionsAndroid.request).mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);
  await act(async () => {tree = create(<Harness userId="learner-1" />);});
  expect(messaging.getToken).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
});
test('does not request notification permission for signed-out users', async () => {
  await act(async () => {tree = create(<Harness />);});
  expect(PermissionsAndroid.request).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
});
