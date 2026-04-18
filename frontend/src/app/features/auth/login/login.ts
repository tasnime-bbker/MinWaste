import { Component, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FirebaseAuthService } from '../../../core/auth/firebase-auth.service';
import { MessageSocketService } from '../../../services/message-socket.service';
import { Apollo, gql } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';

const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      displayName
    }
  }
`;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class LoginPage {
  email = '';
  password = '';
  loading = false;
  error: string | null = null;

  constructor(
    private auth: FirebaseAuthService,
    private router: Router,
    private route: ActivatedRoute,
    private apollo: Apollo,
    private ngZone: NgZone,
    private readonly messageSocket: MessageSocketService,
  ) {}

  /** After login, honor `?returnUrl=/admin` from route guards (safe internal paths only). */
  private postLoginUrl(): string {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl')?.trim() ?? '';
    if (
      raw.startsWith('/') &&
      !raw.startsWith('//') &&
      !raw.includes('://')
    ) {
      return raw;
    }
    return '/profile';
  }

  private toUserFacingAuthError(e: unknown): string {
    const err = e as { code?: string; message?: string } | null;
    const code = err?.code ?? '';
    const message = err?.message ?? '';

    if (message.toLowerCase().includes('firebase non configur')) {
      return 'Firebase n\'est pas configuré. Démarrez le backend, complétez la config web Firebase côté serveur (apiKey, appId, messagingSenderId, projectId), puis redémarrez et rechargez la page.';
    }

    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-login-credentials':
        return 'Email ou mot de passe invalide.';
      case 'auth/too-many-requests':
        return 'Trop de tentatives. Réessaie dans quelques minutes.';
      case 'auth/network-request-failed':
        return 'Problème réseau. Vérifie ta connexion et réessaie.';
      default:
        return message || 'Connexion impossible pour le moment.';
    }
  }

  async submit() {
    this.loading = true;
    this.error = null;
    try {
      const email = this.email.trim();
      const password = this.password.trim();

      console.log('Submitting login with:', { email, password: '***' });

      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid email address');
      }

      if (!this.auth.isConfigured()) {
        throw new Error(
          this.auth.getConfigurationError() ??
            'Firebase n\'est pas configuré correctement.',
        );
      }

      await this.auth.login(email, password);

      // ✅ Wait for userId to be retrieved and stored BEFORE navigation
      try {
        const userInfo = await this.auth.getUserInfoForDB();
        const res = await firstValueFrom(
          this.apollo.query({
            query: ME_QUERY,
            fetchPolicy: 'no-cache',
            context: {
              headers: {
                Authorization: `Bearer ${userInfo.token}`,
              } as any,
            },
          }),
        );
        const dbId = (res.data as { me?: { id?: string } })?.me?.id;
        if (dbId) {
          localStorage.setItem('userId', dbId);
          this.messageSocket.ensureSocketConnected();
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Backend user upsert failed (non-blocking):', e);
      }

      // ✅ Navigate AFTER userId is stored
      this.ngZone.run(() =>
        this.router.navigateByUrl(this.postLoginUrl(), { replaceUrl: true }),
      );
    } catch (e: unknown) {
      this.error = this.toUserFacingAuthError(e);
    } finally {
      this.loading = false;
    }
  }

  async google() {
    this.loading = true;
    this.error = null;
    try {
      if (!this.auth.isConfigured()) {
        throw new Error(
          this.auth.getConfigurationError() ??
            'Firebase n\'est pas configuré correctement.',
        );
      }

      await this.auth.loginWithGoogle();

      // ✅ Wait for userId to be retrieved and stored BEFORE navigation
      try {
        const userInfo = await this.auth.getUserInfoForDB();
        const res = await firstValueFrom(
          this.apollo.query({
            query: ME_QUERY,
            fetchPolicy: 'no-cache',
            context: {
              headers: {
                Authorization: `Bearer ${userInfo.token}`,
              } as any,
            },
          }),
        );
        const dbId = (res.data as { me?: { id?: string } })?.me?.id;
        if (dbId) {
          localStorage.setItem('userId', dbId);
          this.messageSocket.ensureSocketConnected();
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Backend user upsert failed (non-blocking):', e);
      }

      // ✅ Navigate AFTER userId is stored
      this.ngZone.run(() =>
        this.router.navigateByUrl(this.postLoginUrl(), { replaceUrl: true }),
      );
    } catch (e: unknown) {
      this.error = this.toUserFacingAuthError(e);
    } finally {
      this.loading = false;
    }
  }
}