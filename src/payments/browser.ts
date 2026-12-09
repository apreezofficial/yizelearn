import {Linking} from 'react-native';
import {InAppBrowser} from 'react-native-inappbrowser-reborn';

export function securePaymentUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('The payment service returned an invalid secure URL.');
  return url.href;
}
export async function openPaymentBrowser(value: string) {
  const url = securePaymentUrl(value);
  if (!await InAppBrowser.isAvailable()) throw new Error('The in-app payment browser is unavailable. Install or enable a supported browser and try again.');
  const listener = Linking.addEventListener('url', ({url: returned}) => {
    if (returned.split('?')[0] === 'yizelearn://payment') InAppBrowser.close();
  });
  try {
    await InAppBrowser.open(url, {
      dismissButtonStyle: 'done', preferredBarTintColor: '#132A46', preferredControlTintColor: '#FFFFFF',
      toolbarColor: '#132A46', navigationBarColor: '#132A46', showTitle: true,
      enableUrlBarHiding: false, enableDefaultShare: false, ephemeralWebSession: true,
    });
  } finally {listener.remove();}
}
