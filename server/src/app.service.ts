import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  /** GET / -> sirve para comprobar que el servidor está vivo (Render lo usa como health check). */
  estado() {
    return { estado: 'ok', servicio: 'red-social-api', fecha: new Date().toISOString() };
  }
}
