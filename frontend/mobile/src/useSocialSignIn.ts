import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import type { SocialProvider } from './api';

if (Platform.OS === 'web') WebBrowser.maybeCompleteAuthSession();

const googleWebId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';
const googleAndroidId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '';
const googleIosId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '';
const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID || '';
const googleConfigured = Boolean(Platform.OS === 'web' ? googleWebId : Platform.OS === 'ios' ? googleIosId : googleAndroidId);
const redirect = { scheme: 'musa', path: 'auth' };

export function useSocialSignIn(onCredential: (provider: SocialProvider, credential: string) => void) {
  const [error, setError] = useState('');
  const [googleRequest, googleResponse, promptGoogle] = Google.useIdTokenAuthRequest({
    webClientId: googleWebId, androidClientId: googleAndroidId, iosClientId: googleIosId,
    scopes: ['openid', 'profile', 'email'], selectAccount: true,
  }, redirect);
  const [facebookRequest, facebookResponse, promptFacebook] = Facebook.useAuthRequest({
    clientId: facebookAppId, scopes: ['public_profile', 'email'], responseType: AuthSession.ResponseType.Token,
  }, redirect);

  useEffect(() => {
    if (googleResponse?.type === 'success') {
      const idToken = googleResponse.params.id_token;
      if (idToken) { setError(''); onCredential('google', idToken); }
      else setError('Google no devolvió un token válido. Revisa la configuración OAuth.');
    } else if (googleResponse?.type === 'error') setError('Google no pudo completar el inicio de sesión.');
  }, [googleResponse]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (facebookResponse?.type === 'success') {
      const accessToken = facebookResponse.authentication?.accessToken || facebookResponse.params.access_token;
      if (accessToken) { setError(''); onCredential('facebook', accessToken); }
      else setError('Facebook no devolvió un token válido. Revisa la configuración OAuth.');
    } else if (facebookResponse?.type === 'error') setError('Facebook no pudo completar el inicio de sesión.');
  }, [facebookResponse]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start(provider: SocialProvider) {
    setError('');
    try { if (provider === 'google') await promptGoogle(); else await promptFacebook(); }
    catch { setError('No se pudo abrir el inicio de sesión. Inténtalo otra vez.'); }
  }

  return {
    error, start,
    google: googleConfigured && Boolean(googleRequest),
    facebook: Boolean(facebookAppId) && Boolean(facebookRequest),
    configured: googleConfigured && Boolean(facebookAppId),
  };
}
