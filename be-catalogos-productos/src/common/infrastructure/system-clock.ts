import type { Clock } from '../application/clock.port';

/** Reloj del sistema. */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
