import { route } from '@/server/api';
import * as auth from '@/server/services/auth';

export const POST = route({ auth: 'user', limit: 'auth' }, ({ user }) => auth.resendVerification(user.id));
