import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { TokenGuard } from './token.guard.js';

function contexto(req: any): ExecutionContext {
  return { switchToHttp: () => ({ getRequest: () => req }) } as ExecutionContext;
}

describe('TokenGuard', () => {
  const guard = new TokenGuard();

  beforeAll(() => {
    process.env.JWT_SECRET = 'secreto-de-test';
  });

  it('rechaza si no hay token', () => {
    expect(() => guard.canActivate(contexto({ headers: {}, cookies: {} }))).toThrow(
      UnauthorizedException,
    );
  });

  it('rechaza un token inválido', () => {
    const req = { headers: { authorization: 'Bearer falso' }, cookies: {} };
    expect(() => guard.canActivate(contexto(req))).toThrow(UnauthorizedException);
  });

  it('rechaza un token vencido', () => {
    const token = jwt.sign({ sub: '1' }, 'secreto-de-test', { expiresIn: -10 });
    const req = { headers: { authorization: `Bearer ${token}` }, cookies: {} };
    expect(() => guard.canActivate(contexto(req))).toThrow(UnauthorizedException);
  });

  it('acepta un token válido por header y por cookie', () => {
    const token = jwt.sign({ sub: '1' }, 'secreto-de-test', { expiresIn: 60 });

    const porHeader: any = { headers: { authorization: `Bearer ${token}` }, cookies: {} };
    expect(guard.canActivate(contexto(porHeader))).toBe(true);
    expect(porHeader.usuario.sub).toBe('1');

    const porCookie: any = { headers: {}, cookies: { token } };
    expect(guard.canActivate(contexto(porCookie))).toBe(true);
  });
});
