import { UserDocument } from '../../users/schemas/user.schema';

export interface TokenResponse {
  user: UserDocument;
  accessToken: string;
  refreshToken: string;
}
