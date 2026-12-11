// src/common/decorators/transform.decorators.ts
import { Transform } from 'class-transformer';

/**
 * Para columnas NOT NULL (con valor por defecto en la entidad).
 * - Recorta espacios.
 * - `null` se trata como «no enviado» (undefined): en alta usa el valor por defecto
 *   y en actualización no modifica nada, en vez de provocar un error de base de datos.
 * - Una cadena vacía se conserva para que los validadores la rechacen con un 400 claro.
 */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => {
    if (value === null) return undefined;

    return typeof value === 'string' ? value.trim() : value;
  });

/**
 * Para columnas nullable: recorta espacios y convierte «» en `null`,
 * de modo que un campo vaciado en el formulario se borra en la base de datos.
 */
export const EmptyToNull = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;

    const trimmed = value.trim();

    return trimmed === '' ? null : trimmed;
  });
