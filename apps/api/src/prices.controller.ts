import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertItemMember } from './access';
@Controller('prices')
@UseGuards(JwtGuard)
export class PricesController {
  constructor(private prisma: PrismaService) {}
  @Get('item/:itemId/history') async history(@Req() req, @Param('itemId') id: string) {
    await assertItemMember(this.prisma, req.user.sub, id);
    return this.prisma.priceHistory.findMany({ where: { itemId: id }, orderBy: { recordedAt: 'desc' }, take: 5 });
  }
}
