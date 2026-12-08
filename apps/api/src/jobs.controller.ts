import { Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from './auth';
import { assertMember } from './access';
import { PrismaService } from './prisma.service';
import { DigestService } from './digest.service';
@Controller('jobs')
@UseGuards(JwtGuard)
export class JobsController {
  constructor(private prisma: PrismaService, private digest: DigestService) {}
  @Post(':householdId/schedule-daily') async schedule(@Req() req, @Param('householdId') id: string) {
    await assertMember(this.prisma, req.user.sub, id);
    return this.digest.schedule(id);
  }
}
