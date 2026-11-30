import { Body, Controller, Delete, Put } from '@nestjs/common';
import { RecaptchaSettingsService } from '../recaptcha-settings.service.js';
import type { PublicRecaptchaSettings, RecaptchaSettingsDto } from '../recaptcha-settings.service.js';

/**
 * Admin API for reCAPTCHA settings (current settings: `GET /api/config`).
 * WARNING: not protected to keep the example short. In a real app, put it behind authentication / an admin role.
 */
@Controller('api/admin/recaptcha')
export class AdminController {
	constructor(private readonly settingsService: RecaptchaSettingsService) {}

	@Put()
	set(@Body() body: RecaptchaSettingsDto): Promise<PublicRecaptchaSettings> {
		return this.settingsService.set(body);
	}

	@Delete()
	clear(): Promise<PublicRecaptchaSettings> {
		return this.settingsService.clear();
	}
}
