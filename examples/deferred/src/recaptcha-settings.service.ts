import { setTimeout as delay } from 'node:timers/promises';
import { BadRequestException, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { RecaptchaConfigRef } from '@nestlab/google-recaptcha';

export type RecaptchaSettings =
	{ type: 'v2'; siteKey: string; secretKey: string } | { type: 'v3'; siteKey: string; secretKey: string; score: number };

/** Request body of `PUT /api/admin/recaptcha`. Empty `secretKey` keeps the current one (if the type is not changed). */
export interface RecaptchaSettingsDto {
	type?: unknown;
	siteKey?: unknown;
	secretKey?: unknown;
	score?: unknown;
}

/** Settings as seen by the UI: the secret key is never returned. */
export type PublicRecaptchaSettings =
	| { configured: false }
	| { configured: true; type: 'v2'; siteKey: string }
	| { configured: true; type: 'v3'; siteKey: string; score: number };

/**
 * Emulates a database table with a single settings row (with a network delay).
 * Replace it with your repository (TypeORM, Prisma, etc.). Data lives in memory: restart resets it to the seed.
 */
class FakeSettingsDb {
	private row: RecaptchaSettings | null = null;

	async find(): Promise<RecaptchaSettings | null> {
		await delay(100);
		return this.row && { ...this.row };
	}

	async save(settings: RecaptchaSettings): Promise<void> {
		await delay(100);
		this.row = { ...settings };
	}

	async delete(): Promise<void> {
		await delay(100);
		this.row = null;
	}
}

/**
 * Holds the reCAPTCHA settings set by an administrator and applies them to the module via `RecaptchaConfigRef`.
 * The library verifies tokens only, so the site key (needed by the UI) is stored here.
 *
 * Settings are loaded from the database at startup and saved there on every change.
 */
@Injectable()
export class RecaptchaSettingsService implements OnApplicationBootstrap {
	private readonly logger = new Logger(RecaptchaSettingsService.name);
	private readonly db = new FakeSettingsDb();
	private settings?: RecaptchaSettings;

	constructor(private readonly recaptchaConfigRef: RecaptchaConfigRef) {}

	/** Runs before the app starts listening: requests never see the not loaded state. */
	async onApplicationBootstrap(): Promise<void> {
		const settings = await this.db.find();

		if (!settings) {
			this.logger.log('No reCAPTCHA settings in the database: not configured until an administrator sets the keys.');
			return;
		}

		try {
			this.apply(settings);
			this.logger.log(`reCAPTCHA settings loaded from the database: ${settings.type}.`);
		} catch (e) {
			// Broken row (e.g. edited by hand): start not configured instead of failing the whole app.
			this.logger.warn(`Invalid reCAPTCHA settings in the database, ignored: ${(e as Error).message}`);
		}
	}

	get(): PublicRecaptchaSettings {
		const settings = this.settings;

		if (!settings || !this.recaptchaConfigRef.isConfigured) {
			return { configured: false };
		}

		return settings.type === 'v2'
			? { configured: true, type: 'v2', siteKey: settings.siteKey }
			: { configured: true, type: 'v3', siteKey: settings.siteKey, score: settings.score };
	}

	async set(dto: RecaptchaSettingsDto): Promise<PublicRecaptchaSettings> {
		const settings = this.parse(dto);
		const previous = this.settings;

		try {
			// Applied first: setOptions() validates the options, so an invalid config is never saved.
			this.apply(settings);
		} catch (e) {
			throw new BadRequestException((e as Error).message);
		}

		try {
			await this.db.save(settings);
		} catch (e) {
			// Keep the running config in sync with the database.
			this.restore(previous);
			throw e;
		}

		return this.get();
	}

	async clear(): Promise<PublicRecaptchaSettings> {
		await this.db.delete();

		this.restore(undefined);

		return this.get();
	}

	/** Replaces type, secretKey, score and actions at once. Throws on invalid options: the current config stays active. */
	private apply(settings: RecaptchaSettings): void {
		this.recaptchaConfigRef.setOptions(
			settings.type === 'v2'
				? { type: 'v2', secretKey: settings.secretKey }
				: { type: 'v3', secretKey: settings.secretKey, score: settings.score }
		);
		this.settings = settings;
	}

	private restore(settings: RecaptchaSettings | undefined): void {
		if (settings) {
			this.apply(settings);
			return;
		}

		// The guard behaves according to `whenNotConfigured` again.
		this.recaptchaConfigRef.clear();
		this.settings = undefined;
	}

	private parse(dto: RecaptchaSettingsDto): RecaptchaSettings {
		const { type } = dto;

		if (type !== 'v2' && type !== 'v3') {
			throw new BadRequestException('"type" must be "v2" or "v3".');
		}

		const siteKey = typeof dto.siteKey === 'string' ? dto.siteKey.trim() : '';
		if (!siteKey) {
			throw new BadRequestException('"siteKey" is required.');
		}

		let secretKey = typeof dto.secretKey === 'string' ? dto.secretKey.trim() : '';
		if (!secretKey && this.settings?.type === type) {
			secretKey = this.settings.secretKey;
		}

		if (!secretKey) {
			throw new BadRequestException('"secretKey" is required.');
		}

		if (type === 'v2') {
			return { type, siteKey, secretKey };
		}

		const score = Number(dto.score ?? 0.5);
		if (!Number.isFinite(score) || score < 0 || score > 1) {
			throw new BadRequestException('"score" must be a number from 0 to 1.');
		}

		return { type, siteKey, secretKey, score };
	}
}
