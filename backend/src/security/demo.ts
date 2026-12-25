import { randomBytes, randomInt, createHash, timingSafeEqual } from 'node:crypto';

export function assertDemoEnvironment(env = process.env.NODE_ENV || 'development'): void {
  if (!['development', 'test'].includes(env)) {
    throw new Error('AapniDukan is a local demonstration only. Production is disabled until real OTP delivery, payment verification, and deployment security review are implemented.');
  }
}
export function devSecret(value: string | undefined): string {
  if (!value || value.length < 32 || value.startsWith('replace-with-')) return randomBytes(48).toString('hex');
  return value;
}
type Purpose = 'registration' | 'reset';
type Challenge = { digest: Buffer; expires: number; attempts: number; issued: number };
type ResetGrant = { userId: string; expires: number };
const digest = (value: string) => createHash('sha256').update(value).digest();

export class DemoVerification {
  private challenges = new Map<string, Challenge>();
  private grants = new Map<string, ResetGrant>();
  constructor(private now: () => number = Date.now, private maxEntries = 10000) {}
  private key(purpose: Purpose, contact: string): string { return purpose + ':' + contact; }
  private prune(): void {
    const now = this.now();
    for (const [key, value] of this.challenges) if (value.expires <= now) this.challenges.delete(key);
    for (const [key, value] of this.grants) if (value.expires <= now) this.grants.delete(key);
  }
  issue(purpose: Purpose, contact: string): string {
    this.prune();
    const key = this.key(purpose, contact);
    const old = this.challenges.get(key);
    if ((old && this.now() - old.issued < 60000) || this.challenges.size >= this.maxEntries) {
      throw new Error('Please wait before requesting another code');
    }
    const code = randomInt(100000, 1000000).toString();
    this.challenges.set(key, {digest: digest(code), expires: this.now() + 600000, attempts: 0, issued: this.now()});
    return code;
  }
  consume(purpose: Purpose, contact: string, code: string): boolean {
    this.prune();
    const key = this.key(purpose, contact);
    const entry = this.challenges.get(key);
    if (!entry) return false;
    if (!timingSafeEqual(entry.digest, digest(code))) {
      entry.attempts++;
      if (entry.attempts >= 5) this.challenges.delete(key);
      return false;
    }
    this.challenges.delete(key);
    return true;
  }
  grantReset(userId: string): string {
    this.prune();
    if (this.grants.size >= this.maxEntries) throw new Error('Too many active reset requests');
    const token = randomBytes(32).toString('hex');
    this.grants.set(digest(token).toString('hex'), {userId, expires: this.now() + 300000});
    return token;
  }
  consumeReset(token: string): string | null {
    this.prune();
    const key = digest(token).toString('hex');
    const entry = this.grants.get(key);
    if (!entry) return null;
    this.grants.delete(key);
    return entry.userId;
  }
}


type Session = { userId: string; refreshId: string; expires: number };
export class DemoSessions {
  private entries = new Map<string, Session>();
  constructor(private now: () => number = Date.now, private maxEntries = 10000) {}
  private prune(): void {
    for (const [id, entry] of this.entries) if (entry.expires <= this.now()) this.entries.delete(id);
  }
  create(userId: string): {sessionId:string;refreshId:string} {
    this.prune();
    if(this.entries.size>=this.maxEntries) throw new Error('Too many sessions');
    const sessionId=randomBytes(32).toString('hex'),refreshId=randomBytes(32).toString('hex');
    this.entries.set(sessionId,{userId,refreshId,expires:this.now()+7*86400000});
    return {sessionId,refreshId};
  }
  active(sessionId: string,userId: string): boolean {
    this.prune();return this.entries.get(sessionId)?.userId===userId;
  }
  rotate(sessionId: string,userId: string,refreshId: string): string|null {
    this.prune();
    const entry=this.entries.get(sessionId);
    if(!entry || entry.userId!==userId || entry.refreshId!==refreshId)return null;
    const next=randomBytes(32).toString('hex');entry.refreshId=next;return next;
  }
  revoke(sessionId: string): void {this.entries.delete(sessionId);}
  revokeUser(userId: string): void {for(const [id,entry] of this.entries)if(entry.userId===userId)this.entries.delete(id);}
}
export const demoSessions=new DemoSessions();
