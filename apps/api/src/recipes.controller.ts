import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertMember } from './access';
@Controller('recipes')
@UseGuards(JwtGuard)
export class RecipesController {
  constructor(private prisma: PrismaService) {}
  @Get(':householdId') async list(@Req() req, @Param('householdId') id: string) {
    await assertMember(this.prisma, req.user.sub, id);
    return this.prisma.recipe.findMany({ where: { householdId: id }, include: { ingredients: true } });
  }
  @Post() async create(@Req() req, @Body() b: any) {
    await assertMember(this.prisma, req.user.sub, b.householdId);
    return this.prisma.recipe.create({ data: { householdId: b.householdId, title: b.title, stepsMd: b.stepsMd || '',
      ingredients: { create: (b.ingredients || []).map((i: any) => ({ name: i.name, itemId: i.itemId || null, qty: Number(i.qty), unit: i.unit || 'PIECE' })) } },
      include: { ingredients: true } });
  }
}
