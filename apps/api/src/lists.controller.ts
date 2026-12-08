import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertMember } from './access';
@Controller('lists')
@UseGuards(JwtGuard)
export class ListsController {
  constructor(private prisma: PrismaService) {}
  @Get() async lists(@Req() req, @Body() _b: any) {
    return this.prisma.groceryList.findMany({ where: { household: { members: { some: { userId: req.user.sub } } } }, include: { entries: { include: { item: true } } } });
  }
  @Get('household/:householdId') async byHousehold(@Req() req, @Param('householdId') id: string) {
    await assertMember(this.prisma, req.user.sub, id);
    return this.prisma.groceryList.findMany({ where: { householdId: id }, include: { entries: { include: { item: true } } } });
  }
  @Post() async create(@Req() req, @Body() b: { householdId: string; title?: string }) {
    await assertMember(this.prisma, req.user.sub, b.householdId);
    return this.prisma.groceryList.create({ data: { householdId: b.householdId, title: b.title || 'Grocery List' } });
  }
  @Post(':id/entries') async add(@Req() req, @Param('id') id: string, @Body() b: any) {
    const list = await this.prisma.groceryList.findUnique({ where: { id } });
    if (!list) throw new NotFoundException('List not found');
    await assertMember(this.prisma, req.user.sub, list.householdId);
    if (b.itemId) {
      const item = await this.prisma.item.findUnique({ where: { id: b.itemId } });
      if (!item || item.householdId !== list.householdId) throw new ForbiddenException('Item does not belong to this household');
    }
    if (!b.itemId && !b.customText) throw new ForbiddenException('Provide an item or custom text');
    return this.prisma.groceryEntry.create({ data: { listId: id, itemId: b.itemId, customText: b.customText,
      qty: b.qty == null ? null : Number(b.qty), unit: b.unit || null, source: b.source || 'manual' } });
  }
  @Patch('entries/:id/check') async check(@Req() req, @Param('id') id: string, @Body() b: { checked: boolean }) {
    const entry = await this.prisma.groceryEntry.findUnique({ where: { id }, include: { list: true } });
    if (!entry) throw new NotFoundException('Entry not found');
    await assertMember(this.prisma, req.user.sub, entry.list.householdId);
    return this.prisma.groceryEntry.update({ where: { id }, data: { checked: !!b.checked } });
  }
}
