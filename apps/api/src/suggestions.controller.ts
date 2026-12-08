import { Controller, Get, Param, Post, Req, UseGuards, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertMember } from './access';
@Controller('suggestions')
@UseGuards(JwtGuard)
export class SuggestionsController {
  constructor(private prisma: PrismaService) {}
  @Get(':householdId') async get(@Req() req, @Param('householdId') id: string) {
    await assertMember(this.prisma, req.user.sub, id);
    const items = await this.prisma.item.findMany({ where: { householdId: id }, include: { inventory: true } });
    const now = Date.now();
    return items.flatMap(item => {
      const stock = item.inventory.reduce((sum, lot) => sum + Math.max(0, lot.qty - lot.consumedQty), 0);
      const expiring = item.inventory.filter(l => l.expiryAt && new Date(l.expiryAt).getTime() >= now && new Date(l.expiryAt).getTime() <= now + 3 * 86400000);
      const expired = item.inventory.filter(l => l.expiryAt && new Date(l.expiryAt).getTime() < now && l.qty > l.consumedQty);
      const out: any[] = [];
      if (stock < item.minQty) out.push({ itemId: item.id, itemName: item.name, reason: 'lowstock', qty: Math.max(1, item.minQty - stock), unit: item.defaultUnit });
      if (expiring.length) out.push({ itemId: item.id, itemName: item.name, reason: 'expiry', detail: `${expiring.length} lot(s) expire within 3 days` });
      if (expired.length) out.push({ itemId: item.id, itemName: item.name, reason: 'expired', detail: `${expired.length} lot(s) are past expiry` });
      return out;
    });
  }
  @Post('recipes/:recipeId/add-to-list/:listId') async recipeToList(@Req() req, @Param('recipeId') recipeId: string, @Param('listId') listId: string) {
    const recipe = await this.prisma.recipe.findUnique({ where: { id: recipeId }, include: { ingredients: true } });
    const list = await this.prisma.groceryList.findUnique({ where: { id: listId } });
    if (!recipe || !list || recipe.householdId !== list.householdId) throw new NotFoundException('Recipe or list not found');
    await assertMember(this.prisma, req.user.sub, recipe.householdId);
    const existing = await this.prisma.item.findMany({ where: { householdId: recipe.householdId }, include: { inventory: true } });
    const stock = new Map<string, number>(existing.map(i => [i.id, i.inventory.reduce((s,l) => s + l.qty - l.consumedQty, 0)]));
    const created: any[] = [];
    for (const ing of recipe.ingredients) {
      const available = ing.itemId ? (stock.get(ing.itemId) || 0) : 0;
      if (available < ing.qty) created.push(await this.prisma.groceryEntry.create({ data: {
        listId, itemId: ing.itemId, customText: ing.name, qty: Math.max(0, ing.qty - available), unit: ing.unit, source: 'recipe'
      }}));
    }
    return { added: created.length, entries: created };
  }
}
