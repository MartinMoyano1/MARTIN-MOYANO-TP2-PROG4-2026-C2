import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
  MongooseHealthIndicator,
} from '@nestjs/terminus';

/**
 * GET /health (como en la clase 16): dice si el servidor está sano.
 * Responde 200 si todo anda y 503 si algo falla (por ejemplo, se cayó MongoDB).
 * Render lo consulta para saber si el deploy salió bien.
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly mongo: MongooseHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.mongo.pingCheck('mongo'), // ¿responde la base de datos?
      () => this.memory.checkHeap('memoria', 300 * 1024 * 1024), // menos de 300 MB
    ]);
  }
}
