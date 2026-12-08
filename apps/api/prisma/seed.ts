import { PrismaClient, Unit, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
const prisma = new PrismaClient();
async function main() {
  const email = 'demo@grocery.local';
  const passwordHash = await bcrypt.hash('GroceryDemo123!', 10);
  const user = await prisma.user.upsert({
    where: { email }, update: {}, create: { email, passwordHash, name: 'Demo User' }
  });
  let household = await prisma.household.findFirst({ where: { members: { some: { userId: user.id } } } });
  if (!household) {
    household = await prisma.household.create({ data: {
      name: 'My Household', members: { create: { userId: user.id, role: Role.OWNER } }
    }});
  }
  const samples = [
    { name: 'Milk', unit: Unit.L, category: 'Dairy', aisle: 'Dairy', qty: 1.5 },
    { name: 'Tomato', unit: Unit.KG, category: 'Produce', aisle: 'Vegetables', qty: 0.5 },
    { name: 'Rice', unit: Unit.KG, category: 'Grains', aisle: 'Staples', qty: 3 }
  ];
  for (const s of samples) {
    const item = await prisma.item.upsert({
      where: { householdId_name: { householdId: household.id, name: s.name } },
      update: {}, create: { householdId: household.id, name: s.name, defaultUnit: s.unit,
        category: s.category, preferredAisle: s.aisle, minQty: 1 }
    });
    if (!(await prisma.inventoryLot.count({ where: { itemId: item.id } }))) {
      await prisma.inventoryLot.create({ data: { itemId: item.id, qty: s.qty, unit: s.unit,
        expiryAt: new Date(Date.now() + 5 * 86400000) } });
    }
  }
  if (!(await prisma.groceryList.count({ where: { householdId: household.id } }))) {
    await prisma.groceryList.create({ data: { householdId: household.id, title: 'Main List' } });
  }
}
main().finally(() => prisma.$disconnect());
