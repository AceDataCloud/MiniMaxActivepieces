import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { retrieveTask } from '../client';

export const getMiniMaxTask = createAction({
  name: 'get_minimax_task',
  displayName: 'Get MiniMax task',
  description: 'Retrieve status and the completed HTTPS video by the original MiniMax task ID.',
  auth: aceAuth,
  props: {
    taskId: Property.ShortText({ displayName: 'Original MiniMax task ID', required: true })
  },
  async run({ auth, propsValue }) {
    return retrieveTask(propsValue.taskId, auth.secret_text);
  }
});
