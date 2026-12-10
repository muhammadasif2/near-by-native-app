import { route } from '@/server/api';
import * as users from '@/server/services/users';

export const GET = route({ auth: 'user' }, ({ user }) => users.searchHistory(user.id));
export const DELETE = route({ auth: 'user' }, ({ user }) => users.clearSearchHistory(user.id));
