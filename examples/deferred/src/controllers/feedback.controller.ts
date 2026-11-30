import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Recaptcha, RecaptchaResult, RecaptchaVerificationResult, RecaptchaVerificationResultOptions } from '@nestlab/google-recaptcha';

interface FeedbackDto {
	name: string;
	message: string;
}

interface FeedbackResponse {
	message: string;
	recaptcha: RecaptchaVerificationResultOptions<unknown>;
}

@Controller('api/feedback')
export class FeedbackController {
	// The same route works with whatever type the administrator has set:
	// - not configured: GoogleRecaptchaException (`not-configured`), see `whenNotConfigured`;
	// - v3: action must be "feedback", score is taken from the admin settings;
	// - v2: the action check is skipped (`unsupportedChecks: 'ignore'`), only the token is verified.
	@Recaptcha({ action: 'feedback' })
	@Post()
	@HttpCode(200)
	send(@Body() body: FeedbackDto, @RecaptchaResult() result: RecaptchaVerificationResult): FeedbackResponse {
		return {
			message: `Thanks for your feedback, ${body.name || 'anonymous'}!`,
			recaptcha: result.toObject(),
		};
	}
}
