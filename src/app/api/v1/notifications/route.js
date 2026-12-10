import { route } from '@/server/api';
import * as users from '@/server/services/users';

export const GET = route({ auth: 'user' }, ({ user }) => users.notifications(user.id));
export const POST = route({ auth: 'user' }, ({ user }) => users.markNotificationsRead(user.id));
