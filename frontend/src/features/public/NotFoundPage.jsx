import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/index.jsx';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-4 py-24 text-center">
      <p className="text-sm font-medium text-muted">Error 404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-muted">The page you are looking for does not exist or has moved.</p>
      <div className="mt-4 flex gap-3">
        <Link to="/"><Button variant="secondary">Home</Button></Link>
        <Link to="/login"><Button>Sign in</Button></Link>
      </div>
    </div>
  );
}
