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
	// reCAPTCHA v2 has neither score nor action: only the token itself is verified.
	@Recaptcha()
	@Post()
	@HttpCode(200)
	send(@Body() body: FeedbackDto, @RecaptchaResult() result: RecaptchaVerificationResult): FeedbackResponse {
		return {
			message: `Thanks for your feedback, ${body.name || 'anonymous'}!`,
			recaptcha: result.toObject(),
		};
	}
}
