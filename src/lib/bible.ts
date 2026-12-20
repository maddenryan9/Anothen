import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Book text is served next to the web app; the phone apps fetch it from the live site.
const BASE = Platform.OS === 'web' ? '' : 'https://anothen-app.vercel.app';
type Book = { book: string; chapters: [number, string][][] };
const mem = new Map<string, Promise<Book>>();

function loadBook(slug: string): Promise<Book> {
  let p = mem.get(slug);
  if (!p) {
    const key = `bible-bsb-${slug}`;
    p = (async () => {
      const cached = Platform.OS === 'web' ? null : await AsyncStorage.getItem(key).catch(() => null);
      if (cached) return JSON.parse(cached) as Book;
      const res = await fetch(`${BASE}/bible/${slug}.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (Platform.OS !== 'web') AsyncStorage.setItem(key, text).catch(() => {});
      return JSON.parse(text) as Book;
    })();
    p.catch(() => mem.delete(slug));
    mem.set(slug, p);
  }
  return p;
}

/** Verses of one chapter, or null while loading. */
export function useChapter(slug: string, ch: number) {
  const [state, setState] = useState<{ key: string; verses?: [number, string][]; error?: boolean }>({ key: '' });
  const key = `${slug}:${ch}`;
  useEffect(() => {
    let live = true;
    loadBook(slug).then(
      (b) => { if (live) setState({ key, verses: b.chapters[ch - 1] ?? [] }); },
      () => { if (live) setState({ key, error: true }); },
    );
    return () => { live = false; };
  }, [slug, ch, key]);
  return state.key === key ? state : { key, verses: undefined, error: false };
}
