import { route } from '@/server/api';
import { publicCategories } from '@/server/services/categories';

export const GET = route({}, () => publicCategories());
