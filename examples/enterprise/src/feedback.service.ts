import { Injectable } from '@nestjs/common';
import { GoogleRecaptchaEnterpriseValidator, GoogleRecaptchaException } from '@nestlab/google-recaptcha';

export interface FeedbackDto {
	name: string;
	message: string;
	recaptcha: string;
}

/**
 * Service-based verification: useful when the token is not in the request (queues, websockets)
 * or when the check depends on business logic.
 */
@Injectable()
export class FeedbackService {
	constructor(private readonly recaptchaValidator: GoogleRecaptchaEnterpriseValidator) {}

	async send(dto: FeedbackDto): Promise<{ message: string; score?: number; reasons: string[] }> {
		const result = await this.recaptchaValidator.validate({
			response: dto.recaptcha,
			action: 'feedback',
			score: 0.5,
		});

		if (!result.success) {
			throw new GoogleRecaptchaException(result.errors);
		}

		const riskAnalysis = result.getEnterpriseRiskAnalytics();

		// TODO: save feedback, e.g. send it to moderation if riskAnalysis.reasons is not empty
		return {
			message: `Thanks for your feedback, ${dto.name || 'anonymous'}!`,
			score: result.score,
			reasons: riskAnalysis?.reasons ?? [],
		};
	}
}
