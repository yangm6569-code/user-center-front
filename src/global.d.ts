import type { CurrentUser as ApiCurrentUser } from '@/types/api';

declare global {
  namespace API {
    type CurrentUser = ApiCurrentUser;
  }
}
