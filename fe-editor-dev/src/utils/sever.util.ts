'use server';

import { cookies } from 'next/headers';
import { CookieNames } from '@/enums/global.enum';
import type { Session } from '@/interfaces/global.interface';
import { parser } from './common.util';

export async function getSession(): Promise<Session | null> {
  try {
    const cookie = cookies();
    const session = (await cookie).get(CookieNames.SESSION)?.value;
    return parser<Session>(session);
  } catch {
    return null;
  }
}
