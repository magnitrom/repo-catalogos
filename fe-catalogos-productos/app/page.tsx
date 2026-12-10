import { redirect } from 'next/navigation';
import { DEFAULT_PRIVATE_ROUTE } from '@/common/constants';

export default function Home() {
  redirect(DEFAULT_PRIVATE_ROUTE);
}
