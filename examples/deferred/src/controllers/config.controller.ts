import { Controller, Get } from '@nestjs/common';
import { RecaptchaSettingsService } from '../recaptcha-settings.service.js';
import type { PublicRecaptchaSettings } from '../recaptcha-settings.service.js';

/**
 * Public config for the UI: current type and site key. Site key is public by design, secret key never leaves the server.
 */
@Controller('api/config')
export class ConfigController {
	constructor(private readonly settingsService: RecaptchaSettingsService) {}

	@Get()
	getConfig(): PublicRecaptchaSettings {
		return this.settingsService.get();
	}
}
