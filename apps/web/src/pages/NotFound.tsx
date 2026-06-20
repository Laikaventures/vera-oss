import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center space-y-4 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta-100">
        <img src="/vera-mark-soft.svg" alt="" className="h-10 w-10" />
      </div>
      <h1 className="text-4xl font-bold">404</h1>
      <p className="max-w-sm text-muted-foreground">
        A página que procura não existe ou foi movida.
      </p>
      <Link to="/">
        <Button>Voltar ao início</Button>
      </Link>
    </div>
  );
}
