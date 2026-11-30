import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { GoogleRecaptchaModule } from '@nestlab/google-recaptcha';
import type { Request } from 'express';
import { AdminController } from './controllers/admin.controller.js';
import { ConfigController } from './controllers/config.controller.js';
import { FeedbackController } from './controllers/feedback.controller.js';
import { RecaptchaExceptionFilter } from './recaptcha-exception.filter.js';
import { RecaptchaSettingsService } from './recaptcha-settings.service.js';

@Module({
	imports: [
		// UI: examples/deferred/public/index.html
		ServeStaticModule.forRoot({
			rootPath: join(import.meta.dirname, '..', 'public'),
			exclude: ['/api/{*path}'],
		}),
		// No type and keys at startup: they are set later via RecaptchaConfigRef.setOptions() (see RecaptchaSettingsService).
		GoogleRecaptchaModule.forRootDeferred({
			// Token is sent by the UI in the "Recaptcha" header (header names are lower-cased).
			response: (req: Request) => req.headers.recaptcha?.toString(),
			remoteIp: (req: Request) => req.ip,
			// Until keys are set, protected routes fail with GoogleRecaptchaException (`not-configured`).
			// Use 'skip' to let requests through instead.
			whenNotConfigured: 'reject',
			// The type is switched at runtime and FeedbackController has @Recaptcha({ action }):
			// for v2 (no action in its response) the check is skipped instead of failing with `unsupported-check`.
			unsupportedChecks: 'ignore',
			debug: process.env.RECAPTCHA_DEBUG === 'true',
		}),
	],
	controllers: [ConfigController, AdminController, FeedbackController],
	providers: [RecaptchaSettingsService, { provide: APP_FILTER, useClass: RecaptchaExceptionFilter }],
})
export class AppModule {}
