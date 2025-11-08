import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  async login(loginDto: { username: string; password: string }) {
    // Simplified auth - implement JWT properly in production
    if (loginDto.username === 'admin' && loginDto.password === 'admin') {
      return {
        access_token: 'demo-token',
        user: { username: loginDto.username },
      };
    }
    throw new Error('Invalid credentials');
  }
}
