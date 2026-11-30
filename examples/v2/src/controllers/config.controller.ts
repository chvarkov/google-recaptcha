import { Controller, Get } from '@nestjs/common';
import { requireEnv } from '../env.js';

/**
 * Public config for the UI. Site key is public by design, secret key never leaves the server.
 */
@Controller('api/config')
export class ConfigController {
	private readonly siteKey = requireEnv('RECAPTCHA_SITE_KEY');

	@Get()
	getConfig(): { type: 'v2'; siteKey: string } {
		return { type: 'v2', siteKey: this.siteKey };
	}
}
