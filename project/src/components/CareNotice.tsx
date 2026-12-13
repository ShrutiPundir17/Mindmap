import { Link } from 'react-router-dom';

export default function CareNotice() {
  return (
    <p className="care-notice">
      MindMate is for self-care. It isn't medical advice or a substitute for professional care. In a crisis, see{' '}
      <Link to="/emergency">crisis support</Link>.
    </p>
  );
}
