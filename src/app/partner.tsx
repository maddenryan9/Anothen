import { Redirect, useLocalSearchParams } from 'expo-router';

// Old partner links (/partner?code=…) now open the "Growing with" screens.
export default function Partner() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return code ? <Redirect href={{ pathname: '/join/[code]', params: { code } }} /> : <Redirect href="/circle" />;
}
