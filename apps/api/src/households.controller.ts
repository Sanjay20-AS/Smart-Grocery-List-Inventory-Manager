import { Body, Controller, Get, Param, Post, Req, UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
@Controller('households')
@UseGuards(JwtGuard)
export class HouseholdsController {
  constructor(private prisma: PrismaService) {}
  @Get() list(@Req() req) {
    return this.prisma.household.findMany({ where: { members: { some: { userId: req.user.sub } } }, include: { members: { include: { user: { select: { id: true, email: true, name: true } } } } } });
  }
  @Post() async create(@Req() req, @Body() b: { name: string }) {
    return this.prisma.household.create({ data: { name: b.name, members: { create: { userId: req.user.sub, role: 'OWNER' } }, lists: { create: { title: 'Main List' } } } });
  }
  @Post(':id/invite') async invite(@Req() req, @Param('id') id: string, @Body() b: { email: string }) {
    const member = await this.prisma.householdMember.findFirst({ where: { householdId: id, userId: req.user.sub, role: 'OWNER' } });
    if (!member) throw new ForbiddenException('Only household owners can invite members');
    const user = await this.prisma.user.findUnique({ where: { email: (b.email || '').toLowerCase() } });
    if (!user) throw new NotFoundException('User must register before being added');
    return this.prisma.householdMember.upsert({ where: { userId_householdId: { userId: user.id, householdId: id } }, update: {}, create: { userId: user.id, householdId: id, role: 'MEMBER' } });
  }
}
