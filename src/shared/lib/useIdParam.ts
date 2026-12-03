import { useParams } from 'react-router';
import { z } from 'zod';

const idSchema = z.coerce.number().int().positive();

/** Читає числовий параметр dynamic route (напр. :movieId) і валідує Zod; невалідний → null (сторінка покаже 404). */
export function useIdParam(name: string) {
  const params = useParams();
  const result = idSchema.safeParse(params[name]);
  return result.success ? result.data : null;
}
