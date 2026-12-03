import { PushOptIn } from '../../shared/push-opt-in';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { CUSTOMER_SIGNED_UP_KEY, safeNextUrl } from '../../core/guards/customer-signup-guard';
import { SeoService } from '../../core/seo/seo.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { PUSH_PROMPT_DISMISSED_KEY } from '../../shared/push-prompt';
import { MarketingApiService } from '../../services/marketing-api.service';

type SignupStatus = 'idle' | 'submitting' | 'success' | 'error';

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, PushOptIn, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.scss',
})
export class SignupComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly marketingApi = inject(MarketingApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly analytics = inject(AnalyticsService);

  protected readonly status = signal<SignupStatus>('idle');
  protected readonly statusMessage = signal('');
  protected readonly isSubmitting = computed(() => this.status() === 'submitting');

  protected readonly signupForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ()-]{10,20}$/)]],
    // Texting is opt-in and optional: carriers reject SMS consent that is required to sign up.
    smsConsent: [false],
  });

  ngOnInit(): void {
    this.seo.set({
      title: "Win Prizes & Get Pizza Deals – Mountain Mike's San Jose",
      description:
        "Sign up for text deals, giveaways and bonus prize entries from Mountain Mike's Pizza on Monterey Road, San Jose.",
      path: '/',
    });

    if (localStorage.getItem(CUSTOMER_SIGNED_UP_KEY) === 'true') {
      this.goToNextPage();
    }
  }

  protected submit(): void {
    this.signupForm.markAllAsTouched();

    if (this.signupForm.invalid || this.isSubmitting()) {
      return;
    }

    const { name, phone, smsConsent } = this.signupForm.getRawValue();
    const normalizedPhone = this.normalizePhone(phone);

    if (!normalizedPhone) {
      this.status.set('error');
      this.statusMessage.set('Please enter a valid 10-digit US phone number.');
      return;
    }

    this.status.set('submitting');
    this.statusMessage.set('');

    this.marketingApi
      .signupUser({
        name: name.trim(),
        phone: normalizedPhone,
        smsConsent,
      })
      .subscribe({
        next: (response) => {
          localStorage.setItem(CUSTOMER_SIGNED_UP_KEY, 'true');
          // Counts signups only: never send the name or phone number to analytics.
          this.analytics.event('sign_up', { method: 'phone', sms_consent: smsConsent });
          localStorage.setItem('customer_phone', normalizedPhone);
          // A fresh signup should always be offered notifications on the next page.
          localStorage.removeItem(PUSH_PROMPT_DISMISSED_KEY);
          this.status.set('success');
          this.statusMessage.set(response.message || (smsConsent ? 'You are signed up. Check your phone for a text from us.' : 'You are signed up.'));
          this.signupForm.reset({ name: '', phone: '', smsConsent: false });
          this.goToNextPage();
        },
        error: (error: Error) => {
          this.status.set('error');
          this.statusMessage.set(error.message);
        },
      });
  }

  /** The page the visitor asked for before signing up (from a direct link), otherwise Home. */
  private goToNextPage(): void {
    void this.router.navigateByUrl(safeNextUrl(this.route.snapshot.queryParamMap.get('next')), { replaceUrl: true });
  }

  protected hasError(controlName: 'name' | 'phone'): boolean {
    const control = this.signupForm.controls[controlName];

    return control.invalid && (control.dirty || control.touched);
  }

  private normalizePhone(phone: string): string | null {
    const digits = phone.replace(/\D/g, '');

    if (digits.length === 10) {
      return `+1${digits}`;
    }

    if (digits.length === 11 && digits.startsWith('1')) {
      return `+${digits}`;
    }

    return null;
  }
}
