import { nanoid } from 'nanoid';

const HostNanoidCard = () => (
  <div>Host lazy component uses root nanoid@5: {nanoid()}</div>
);

export default HostNanoidCard;
