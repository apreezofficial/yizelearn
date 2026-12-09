/**
 * @format
 */

import { AppRegistry, Platform } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Register before React mounts so background notification payloads can be handled.
if (Platform.OS === 'android') {
  const {getMessaging, setBackgroundMessageHandler} = require('@react-native-firebase/messaging');
  setBackgroundMessageHandler(getMessaging(), async () => {
    // FCM displays notification payloads while backgrounded; REST is refreshed on resume.
  });
}

AppRegistry.registerComponent(appName, () => App);
