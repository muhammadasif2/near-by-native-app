import { route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as admin from '@/server/services/admin';

export const POST = route({ auth: ADMIN_ROLES }, () => admin.uploadSignature());
