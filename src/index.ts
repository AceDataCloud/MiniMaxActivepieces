import { createPiece } from '@activepieces/pieces-framework';
import { aceAuth } from './lib/auth';
import { submitVideoAction } from './lib/actions/submit-video';
import { getMiniMaxTask } from './lib/actions/get-task';

export const minimax = createPiece({
  displayName: 'MiniMax H3',
  description:
    'Create a MiniMax H3 video from text and retrieve the original task through Ace Data Cloud.',
  logoUrl: 'https://cdn.acedata.cloud/2440b75bb8.png',
  authors: ['Ace Data Cloud'],
  minimumSupportedRelease: '0.94.0',
  auth: aceAuth,
  actions: [submitVideoAction, getMiniMaxTask],
  triggers: []
});
