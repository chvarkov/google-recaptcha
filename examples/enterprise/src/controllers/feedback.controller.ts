import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { FeedbackService } from '../feedback.service.js';
import type { FeedbackDto } from '../feedback.service.js';

@Controller('api/feedback')
export class FeedbackController {
	constructor(private readonly feedbackService: FeedbackService) {}

	// No guard here: the token is sent in the body and verified in FeedbackService.
	@Post()
	@HttpCode(200)
	send(@Body() body: FeedbackDto): Promise<{ message: string; score?: number; reasons: string[] }> {
		return this.feedbackService.send(body);
	}
}
