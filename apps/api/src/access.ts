import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from './prisma.service';
export async function assertMember(prisma: PrismaService, userId: string, householdId: string) {
  const member = await prisma.householdMember.findUnique({ where: { userId_householdId: { userId, householdId } } });
  if (!member) throw new ForbiddenException('You are not a member of this household');
  return member;
}
export async function assertItemMember(prisma: PrismaService, userId: string, itemId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw new NotFoundException('Item not found');
  await assertMember(prisma, userId, item.householdId);
  return item;
}
