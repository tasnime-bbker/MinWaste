import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { app } from 'firebase-admin';
import { FIREBASE_ADMIN } from './firebase-admin.provider';

@Injectable()
export class FirebaseAuthService {
  constructor(@Inject(FIREBASE_ADMIN) private readonly firebaseApp: app.App) {}

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async withTimeout<T>(
    promise: Promise<T>,
    ms: number,
    label: string,
  ): Promise<T> {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(
          () => reject(new Error(`${label} timed out after ${ms}ms`)),
          ms,
        ),
      ),
    ]);
  }

  async verifyIdToken(idToken: string) {
    try {
      // A first call can fail transiently on cold start; retry once before returning 401.
      return await this.withTimeout(
        this.firebaseApp.auth().verifyIdToken(idToken),
        12000,
        'Firebase token verification',
      );
    } catch (e: any) {
      const code = e?.code ?? e?.errorInfo?.code;
      console.warn(
        '[FirebaseAuthService] verifyIdToken first attempt failed:',
        code ?? e?.message ?? e,
      );

      try {
        await this.delay(250);
        return await this.withTimeout(
          this.firebaseApp.auth().verifyIdToken(idToken),
          12000,
          'Firebase token verification retry',
        );
      } catch (retryError: any) {
        const retryCode = retryError?.code ?? retryError?.errorInfo?.code;
        console.warn(
          '[FirebaseAuthService] verifyIdToken retry failed:',
          retryCode ?? retryError?.message ?? retryError,
        );
        throw new UnauthorizedException('Invalid Firebase token');
      }
    }
  }
}
