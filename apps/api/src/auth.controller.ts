import { Body, Controller, Get, Post, Req, UseGuards, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';
import { JwtGuard } from './auth';
import * as bcrypt from 'bcrypt';
@Controller('auth')
export class AuthController {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}
  @Post('register') async register(@Body() b: { email: string; password: string; name?: string }) {
    if (!b.email || !b.password || b.password.length < 8) throw new UnauthorizedException('Email and password (8+ chars) required');
    if (await this.prisma.user.findUnique({ where: { email: b.email.toLowerCase() } })) throw new ConflictException('Email already registered');
    const user = await this.prisma.user.create({ data: { email: b.email.toLowerCase(), name: b.name, passwordHash: await bcrypt.hash(b.password, 10) } });
    const household = await this.prisma.household.create({ data: { name: `${b.name || 'My'} Household`, members: { create: { userId: user.id, role: 'OWNER' } } } });
    await this.prisma.groceryList.create({ data: { householdId: household.id, title: 'Main List' } });
    return { token: await this.jwt.signAsync({ sub: user.id }), user: { id: user.id, email: user.email }, household };
  }
  @Post('login') async login(@Body() b: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: (b.email || '').toLowerCase() } });
    if (!user || !(await bcrypt.compare(b.password || '', user.passwordHash))) throw new UnauthorizedException('Invalid email or password');
    return { token: await this.jwt.signAsync({ sub: user.id }), user: { id: user.id, email: user.email } };
  }
  @Get('me') @UseGuards(JwtGuard) async me(@Req() req) {
    return this.prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, email: true, name: true } });
  }
}
