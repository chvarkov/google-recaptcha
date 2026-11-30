import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { GoogleRecaptchaException } from '@nestlab/google-recaptcha';
import type { Response } from 'express';

/**
 * Returns reCAPTCHA error codes to the client, so the UI can show why the verification failed.
 */
@Catch(GoogleRecaptchaException)
export class RecaptchaExceptionFilter implements ExceptionFilter {
	catch(exception: GoogleRecaptchaException, host: ArgumentsHost): void {
		const response = host.switchToHttp().getResponse<Response>();
		const statusCode = exception.getStatus();

		response.status(statusCode).json({
			statusCode,
			message: exception.message,
			errorCodes: exception.errorCodes,
		});
	}
}
