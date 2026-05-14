import { createLegacyId } from 'legacy-package-nanoid-v3';

export const createRemoteAction = () => ({
  type: 'demo/action',
  payload: {
    id: createLegacyId(),
  },
});
