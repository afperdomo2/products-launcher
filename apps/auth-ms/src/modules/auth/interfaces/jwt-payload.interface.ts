import { Role } from '@app/common';

export interface JwtPayload {
  id: string;
  email: string;
  name: string;
  role: Role;
}
