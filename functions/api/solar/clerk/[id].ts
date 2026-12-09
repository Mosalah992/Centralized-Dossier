// Public Solar access is read-only; Clerk stamps remain unavailable to readers.

import { solarJson } from '../../../lib/solar';

export const onRequestPost: PagesFunction = () => solarJson({ error: 'The Solar is open to read only.' }, 403);
