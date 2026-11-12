import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ComentariosService } from './comentarios.service.js';
import { ComentarioDto, ListarComentariosDto } from './dto/comentario.dto.js';
import { TokenGuard } from '../auth/token/token.guard.js';
import { UsuarioActual } from '../auth/usuario-actual.decorator.js';
import type { PayloadToken } from '../auth/usuario-actual.decorator.js';

@Controller()
@UseGuards(TokenGuard)
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) {}

  /** GET /publicaciones/:id/comentarios?offset=0&limit=5 (más recientes primero) */
  @Get('publicaciones/:id/comentarios')
  findAll(@Param('id', ParseObjectIdPipe) id: string, @Query() query: ListarComentariosDto) {
    return this.comentariosService.findByPublicacion(id, query);
  }

  /** POST /publicaciones/:id/comentarios  { mensaje }  -> 201 */
  @Post('publicaciones/:id/comentarios')
  create(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() { mensaje }: ComentarioDto,
    @UsuarioActual() usuario: PayloadToken,
  ) {
    return this.comentariosService.create(id, usuario.sub, mensaje);
  }

  /** PUT /comentarios/:id  { mensaje }  -> marca modificado: true */
  @Put('comentarios/:id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() { mensaje }: ComentarioDto,
    @UsuarioActual() usuario: PayloadToken,
  ) {
    return this.comentariosService.update(id, usuario.sub, mensaje);
  }
}
