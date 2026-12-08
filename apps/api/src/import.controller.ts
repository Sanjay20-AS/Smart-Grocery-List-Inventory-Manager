import { BadRequestException, Body, Controller, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import { assertMember } from './access';
@Controller('import')
@UseGuards(JwtGuard)
export class ImportController {
  constructor(private prisma: PrismaService) {}
  @Get('barcode/:code') async barcode(@Param('code') code: string) {
    const r = await fetch(`${process.env.INGEST_URL || 'http://localhost:8000'}/barcode/${encodeURIComponent(code)}`);
    return r.json();
  }
  @Post('receipt') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg','image/png','application/pdf'].includes(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG or PDF files are allowed'), ok);
  }}))
  async receipt(@Req() req, @UploadedFile() file: any, @Body() b: { householdId: string; store?: string }) {
    if (!file) throw new BadRequestException('Receipt file is required');
    await assertMember(this.prisma, req.user.sub, b.householdId);
    const form = new FormData();
    form.append('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname);
    const response = await fetch(`${process.env.INGEST_URL || 'http://localhost:8000'}/ocr/receipt`, { method: 'POST', body: form });
    if (!response.ok) throw new BadRequestException('Receipt parser failed');
    const { items } = await response.json() as any;
    for (const row of items) {
      const item = await this.prisma.item.upsert({ where: { householdId_name: { householdId: b.householdId, name: row.name } },
        update: {}, create: { householdId: b.householdId, name: row.name, defaultUnit: row.unit || 'PIECE' } });
      await this.prisma.inventoryLot.create({ data: { itemId: item.id, qty: row.qty, unit: row.unit || item.defaultUnit, notes: b.store || 'Receipt import' } });
      if (row.price != null) await this.prisma.priceHistory.create({ data: { itemId: item.id, store: b.store, price: row.price } });
    }
    return { imported: items.length, items };
  }
}
