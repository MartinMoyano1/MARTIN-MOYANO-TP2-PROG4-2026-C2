export const DURACION_TOKEN_SEGUNDOS = 60 * 2; // el token vence a los 2 minutos (prueba)

export function obtenerSecretoJwt(): string {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) throw new Error('Falta la variable de entorno JWT_SECRET');
  return secreto;
}
