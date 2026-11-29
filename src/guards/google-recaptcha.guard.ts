import { CanActivate, ExecutionContext, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { RECAPTCHA_LOGGER, RECAPTCHA_VALIDATION_OPTIONS } from '../provider.declarations.js';
import { GoogleRecaptchaException } from '../exceptions/google-recaptcha.exception.js';
import { ErrorCode } from '../enums/error-code.js';
import { Reflector } from '@nestjs/core';
import { RecaptchaRequestResolver } from '../services/recaptcha-request.resolver.js';
import { VerifyResponseDecoratorOptions } from '../interfaces/verify-response-decorator-options.js';
import { RecaptchaValidatorResolver } from '../services/recaptcha-validator.resolver.js';
import { RecaptchaRequest } from '../helpers/resolve-request.js';
import { RecaptchaConfigRef } from '../models/recaptcha-config-ref.js';
import { safeDebug } from '../helpers/safe-debug.js';

/**
 * Handlers already verified per request. `@Recaptcha()` on both a class and a method applies the guard twice:
 * the second run must not re-send the token (Google would answer `timeout-or-duplicate`).
 * Keyed by handler, not just by request: in GraphQL one request may run several resolvers with different options.
 * Module scope: the runs may be served by different guard instances.
 */
const verifiedHandlers = new WeakMap<RecaptchaRequest, Set<unknown>>();

const GUARD_DEPENDENCIES_NOT_AVAILABLE_MESSAGE =
	'GoogleRecaptchaGuard: GoogleRecaptchaModule providers are not available in the module where @Recaptcha() (or the guard) is used. ' +
	'Since v4 GoogleRecaptchaModule is not global by default. ' +
	'Either register it with `global: true` (forRoot / forRootAsync / forRootDeferred / forRootDeferredAsync), ' +
	'or re-export the configured GoogleRecaptchaModule from a shared module and import that module here. ' +
	'See the 4.0.0 migration notes in CHANGELOG.md.';

@Injectable()
export class GoogleRecaptchaGuard implements CanActivate {
	private readonly requestResolver: RecaptchaRequestResolver;
	private readonly validatorResolver: RecaptchaValidatorResolver;
	private readonly logger: Logger;
	private readonly configRef: RecaptchaConfigRef;

	/**
	 * Module dependencies are `@Optional()` only to replace Nest's generic "can't resolve dependencies" error
	 * with an explanation: since v4 the module is not global by default, so `@Recaptcha()` in a module
	 * without access to `GoogleRecaptchaModule` is a common migration mistake. The guard still fails at startup.
	 */
	constructor(
		private readonly reflector: Reflector,
		@Optional() requestResolver?: RecaptchaRequestResolver,
		@Optional() validatorResolver?: RecaptchaValidatorResolver,
		@Optional() @Inject(RECAPTCHA_LOGGER) logger?: Logger,
		@Optional() configRef?: RecaptchaConfigRef
	) {
		if (!requestResolver || !validatorResolver || !logger || !configRef) {
			throw new Error(GUARD_DEPENDENCIES_NOT_AVAILABLE_MESSAGE);
		}

		this.requestResolver = requestResolver;
		this.validatorResolver = validatorResolver;
		this.logger = logger;
		this.configRef = configRef;
	}

	async canActivate(context: ExecutionContext): Promise<true | never> {
		const request = this.requestResolver.resolve<RecaptchaRequest>(context);
		const handler = context.getHandler();

		// Both runs see the same merged class + handler options, so the first successful result applies.
		if (verifiedHandlers.get(request)?.has(handler)) {
			return true;
		}

		const skipIfValue = this.configRef.valueOf.skipIf;
		const skip = typeof skipIfValue === 'function' ? await skipIfValue(request) : !!skipIfValue;

		if (skip) {
			return true;
		}

		if (!this.configRef.isConfigured) {
			if (this.configRef.whenNotConfigured === 'skip') {
				return true;
			}

			throw new GoogleRecaptchaException([ErrorCode.NotConfigured]);
		}

		const options = this.resolveDecoratorOptions(context);
		const config = this.configRef.valueOf;

		const responseProvider = options.response ?? config.response;
		const remoteIpProvider = options.remoteIp ?? config.remoteIp;

		const [response, remoteIp] = await Promise.all([responseProvider(request), remoteIpProvider?.(request)]);

		// Score falls back to module config inside the validator.
		const { score, action } = options;

		const validator = this.validatorResolver.resolve();

		const result = await validator.validate({ response, remoteIp, score, action });

		// Read by the @RecaptchaResult() decorator.
		request.recaptchaValidationResult = result;

		if (this.configRef.valueOf.debug) {
			safeDebug(this.logger, result.toObject(), `${validator.logContext}.result`);
		}

		if (result.success) {
			const handlers = verifiedHandlers.get(request) ?? new Set<unknown>();
			handlers.add(handler);
			verifiedHandlers.set(request, handlers);

			return true;
		}

		throw new GoogleRecaptchaException(result.errors);
	}

	private resolveDecoratorOptions(context: ExecutionContext): VerifyResponseDecoratorOptions {
		const classOptions: VerifyResponseDecoratorOptions = this.reflector.get(RECAPTCHA_VALIDATION_OPTIONS, context.getClass());
		const handlerOptions: VerifyResponseDecoratorOptions = this.reflector.get(RECAPTCHA_VALIDATION_OPTIONS, context.getHandler());

		return { ...classOptions, ...handlerOptions };
	}
}
