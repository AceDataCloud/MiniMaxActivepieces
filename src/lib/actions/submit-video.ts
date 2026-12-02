import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { ratios, submitVideo } from '../client';

export const submitVideoAction = createAction({
  name: 'submit_video',
  displayName: 'Submit H3 video',
  description:
    'Submit one confirmed MiniMax H3 text-to-video request in 768P and return the original task ID.',
  auth: aceAuth,
  props: {
    prompt: Property.LongText({ displayName: 'Video prompt', required: true }),
    duration: Property.Number({
      displayName: 'Duration in seconds',
      description: '4 to 15 seconds. Defaults to 4.',
      required: false
    }),
    ratio: Property.StaticDropdown({
      displayName: 'Aspect ratio',
      required: false,
      options: { options: ratios.map((value) => ({ label: value, value })) }
    }),
    confirmed: Property.Checkbox({
      displayName: 'Confirm billable generation',
      description: 'Confirm before submitting a new task.',
      required: false
    })
  },
  async run({ auth, propsValue }) {
    return submitVideo(propsValue, auth.secret_text);
  }
});
