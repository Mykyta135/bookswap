import { z } from 'zod';

/** `@Param('id', idParam)`: a malformed id is a 400, not a database error. */
export const idParam = { schema: z.uuid() };
