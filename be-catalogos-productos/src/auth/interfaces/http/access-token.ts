import { BEARER_PREFIX } from '../../../common/constants';
import { CookieName, HeaderName } from '../../../common/enums';
import type { RequestWithActor } from './request-with-actor';

/** Access token de la cookie o, para clientes sin cookies, del header Bearer (ADR-005). */
export function accessTokenOf(req: RequestWithActor): string | undefined {
  const fromCookie = req.cookies[CookieName.Access];
  if (fromCookie) return fromCookie;
  const header = req.header(HeaderName.Authorization);
  return header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length) : undefined;
}
