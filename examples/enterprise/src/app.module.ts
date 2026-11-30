import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { GoogleRecaptchaModule } from '@nestlab/google-recaptcha';
import type { Request } from 'express';
import { AuthController } from './controllers/auth.controller.js';
import { ConfigController } from './controllers/config.controller.js';
import { requireEnv } from './env.js';
import { FeedbackController } from './controllers/feedback.controller.js';
import { FeedbackService } from './feedback.service.js';
import { RecaptchaExceptionFilter } from './recaptcha-exception.filter.js';

@Module({
	imports: [
		// UI: examples/enterprise/public/index.html
		ServeStaticModule.forRoot({
			rootPath: join(import.meta.dirname, '..', 'public'),
			exclude: ['/api/{*path}'],
		}),
		GoogleRecaptchaModule.forRoot({
			type: 'enterprise',
			enterprise: {
				projectId: requireEnv('RECAPTCHA_ENTERPRISE_PROJECT_ID'),
				siteKey: requireEnv('RECAPTCHA_ENTERPRISE_SITE_KEY'),
				apiKey: requireEnv('RECAPTCHA_ENTERPRISE_API_KEY'),
			},
			// Token is sent by the UI in the "Recaptcha" header (header names are lower-cased).
			response: (req: Request) => req.headers.recaptcha?.toString(),
			remoteIp: (req: Request) => req.ip,
			// Defaults for every check. Can be overridden per route: @Recaptcha({ action, score }).
			actions: ['login', 'feedback'],
			score: 0.5,
			debug: process.env.RECAPTCHA_DEBUG === 'true',
		}),
	],
	controllers: [ConfigController, AuthController, FeedbackController],
	providers: [FeedbackService, { provide: APP_FILTER, useClass: RecaptchaExceptionFilter }],
})
export class AppModule {}
