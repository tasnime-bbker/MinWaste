import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { filter, take, timeout } from 'rxjs/operators';
import { FirebaseAuthService } from '../../core/auth/firebase-auth.service';

@Injectable({ providedIn: 'root' })
export class AdminDashboardResolver implements Resolve<Promise<boolean>> {
  constructor(private readonly auth: FirebaseAuthService) {}

  async resolve(): Promise<boolean> {
    await firstValueFrom(
      this.auth.user$.pipe(filter(Boolean), take(1), timeout(10000)),
    );

    await this.auth.getValidIdToken(true);
    return true;
  }
}
