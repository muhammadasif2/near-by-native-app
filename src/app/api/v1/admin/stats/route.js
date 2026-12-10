import { route } from '@/server/api';
import { STAFF_ROLES } from '@/lib/constants';
import * as admin from '@/server/services/admin';

export const GET = route({ auth: STAFF_ROLES }, () => admin.dashboardStats());
