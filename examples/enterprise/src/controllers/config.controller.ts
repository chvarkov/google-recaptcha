import { Controller, Get } from '@nestjs/common';
import { requireEnv } from '../env.js';

/**
 * Public config for the UI. Site key is public by design, API key never leaves the server.
 */
@Controller('api/config')
export class ConfigController {
	private readonly siteKey = requireEnv('RECAPTCHA_ENTERPRISE_SITE_KEY');

	@Get()
	getConfig(): { type: 'enterprise'; siteKey: string } {
		return { type: 'enterprise', siteKey: this.siteKey };
	}
}
