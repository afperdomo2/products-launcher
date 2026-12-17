import { Role } from '@app/common';

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}
