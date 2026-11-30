import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Recaptcha, RecaptchaResult, RecaptchaVerificationResult, VerifyResponseEnterpriseRiskAnalysis } from '@nestlab/google-recaptcha';

interface LoginDto {
	email: string;
}

interface LoginResponse {
	message: string;
	recaptcha: { action?: string; score?: number; hostname: string; riskAnalysis: VerifyResponseEnterpriseRiskAnalysis | null };
}

@Controller('api/auth')
export class AuthController {
	// Guard-based verification: token from the "Recaptcha" header, action must be "login", score >= 0.7.
	@Recaptcha({ action: 'login', score: 0.7 })
	@Post('login')
	@HttpCode(200)
	login(@Body() body: LoginDto, @RecaptchaResult() result: RecaptchaVerificationResult): LoginResponse {
		return {
			message: `Welcome, ${body.email}!`,
			recaptcha: {
				action: result.action,
				score: result.score,
				hostname: result.hostname,
				// Enterprise only: score + classification reasons (AUTOMATION, UNEXPECTED_ENVIRONMENT, ...).
				riskAnalysis: result.getEnterpriseRiskAnalytics(),
			},
		};
	}
}
