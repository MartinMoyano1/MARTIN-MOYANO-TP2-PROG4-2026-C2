export const DURACION_TOKEN_SEGUNDOS = 60 * 15; // el token vence a los 15 minutos

export function obtenerSecretoJwt(): string {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) throw new Error('Falta la variable de entorno JWT_SECRET');
  return secreto;
}
