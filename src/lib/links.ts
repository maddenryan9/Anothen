import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

// Public pages on anothen.app (landing/ in this repo, deployed from main).
export const PRIVACY_URL = 'https://www.anothen.app/privacy';
export const SUPPORT_URL = 'https://www.anothen.app/support';
export const SUPPORT_EMAIL = 'ryan@anothen.app';

/** Opens a page over the app (a new tab on web). */
export const openPage = (url: string) => { WebBrowser.openBrowserAsync(url).catch(() => Linking.openURL(url).catch(() => {})); };
