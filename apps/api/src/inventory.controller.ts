import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertMember, assertItemMember } from './access';
@Controller('inventory')
@UseGuards(JwtGuard)
export class InventoryController {
  constructor(private prisma: PrismaService) {}
  @Get('items') async items(@Req() req, @Query('householdId') householdId: string) {
    await assertMember(this.prisma, req.user.sub, householdId);
    return this.prisma.item.findMany({ where: { householdId }, include: { inventory: true } , orderBy: { name: 'asc' } });
  }
  @Post('items') async createItem(@Req() req, @Body() b: any) {
    await assertMember(this.prisma, req.user.sub, b.householdId);
    return this.prisma.item.create({ data: { householdId: b.householdId, name: b.name, defaultUnit: b.defaultUnit || 'PIECE',
      barcode: b.barcode, category: b.category, preferredAisle: b.preferredAisle, minQty: Number(b.minQty ?? 1) } });
  }
  @Post('items/:id/lots') async addLot(@Req() req, @Param('id') id: string, @Body() b: any) {
    await assertItemMember(this.prisma, req.user.sub, id);
    if (!(Number(b.qty) > 0)) throw new BadRequestException('Quantity must be greater than zero');
    return this.prisma.inventoryLot.create({ data: { itemId: id, qty: Number(b.qty), unit: b.unit || 'PIECE', expiryAt: b.expiryAt ? new Date(b.expiryAt) : null, notes: b.notes } });
  }
  @Post('lots/:id/consume') async consume(@Req() req, @Param('id') id: string, @Body() b: { qty: number }) {
    const lot = await this.prisma.inventoryLot.findUnique({ where: { id }, include: { item: true } });
    if (!lot) throw new BadRequestException('Inventory lot not found');
    await assertMember(this.prisma, req.user.sub, lot.item.householdId);
    const remaining = lot.qty - lot.consumedQty;
    if (!(b.qty > 0) || b.qty > remaining) throw new BadRequestException(`Quantity must be between 0 and ${remaining}`);
    return this.prisma.inventoryLot.update({ where: { id }, data: { consumedQty: { increment: b.qty } } });
  }
  @Get('overview') async overview(@Req() req, @Query('householdId') householdId: string) {
    await assertMember(this.prisma, req.user.sub, householdId);
    const items = await this.prisma.item.findMany({ where: { householdId }, include: { inventory: true } });
    return items.flatMap(item => item.inventory.map(lot => ({ lotId: lot.id, itemId: item.id, itemName: item.name,
      qty: Math.max(0, lot.qty - lot.consumedQty), unit: lot.unit, expiryAt: lot.expiryAt, aisle: item.preferredAisle })));
  }
}
