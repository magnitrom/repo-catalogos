import type { RequestWithId } from '../../../common/http/request-id.middleware';
import type { Actor } from '../../domain/user';

export interface RequestWithActor extends RequestWithId {
  actor: Actor;
  cookies: Record<string, string | undefined>;
}
